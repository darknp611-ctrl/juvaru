package com.juvaru.capture

import android.content.ComponentName
import android.content.Intent
import android.provider.Settings
import com.juvaru.capture.core.CaptureStore
import com.juvaru.capture.core.NotificationParser
import com.juvaru.capture.core.ParseResult
import com.juvaru.capture.core.SignedConfigManager
import com.juvaru.capture.core.UserDecision
import com.juvaru.capture.core.VerifyEnvelopeOutcome
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class JuvaruCaptureModule : Module() {
  private val context
    get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("JuvaruCapture")

    Function("isDebugBuild") {
      BuildConfig.DEBUG
    }

    Function("isNotificationAccessEnabled") {
      val flat = Settings.Secure.getString(
        context.contentResolver,
        "enabled_notification_listeners"
      ).orEmpty()
      val cn = ComponentName(context, JuvaruNotificationListenerService::class.java).flattenToString()
      flat.split(":").any { it.equals(cn, ignoreCase = true) }
    }

    Function("openNotificationAccessSettings") {
      val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(intent)
      true
    }

    Function("isTestPackageAllowed") {
      CaptureStore(context).isTestPackageAllowed()
    }

    Function("setTestPackageAllowed") { enabled: Boolean ->
      CaptureStore(context).setTestPackageAllowed(enabled)
    }

    Function("getPendingInbox") {
      CaptureStore(context).listAll().map { r ->
        mapOf(
          "id" to r.id,
          "fingerprint" to r.fingerprint,
          "sourcePackage" to r.sourcePackage,
          "amountMinor" to r.amountMinor.toDouble(),
          "currency" to r.currency,
          "merchant" to r.merchant,
          "cardLast4" to r.cardLast4,
          "status" to r.status.name,
          "decision" to r.decision.name,
          "linkedCaptureId" to r.linkedCaptureId,
          "confidence" to r.confidence,
          "createdAtMs" to r.createdAtMs.toDouble(),
          "updatedAtMs" to r.updatedAtMs.toDouble()
        )
      }
    }

    Function("applyDecision") { captureId: String, decision: String ->
      val parsedDecision = UserDecision.valueOf(decision.uppercase())
      CaptureStore(context).updateDecision(captureId, parsedDecision)
    }

    Function("clearInbox") {
      CaptureStore(context).clearAll()
      true
    }

    Function("generateRandomHexKey") {
      val bytes = ByteArray(32)
      java.security.SecureRandom().nextBytes(bytes)
      bytes.joinToString("") { "%02x".format(it) }
    }

    Function("getParserConfigVersion") {
      SignedConfigManager.getCurrentVersion(context).toInt()
    }

    Function("applySignedParserConfig") { envelopeJson: String, publicKeyHex: String? ->
      val key = publicKeyHex ?: SignedConfigManager.DEFAULT_PUBLIC_KEY_HEX
      when (val outcome = SignedConfigManager.verifyAndApplyEnvelope(context, envelopeJson, key)) {
        is VerifyEnvelopeOutcome.Accepted -> mapOf(
          "valid" to true,
          "version" to outcome.version.toInt(),
          "templateCount" to outcome.templates.size
        )
        is VerifyEnvelopeOutcome.Rejected -> mapOf(
          "valid" to false,
          "reason" to outcome.reason
        )
      }
    }

    Function("isDigestModeEnabled") {
      CaptureStore(context).isDigestModeEnabled()
    }

    Function("setDigestModeEnabled") { enabled: Boolean ->
      CaptureStore(context).setDigestModeEnabled(enabled)
    }

    Function("scanReceiptTextTotalOnly") { rawText: String ->
      val now = System.currentTimeMillis()
      when (val res = NotificationParser.parseReceiptTotalOnly(rawText, now)) {
        is ParseResult.Captured -> {
          val record = CaptureStore(context).ingest(res.capture)
          mapOf(
            "ok" to true,
            "id" to record.id,
            "amountMinor" to record.amountMinor.toDouble(),
            "currency" to record.currency,
            "merchant" to record.merchant
          )
        }
        is ParseResult.Ignored -> mapOf(
          "ok" to false,
          "reason" to res.reason
        )
      }
    }
  }
}
