package com.juvaru.capture.core

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import com.juvaru.capture.BuildConfig
import java.util.UUID

class CaptureStore(context: Context) : SQLiteOpenHelper(
  context.applicationContext,
  DB_NAME,
  null,
  DB_VERSION
) {
  private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  override fun onCreate(db: SQLiteDatabase) {
    // Raw notification text is NEVER stored in SQLite.
    db.execSQL(
      """
      CREATE TABLE IF NOT EXISTS $TABLE_CAPTURES (
        id TEXT PRIMARY KEY,
        fingerprint TEXT NOT NULL,
        source_package TEXT NOT NULL,
        amount_minor INTEGER NOT NULL,
        currency TEXT NOT NULL,
        merchant TEXT NOT NULL,
        card_last4 TEXT,
        capture_status TEXT NOT NULL,
        user_decision TEXT NOT NULL,
        linked_capture_id TEXT,
        confidence REAL NOT NULL,
        created_at_ms INTEGER NOT NULL,
        updated_at_ms INTEGER NOT NULL
      )
      """.trimIndent()
    )
    db.execSQL("CREATE INDEX IF NOT EXISTS idx_captures_fp ON $TABLE_CAPTURES (fingerprint)")
  }

  override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
    // Phase 0 schema
  }

  fun isTestPackageAllowed(): Boolean {
    if (!BuildConfig.DEBUG) return false
    return prefs.getBoolean(KEY_DEBUG_ALLOW_TEST_PKG, true)
  }

  fun setTestPackageAllowed(enabled: Boolean): Boolean {
    if (!BuildConfig.DEBUG) return false
    prefs.edit().putBoolean(KEY_DEBUG_ALLOW_TEST_PKG, enabled).apply()
    return enabled
  }

  fun isDigestModeEnabled(): Boolean {
    return prefs.getBoolean(KEY_DIGEST_MODE_ENABLED, false)
  }

  fun setDigestModeEnabled(enabled: Boolean): Boolean {
    prefs.edit().putBoolean(KEY_DIGEST_MODE_ENABLED, enabled).apply()
    return enabled
  }

  @Synchronized
  fun countUnreviewed(): Int {
    readableDatabase.rawQuery(
      "SELECT COUNT(*) FROM $TABLE_CAPTURES WHERE user_decision = 'UNREVIEWED'",
      null
    ).use { c ->
      return if (c.moveToFirst()) c.getInt(0) else 0
    }
  }

  fun getEffectiveAllowlist(): Set<String> {
    val base = NotificationParser.DEFAULT_WALLET_ALLOWLIST.toMutableSet()
    if (isTestPackageAllowed()) {
      base.add(NotificationParser.TEST_SHELL_PACKAGE)
    }
    return base
  }

  @Synchronized
  fun ingest(parsed: ParsedCapture): CaptureRecord {
    val db = writableDatabase
    if (parsed.status == CaptureStatus.REFUNDED || parsed.status == CaptureStatus.REVERSED) {
      val linkedId = findMatchingOriginalId(db, parsed)
      val id = UUID.randomUUID().toString()
      val record = CaptureRecord(
        id = id,
        fingerprint = parsed.fingerprint,
        sourcePackage = parsed.sourcePackage,
        amountMinor = parsed.amountMinor,
        currency = parsed.currency,
        merchant = parsed.merchant,
        cardLast4 = parsed.cardLast4,
        status = parsed.status,
        decision = UserDecision.UNREVIEWED,
        linkedCaptureId = linkedId,
        confidence = parsed.confidence,
        createdAtMs = parsed.timestampMs,
        updatedAtMs = parsed.timestampMs
      )
      insertRecord(db, record)
      return record
    }

    val existing = findPendingOrMatchingByFingerprint(db, parsed.fingerprint)
    if (existing != null) {
      val shouldUpgrade =
        (existing.status == CaptureStatus.PENDING && parsed.status == CaptureStatus.POSTED) ||
        existing.status == parsed.status
      if (shouldUpgrade) {
        val values = ContentValues().apply {
          put("capture_status", parsed.status.name)
          put("confidence", maxOf(existing.confidence, parsed.confidence))
          put("updated_at_ms", parsed.timestampMs)
        }
        db.update(TABLE_CAPTURES, values, "id = ?", arrayOf(existing.id))
        return existing.copy(
          status = parsed.status,
          confidence = maxOf(existing.confidence, parsed.confidence),
          updatedAtMs = parsed.timestampMs
        )
      }
    }

    val created = CaptureRecord(
      id = UUID.randomUUID().toString(),
      fingerprint = parsed.fingerprint,
      sourcePackage = parsed.sourcePackage,
      amountMinor = parsed.amountMinor,
      currency = parsed.currency,
      merchant = parsed.merchant,
      cardLast4 = parsed.cardLast4,
      status = parsed.status,
      decision = UserDecision.UNREVIEWED,
      linkedCaptureId = null,
      confidence = parsed.confidence,
      createdAtMs = parsed.timestampMs,
      updatedAtMs = parsed.timestampMs
    )
    insertRecord(db, created)
    return created
  }

  @Synchronized
  fun updateDecision(captureId: String, decision: UserDecision, nowMs: Long = System.currentTimeMillis()): Boolean {
    val values = ContentValues().apply {
      put("user_decision", decision.name)
      put("updated_at_ms", nowMs)
    }
    return writableDatabase.update(TABLE_CAPTURES, values, "id = ?", arrayOf(captureId)) > 0
  }

  @Synchronized
  fun listAll(): List<CaptureRecord> {
    val list = mutableListOf<CaptureRecord>()
    readableDatabase.rawQuery(
      "SELECT * FROM $TABLE_CAPTURES ORDER BY created_at_ms DESC",
      null
    ).use { cursor ->
      while (cursor.moveToNext()) {
        list.add(readCursor(cursor))
      }
    }
    return list
  }

  @Synchronized
  fun clearAll() {
    writableDatabase.delete(TABLE_CAPTURES, null, null)
  }

  private fun insertRecord(db: SQLiteDatabase, r: CaptureRecord) {
    val values = ContentValues().apply {
      put("id", r.id)
      put("fingerprint", r.fingerprint)
      put("source_package", r.sourcePackage)
      put("amount_minor", r.amountMinor)
      put("currency", r.currency)
      put("merchant", r.merchant)
      put("card_last4", r.cardLast4)
      put("capture_status", r.status.name)
      put("user_decision", r.decision.name)
      put("linked_capture_id", r.linkedCaptureId)
      put("confidence", r.confidence)
      put("created_at_ms", r.createdAtMs)
      put("updated_at_ms", r.updatedAtMs)
    }
    db.insertOrThrow(TABLE_CAPTURES, null, values)
  }

  private fun findPendingOrMatchingByFingerprint(db: SQLiteDatabase, fp: String): CaptureRecord? {
    db.rawQuery(
      "SELECT * FROM $TABLE_CAPTURES WHERE fingerprint = ? AND capture_status NOT IN ('REFUNDED','REVERSED') ORDER BY created_at_ms DESC LIMIT 1",
      arrayOf(fp)
    ).use { c ->
      return if (c.moveToFirst()) readCursor(c) else null
    }
  }

  private fun findMatchingOriginalId(db: SQLiteDatabase, refund: ParsedCapture): String? {
    val normTarget = NotificationParser.normalizeMerchant(refund.merchant)
    db.rawQuery(
      "SELECT id, merchant FROM $TABLE_CAPTURES WHERE amount_minor = ? AND currency = ? AND capture_status IN ('POSTED','PENDING') ORDER BY created_at_ms DESC",
      arrayOf(refund.amountMinor.toString(), refund.currency)
    ).use { c ->
      while (c.moveToNext()) {
        val id = c.getString(0)
        val merchant = c.getString(1)
        if (NotificationParser.normalizeMerchant(merchant) == normTarget) {
          return id
        }
      }
    }
    return null
  }

  private fun readCursor(c: android.database.Cursor): CaptureRecord {
    return CaptureRecord(
      id = c.getString(c.getColumnIndexOrThrow("id")),
      fingerprint = c.getString(c.getColumnIndexOrThrow("fingerprint")),
      sourcePackage = c.getString(c.getColumnIndexOrThrow("source_package")),
      amountMinor = c.getLong(c.getColumnIndexOrThrow("amount_minor")),
      currency = c.getString(c.getColumnIndexOrThrow("currency")),
      merchant = c.getString(c.getColumnIndexOrThrow("merchant")),
      cardLast4 = c.getString(c.getColumnIndexOrThrow("card_last4")),
      status = CaptureStatus.valueOf(c.getString(c.getColumnIndexOrThrow("capture_status"))),
      decision = UserDecision.valueOf(c.getString(c.getColumnIndexOrThrow("user_decision"))),
      linkedCaptureId = c.getString(c.getColumnIndexOrThrow("linked_capture_id")),
      confidence = c.getDouble(c.getColumnIndexOrThrow("confidence")),
      createdAtMs = c.getLong(c.getColumnIndexOrThrow("created_at_ms")),
      updatedAtMs = c.getLong(c.getColumnIndexOrThrow("updated_at_ms"))
    )
  }

  companion object {
    const val DB_NAME = "juvaru_captures.db"
    const val DB_VERSION = 1
    const val TABLE_CAPTURES = "captures"
    private const val PREFS_NAME = "juvaru_capture_prefs"
    private const val KEY_DEBUG_ALLOW_TEST_PKG = "debug_allow_test_pkg"
    private const val KEY_DIGEST_MODE_ENABLED = "digest_mode_enabled"
  }
}
