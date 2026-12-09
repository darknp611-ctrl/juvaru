package com.juvaru.capture

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import androidx.core.app.NotificationCompat
import com.juvaru.capture.core.CaptureDebugLogEntry
import com.juvaru.capture.core.CaptureDebugOutcome
import com.juvaru.capture.core.CaptureRecord
import com.juvaru.capture.core.CaptureStore
import com.juvaru.capture.core.NotificationParser
import com.juvaru.capture.core.ParseResult
import java.util.UUID

object CaptureEventBridge {
  @Volatile
  var listener: ((String) -> Unit)? = null

  fun emit(captureId: String) {
    listener?.invoke(captureId)
  }
}

class JuvaruNotificationListenerService : NotificationListenerService() {

  override fun onListenerDisconnected() {
    super.onListenerDisconnected()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      try {
        requestRebind(ComponentName(applicationContext, JuvaruNotificationListenerService::class.java))
      } catch (_: SecurityException) {
        // Permission revoked by user.
      }
    }
  }

  override fun onNotificationPosted(sbn: StatusBarNotification?) {
    if (sbn == null) return
    val pkg = sbn.packageName ?: return
    if (pkg == applicationContext.packageName) return
    if ((sbn.notification.flags and Notification.FLAG_ONGOING_EVENT) != 0) return

    val extras = sbn.notification?.extras ?: return
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
    val linesText = extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)
      ?.joinToString(" ") { it.toString() }
      .orEmpty()
    val text = (
      extras.getCharSequence(Notification.EXTRA_BIG_TEXT)
        ?: extras.getCharSequence(Notification.EXTRA_TEXT)
      )?.toString().orEmpty().ifBlank { linesText }

    if (text.isBlank()) return

    val channelId = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      sbn.notification.channelId
    } else {
      null
    }

    val store = CaptureStore(applicationContext)
    val allowlist = store.getEffectiveAllowlist()
    val result = NotificationParser.parse(
      packageName = pkg,
      title = title,
      text = text,
      timestampMs = sbn.postTime,
      allowlist = allowlist,
      channelId = channelId,
      fallbackCurrency = store.getFallbackCurrency()
    )

    // Raw title/text are never stored permanently; only safe structured metadata or outcome reason is logged on-device.
    when (result) {
      is ParseResult.Captured -> {
        val (record, wasDuplicate) = store.ingestWithOutcome(result.capture)
        val outcome = when {
          wasDuplicate -> CaptureDebugOutcome.DUPLICATE
          record.needsDetails -> CaptureDebugOutcome.NEEDS_DETAILS
          else -> CaptureDebugOutcome.PARSED
        }
        val formatted = "%.2f %s".format(record.amountMinor / 100.0, record.currency)
        store.appendDebugLog(
          CaptureDebugLogEntry(
            id = UUID.randomUUID().toString(),
            timestampMs = System.currentTimeMillis(),
            packageName = pkg,
            channelId = channelId,
            outcome = outcome,
            reason = if (record.needsDetails) "needs_details" else if (wasDuplicate) "dedup_merged" else "ok",
            summary = if (record.needsDetails) "Partial capture (${record.merchant})" else "$formatted • ${record.merchant}"
          )
        )
        CaptureEventBridge.emit(record.id)
        if (!wasDuplicate) {
          if (store.isDigestModeEnabled()) {
            postDailyDigestSummary(applicationContext, store.countUnreviewed())
          } else {
            postQuickActionPrompt(applicationContext, record)
          }
        }
      }
      is ParseResult.Ignored -> {
        store.appendDebugLog(
          CaptureDebugLogEntry(
            id = UUID.randomUUID().toString(),
            timestampMs = System.currentTimeMillis(),
            packageName = pkg,
            channelId = channelId,
            outcome = CaptureDebugOutcome.IGNORED,
            reason = result.reason,
            summary = "Ignored (${result.reason})"
          )
        )
      }
    }
  }

  companion object {
    const val CHANNEL_ID = "juvaru_captures"
    const val DIGEST_NOTIF_ID = 7077

    fun postDailyDigestSummary(context: Context, unreviewedCount: Int) {
      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val channel = NotificationChannel(
          CHANNEL_ID,
          "Payment Captures",
          NotificationManager.IMPORTANCE_LOW
        )
        manager.createNotificationChannel(channel)
      }
      val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: Intent()
      val pending = PendingIntent.getActivity(
        context,
        DIGEST_NOTIF_ID,
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      val builder = NotificationCompat.Builder(context, CHANNEL_ID)
        .setSmallIcon(android.R.drawable.ic_dialog_info)
        .setContentTitle("Juvaru Daily Digest")
        .setContentText("$unreviewedCount unreviewed payment(s) waiting on-device")
        .setAutoCancel(true)
        .setContentIntent(pending)
      try {
        manager.notify(DIGEST_NOTIF_ID, builder.build())
      } catch (_: SecurityException) {
        // Pending Inbox retains all unreviewed captures even when notifications are denied.
      }
    }

    fun postQuickActionPrompt(context: Context, record: CaptureRecord) {
      val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val channel = NotificationChannel(
          CHANNEL_ID,
          "Payment Captures",
          NotificationManager.IMPORTANCE_HIGH
        )
        manager.createNotificationChannel(channel)
      }

      val notifId = record.id.hashCode()
      val amountFormatted = "%.2f %s".format(record.amountMinor / 100.0, record.currency)

      val personalIntent = Intent(context, JuvaruQuickActionReceiver::class.java).apply {
        action = JuvaruQuickActionReceiver.ACTION_MARK_PERSONAL
        putExtra(JuvaruQuickActionReceiver.EXTRA_CAPTURE_ID, record.id)
        putExtra(JuvaruQuickActionReceiver.EXTRA_NOTIF_ID, notifId)
      }
      val personalPending = PendingIntent.getBroadcast(
        context,
        notifId + 1,
        personalIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )

      val shareIntent = Intent(context, JuvaruQuickActionReceiver::class.java).apply {
        action = JuvaruQuickActionReceiver.ACTION_MARK_SHARE_LAST_GROUP
        putExtra(JuvaruQuickActionReceiver.EXTRA_CAPTURE_ID, record.id)
        putExtra(JuvaruQuickActionReceiver.EXTRA_NOTIF_ID, notifId)
      }
      val sharePending = PendingIntent.getBroadcast(
        context,
        notifId + 2,
        shareIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )

      val launchIntent = (context.packageManager.getLaunchIntentForPackage(context.packageName) ?: Intent()).apply {
        action = Intent.ACTION_VIEW
        data = Uri.parse("juvaru://inbox?captureId=${record.id}")
        putExtra(JuvaruQuickActionReceiver.EXTRA_CAPTURE_ID, record.id)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      }
      val choosePending = PendingIntent.getActivity(
        context,
        notifId + 3,
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )

      val ignoreIntent = Intent(context, JuvaruQuickActionReceiver::class.java).apply {
        action = JuvaruQuickActionReceiver.ACTION_MARK_IGNORE
        putExtra(JuvaruQuickActionReceiver.EXTRA_CAPTURE_ID, record.id)
        putExtra(JuvaruQuickActionReceiver.EXTRA_NOTIF_ID, notifId)
      }
      val ignorePending = PendingIntent.getBroadcast(
        context,
        notifId + 4,
        ignoreIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )

      val wearExtender = NotificationCompat.WearableExtender()
        .addAction(NotificationCompat.Action.Builder(0, "Personal", personalPending).build())
        .addAction(NotificationCompat.Action.Builder(0, "Share", sharePending).build())
        .addAction(NotificationCompat.Action.Builder(0, "Ignore", ignorePending).build())

      val titleText = if (record.needsDetails) {
        "Payment at ${record.merchant} (needs details). Tap to split"
      } else {
        "Paid $amountFormatted at ${record.merchant}. Tap to split"
      }

      val builder = NotificationCompat.Builder(context, CHANNEL_ID)
        .setSmallIcon(android.R.drawable.ic_dialog_info)
        .setContentTitle(titleText)
        .setContentText("Tap to open Item box: Personal, Person, or Group")
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setAutoCancel(true)
        .setContentIntent(choosePending)
        .addAction(0, "Personal", personalPending)
        .addAction(0, "Share with group", sharePending)
        .addAction(0, "Open Inbox", choosePending)
        .extend(wearExtender)

      try {
        manager.notify(notifId, builder.build())
      } catch (_: SecurityException) {
        // POST_NOTIFICATIONS runtime permission may not be granted yet; Pending Inbox still has the capture.
      }
    }
  }
}
