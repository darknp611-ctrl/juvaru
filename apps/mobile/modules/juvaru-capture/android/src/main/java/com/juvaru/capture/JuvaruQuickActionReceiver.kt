package com.juvaru.capture

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.juvaru.capture.core.CaptureStore
import com.juvaru.capture.core.UserDecision

class JuvaruQuickActionReceiver : BroadcastReceiver() {

  override fun onReceive(context: Context, intent: Intent?) {
    val captureId = intent?.getStringExtra(EXTRA_CAPTURE_ID) ?: return
    val decision = when (intent.action) {
      ACTION_MARK_PERSONAL -> UserDecision.PERSONAL
      ACTION_MARK_SHARE_LAST_GROUP -> UserDecision.SHARED
      ACTION_MARK_IGNORE -> UserDecision.IGNORED
      else -> return
    }

    val store = CaptureStore(context.applicationContext)
    store.updateDecision(captureId, decision)

    val notifId = intent.getIntExtra(EXTRA_NOTIF_ID, 0)
    if (notifId != 0) {
      val manager = context.applicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      manager.cancel(notifId)
    }
  }

  companion object {
    const val ACTION_MARK_PERSONAL = "com.juvaru.capture.ACTION_MARK_PERSONAL"
    const val ACTION_MARK_SHARE_LAST_GROUP = "com.juvaru.capture.ACTION_MARK_SHARE_LAST_GROUP"
    const val ACTION_MARK_IGNORE = "com.juvaru.capture.ACTION_MARK_IGNORE"
    const val EXTRA_CAPTURE_ID = "capture_id"
    const val EXTRA_NOTIF_ID = "notif_id"
  }
}
