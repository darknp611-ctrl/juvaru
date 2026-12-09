package com.juvaru.capture

import android.app.Activity
import android.app.AlertDialog
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import com.juvaru.capture.core.CaptureStore
import com.juvaru.capture.core.UserDecision

/**
 * Translucent popup dialog shown directly over the user's active screen when
 * overlay permission is granted, allowing 1-tap routing without opening the full app.
 */
class CaptureQuickPopupActivity : Activity() {

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val captureId = intent?.getStringExtra(JuvaruQuickActionReceiver.EXTRA_CAPTURE_ID)
    if (captureId == null) {
      finish()
      return
    }

    val store = CaptureStore(applicationContext)
    val record = store.findCaptureById(captureId)
    if (record == null) {
      finish()
      return
    }

    val targets = store.listRoutingTargets()
    val amt = "%.2f %s".format(record.amountMinor / 100.0, record.currency)
    val labels = mutableListOf("Personal")
    targets.forEach { labels.add("${if (it.kind == "group") "Group" else "Person"}: ${it.name}") }
    labels.add("Open Juvaru App")

    val notifId = record.id.hashCode()
    val manager = applicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    AlertDialog.Builder(this)
      .setTitle("Paid $amt at ${record.merchant}")
      .setItems(labels.toTypedArray()) { _, which ->
        when (which) {
          0 -> {
            store.routeCaptureHeadless(
              captureId = record.id,
              decision = UserDecision.PERSONAL,
              targetType = "personal",
              targetId = null,
              targetName = "Personal",
              participantIds = emptyList()
            )
            CaptureEventBridge.emit(record.id)
            manager.cancel(notifId)
          }
          labels.size - 1 -> {
            val launch = (packageManager.getLaunchIntentForPackage(packageName) ?: Intent()).apply {
              action = Intent.ACTION_VIEW
              data = Uri.parse("juvaru://inbox?captureId=${record.id}")
              addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            }
            startActivity(launch)
            manager.cancel(notifId)
          }
          else -> {
            val target = targets[which - 1]
            store.routeCaptureHeadless(
              captureId = record.id,
              decision = UserDecision.SHARED,
              targetType = target.kind,
              targetId = target.id,
              targetName = target.name,
              participantIds = target.participantIds
            )
            CaptureEventBridge.emit(record.id)
            manager.cancel(notifId)
          }
        }
        finish()
      }
      .setNegativeButton("Ignore") { _, _ ->
        store.updateDecision(record.id, UserDecision.IGNORED)
        CaptureEventBridge.emit(record.id)
        manager.cancel(notifId)
        finish()
      }
      .setNeutralButton("Later") { _, _ -> finish() }
      .setOnCancelListener { finish() }
      .show()
  }
}
