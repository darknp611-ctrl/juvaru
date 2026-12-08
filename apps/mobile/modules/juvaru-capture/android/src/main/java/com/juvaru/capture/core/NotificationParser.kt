package com.juvaru.capture.core

import java.security.MessageDigest
import java.util.Locale
import kotlin.math.roundToInt

object NotificationParser {
  const val TEST_SHELL_PACKAGE = "com.android.shell"
  const val DEDUP_WINDOW_MS = 15L * 60L * 1000L

  val DEFAULT_WALLET_ALLOWLIST = setOf(
    "com.google.android.apps.walletnfcrel",
    "com.samsung.android.spay",
    "com.paypal.android.p2pmobile",
    "com.chase.sig.android",
    "net.bnpparibas.mescomptes",
    "com.rbc.mobile.android"
  )

  private val negativeRules: List<Pair<String, Regex>> = listOf(
    "otp" to Regex(
      """(?:verification code|one-time|\botp\b|passcode|security code|code de sécurité|3d secure|do not share)""",
      RegexOption.IGNORE_CASE
    ),
    "declined" to Regex(
      """(?:\bdeclined\b|\bfailed\b|insufficient funds|paiement refusé|\brefusé|\brejected\b|\bunsuccessful\b)""",
      RegexOption.IGNORE_CASE
    ),
    "promo" to Regex(
      """(?:\boffer\b|\bcashback\b|\bbonus\b|loyalty card|\breward\b|\bpromo\b|offre spéciale|\bgagnez\b|\bparrainant\b|save your)""",
      RegexOption.IGNORE_CASE
    ),
    "non-payment" to Regex(
      """(?:monthly statement|statement.*available|relevé mensuel)""",
      RegexOption.IGNORE_CASE
    )
  )

  private val paymentCueRegex = Regex(
    """(?:\bpaid\b|\bspent\b|\bpurchase\b|\bpending\b|\bauthorized\b|\btransaction\b|\breversed\b|\brefund\b|\bremboursement\b|\bpaiement\b|\bachat\b|payé|reçu)""",
    RegexOption.IGNORE_CASE
  )

  private val prefixAmountRegex = Regex(
    """(CA\$|CAD|US\$|USD|\$|£|GBP|€|EUR)\s*([0-9]+(?:[.,][0-9]{2}))""",
    RegexOption.IGNORE_CASE
  )

  private val suffixAmountRegex = Regex(
    """([0-9]+(?:[.,][0-9]{2}))\s*(€|EUR|£|GBP|\$\s*CAD|CAD|\$|USD)""",
    RegexOption.IGNORE_CASE
  )

  private val cardLast4Regex = Regex(
    """(?:•{2,4}|\*|ending in|card|carte)\s*(\d{4})\b""",
    RegexOption.IGNORE_CASE
  )

  private val merchantPatterns = listOf(
    Regex("""\b(?:at|chez|reçu de|from|to)\s+([A-Za-zÀ-ÖØ-öø-ÿ][A-Za-z0-9À-ÖØ-öø-ÿ'&.\- ]{1,45})""", RegexOption.IGNORE_CASE),
    Regex("""\bwith\s+(?!visa\b|mastercard\b|amex\b|card\b|carte\b)([A-Za-zÀ-ÖØ-öø-ÿ][A-Za-z0-9À-ÖØ-öø-ÿ'&.\- ]{1,45})""", RegexOption.IGNORE_CASE)
  )

  private val trailingCardStripRegex = Regex(
    """\b(?:with|using|on|par|avec)\s+(?:visa|mastercard|amex|card|carte).*$""",
    RegexOption.IGNORE_CASE
  )
  private val parenCardStripRegex = Regex("""\((?:card|carte).*?\)""", RegexOption.IGNORE_CASE)
  private val maskedDigitsStripRegex = Regex("""(?:•{2,4}|\*)\s*\d{4}.*$""", RegexOption.IGNORE_CASE)
  private val endingInStripRegex = Regex("""\bending in\s+\d{4}.*$""", RegexOption.IGNORE_CASE)

  fun normalizeMerchant(merchant: String): String {
    return merchant.trim()
      .lowercase(Locale.US)
      .replace(Regex("""[^a-z0-9]+"""), " ")
      .trim()
  }

  fun computeFingerprint(
    cardLast4: String?,
    amountMinor: Long,
    currency: String,
    merchant: String,
    timestampMs: Long,
    windowMs: Long = DEDUP_WINDOW_MS
  ): String {
    val bucket = timestampMs / windowMs
    val raw = listOf(
      cardLast4 ?: "nocard",
      amountMinor.toString(),
      currency.uppercase(Locale.US),
      normalizeMerchant(merchant),
      bucket.toString()
    ).joinToString("|")
    val digest = MessageDigest.getInstance("SHA-256").digest(raw.toByteArray(Charsets.UTF_8))
    return digest.joinToString("") { "%02x".format(it) }
  }

  fun parse(
    packageName: String,
    title: String,
    text: String,
    timestampMs: Long,
    allowlist: Set<String> = DEFAULT_WALLET_ALLOWLIST
  ): ParseResult {
    if (!allowlist.contains(packageName)) {
      return ParseResult.Ignored("not-allowlisted")
    }

    val combined = "$title $text".trim()
    for ((reason, regex) in negativeRules) {
      if (regex.containsMatchIn(combined)) {
        return ParseResult.Ignored(reason)
      }
    }

    if (!paymentCueRegex.containsMatchIn(text)) {
      return ParseResult.Ignored("non-payment")
    }

    val (amountMinor, currency) = extractAmountAndCurrency(text)
      ?: return ParseResult.Ignored("non-payment")

    if (amountMinor <= 0L) {
      return ParseResult.Ignored("non-payment")
    }

    val merchant = extractMerchant(text)
    val cardLast4 = cardLast4Regex.find(text)?.groupValues?.getOrNull(1)
    val status = detectStatus(text)

    val rawConfidence =
      (if (merchant != "Unknown Merchant") 0.5 else 0.25) +
      (if (cardLast4 != null) 0.25 else 0.15) +
      0.25
    val confidence = (rawConfidence.coerceAtMost(1.0) * 100.0).roundToInt() / 100.0

    val fingerprint = computeFingerprint(
      cardLast4 = cardLast4,
      amountMinor = amountMinor,
      currency = currency,
      merchant = merchant,
      timestampMs = timestampMs
    )

    return ParseResult.Captured(
      ParsedCapture(
        sourcePackage = packageName,
        amountMinor = amountMinor,
        currency = currency,
        merchant = merchant,
        cardLast4 = cardLast4,
        status = status,
        confidence = confidence,
        fingerprint = fingerprint,
        timestampMs = timestampMs
      )
    )
  }

  private fun extractAmountAndCurrency(text: String): Pair<Long, String>? {
    prefixAmountRegex.find(text)?.let { m ->
      val curr = resolveCurrency(m.groupValues[1], text)
      val minor = parseMinor(m.groupValues[2])
      return minor to curr
    }
    suffixAmountRegex.find(text)?.let { m ->
      val minor = parseMinor(m.groupValues[1])
      val curr = resolveCurrency(m.groupValues[2], text)
      return minor to curr
    }
    return null
  }

  private fun parseMinor(rawAmount: String): Long {
    val parts = rawAmount.replace(',', '.').split('.')
    val whole = parts.getOrNull(0)?.toLongOrNull() ?: 0L
    val frac = parts.getOrNull(1)?.padEnd(2, '0')?.take(2)?.toLongOrNull() ?: 0L
    return whole * 100L + frac
  }

  private fun resolveCurrency(tokenRaw: String, fullText: String): String {
    return when (tokenRaw.trim().uppercase(Locale.US)) {
      "CA$", "CAD", "$ CAD" -> "CAD"
      "US$", "USD" -> "USD"
      "€", "EUR" -> "EUR"
      "£", "GBP" -> "GBP"
      "$" -> if (Regex("""\bCAD\b""", RegexOption.IGNORE_CASE).containsMatchIn(fullText)) "CAD" else "USD"
      else -> "USD"
    }
  }

  private fun detectStatus(text: String): CaptureStatus {
    return when {
      Regex("""\b(refund|refunded|remboursement)\b""", RegexOption.IGNORE_CASE).containsMatchIn(text) -> CaptureStatus.REFUNDED
      Regex("""\b(reversed|reversal|annul[ée])\b""", RegexOption.IGNORE_CASE).containsMatchIn(text) -> CaptureStatus.REVERSED
      Regex("""\b(pending|authorized|autorisation|en attente)\b""", RegexOption.IGNORE_CASE).containsMatchIn(text) -> CaptureStatus.PENDING
      else -> CaptureStatus.POSTED
    }
  }

  private fun extractMerchant(text: String): String {
    for (p in merchantPatterns) {
      val m = p.find(text) ?: continue
      val cleaned = m.groupValues[1]
        .replace(trailingCardStripRegex, "")
        .replace(parenCardStripRegex, "")
        .replace(maskedDigitsStripRegex, "")
        .replace(endingInStripRegex, "")
        .trim()
      if (cleaned.isNotEmpty()) return cleaned
    }
    return "Unknown Merchant"
  }

  /**
   * Android total-only receipt scan: reads ONLY merchant header, total amount, and currency,
   * then discards raw receipt text (never storing line items).
   */
  fun parseReceiptTotalOnly(
    rawText: String,
    timestampMs: Long,
    sourcePackage: String = "com.juvaru.android.receipt"
  ): ParseResult {
    val lines = rawText.lines().map { it.trim() }.filter { it.isNotEmpty() }
    if (lines.isEmpty()) return ParseResult.Ignored("non-payment")

    val totalLineRegex = Regex(
      """^(?!.*sub\s*-?total)(?:grand\s+total|total\s+due|amount\s+due|montant\s+ttc|total\s+ttc|\btotal\b|\bmontant\b)""",
      RegexOption.IGNORE_CASE
    )
    var bestMatch: Pair<Long, String>? = null
    for (line in lines.asReversed()) {
      if (totalLineRegex.containsMatchIn(line)) {
        val parsed = extractAmountAndCurrency(line)
        if (parsed != null && parsed.first > 0L) {
          bestMatch = parsed
          break
        }
      }
    }
    if (bestMatch == null) {
      var largestMinor = 0L
      var largestCurr = "USD"
      for (line in lines) {
        if (Regex("""sub\s*-?total|change\s+due""", RegexOption.IGNORE_CASE).containsMatchIn(line)) {
          continue
        }
        val parsed = extractAmountAndCurrency(line)
        if (parsed != null && parsed.first > largestMinor) {
          largestMinor = parsed.first
          largestCurr = parsed.second
        }
      }
      if (largestMinor <= 0L) return ParseResult.Ignored("non-payment")
      bestMatch = largestMinor to largestCurr
    }

    val rawMerchant = lines.firstOrNull { line ->
      !Regex("""^(receipt|facture|date|time|total|sub|tax|tva|\d{2}[/-]\d{2})""", RegexOption.IGNORE_CASE)
        .containsMatchIn(line) && line.any { it.isLetter() }
    }?.take(40) ?: "Scanned Receipt"

    val (amountMinor, currency) = bestMatch
    val fp = computeFingerprint(
      cardLast4 = null,
      amountMinor = amountMinor,
      currency = currency,
      merchant = rawMerchant,
      timestampMs = timestampMs
    )
    return ParseResult.Captured(
      ParsedCapture(
        sourcePackage = sourcePackage,
        amountMinor = amountMinor,
        currency = currency,
        merchant = rawMerchant,
        cardLast4 = null,
        status = CaptureStatus.POSTED,
        confidence = 0.88,
        fingerprint = fp,
        timestampMs = timestampMs
      )
    )
  }
}
