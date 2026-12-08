package com.juvaru.capture

import com.juvaru.capture.core.CaptureStatus
import com.juvaru.capture.core.NotificationParser
import com.juvaru.capture.core.ParseResult
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class NotificationParserTest {

  @Test
  fun parsesEnglishGoogleWalletPayment() {
    val res = NotificationParser.parse(
      packageName = "com.google.android.apps.walletnfcrel",
      title = "Google Wallet",
      text = "Paid $14.50 at Trader Joe's with Visa •••• 4821",
      timestampMs = 1765160000000L
    )
    assertTrue(res is ParseResult.Captured)
    val c = (res as ParseResult.Captured).capture
    assertEquals(1450L, c.amountMinor)
    assertEquals("USD", c.currency)
    assertEquals("Trader Joe's", c.merchant)
    assertEquals("4821", c.cardLast4)
    assertEquals(CaptureStatus.POSTED, c.status)
  }

  @Test
  fun parsesFrenchBankPayment() {
    val res = NotificationParser.parse(
      packageName = "net.bnpparibas.mescomptes",
      title = "BNP Paribas",
      text = "Paiement de 18,50 € chez Boulangerie Paul par carte *4321",
      timestampMs = 1765164200000L
    )
    assertTrue(res is ParseResult.Captured)
    val c = (res as ParseResult.Captured).capture
    assertEquals(1850L, c.amountMinor)
    assertEquals("EUR", c.currency)
    assertEquals("Boulangerie Paul", c.merchant)
    assertEquals("4321", c.cardLast4)
  }

  @Test
  fun ignoresOtpPromoAndDeclined() {
    val otp = NotificationParser.parse(
      "com.chase.sig.android",
      "Chase Security",
      "Your one-time verification code is 482910 for your $45.00 purchase.",
      1765170200000L
    )
    val promo = NotificationParser.parse(
      "com.google.android.apps.walletnfcrel",
      "Google Wallet",
      "Offer: Get $5 cashback when you spend $25 at Starbucks",
      1765169000000L
    )
    val declined = NotificationParser.parse(
      "com.samsung.android.spay",
      "Samsung Wallet",
      "Payment declined: $89.00 at Best Buy due to insufficient funds",
      1765171400000L
    )
    assertTrue(otp is ParseResult.Ignored)
    assertTrue(promo is ParseResult.Ignored)
    assertTrue(declined is ParseResult.Ignored)
  }

  @Test
  fun dropsNonAllowlistedPackageInMemory() {
    val whatsapp = NotificationParser.parse(
      packageName = "com.whatsapp",
      title = "Alex",
      text = "Paid $25.00 at Taco Bell",
      timestampMs = 1765173800000L
    )
    assertEquals(ParseResult.Ignored("not-allowlisted"), whatsapp)
  }
}
