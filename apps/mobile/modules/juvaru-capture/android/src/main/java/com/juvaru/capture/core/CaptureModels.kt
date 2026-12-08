package com.juvaru.capture.core

enum class CaptureStatus {
  DETECTED,
  PENDING,
  POSTED,
  REVERSED,
  REFUNDED
}

enum class UserDecision {
  UNREVIEWED,
  SHARED,
  PERSONAL,
  IGNORED
}

data class ParsedCapture(
  val sourcePackage: String,
  val amountMinor: Long,
  val currency: String,
  val merchant: String,
  val cardLast4: String?,
  val status: CaptureStatus,
  val confidence: Double,
  val fingerprint: String,
  val timestampMs: Long
)

sealed class ParseResult {
  data class Captured(val capture: ParsedCapture) : ParseResult()
  data class Ignored(val reason: String) : ParseResult()
}

data class CaptureRecord(
  val id: String,
  val fingerprint: String,
  val sourcePackage: String,
  val amountMinor: Long,
  val currency: String,
  val merchant: String,
  val cardLast4: String?,
  val status: CaptureStatus,
  val decision: UserDecision,
  val linkedCaptureId: String?,
  val confidence: Double,
  val createdAtMs: Long,
  val updatedAtMs: Long
)
