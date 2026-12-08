import { requireOptionalNativeModule } from 'expo-modules-core';
import type { CaptureRecord, UserDecision } from '@juvaru/core';

interface JuvaruCaptureNative {
  isDebugBuild(): boolean;
  isNotificationAccessEnabled(): boolean;
  openNotificationAccessSettings(): boolean;
  isTestPackageAllowed(): boolean;
  setTestPackageAllowed(enabled: boolean): boolean;
  getPendingInbox(): CaptureRecord[];
  applyDecision(captureId: string, decision: UserDecision): boolean;
  clearInbox(): boolean;
  generateRandomHexKey(): string;
  getParserConfigVersion(): number;
  applySignedParserConfig(
    envelopeJson: string,
    publicKeyHex?: string
  ): { valid: boolean; version?: number; templateCount?: number; reason?: string };
  setShortcutsConfigured?(configured: boolean): boolean;
  ingestStructuredPayment?(
    amountMinor: number,
    currency: string,
    merchant: string,
    cardLast4: string | null,
    source: string
  ): { id: string; amountMinor: number; currency: string; merchant: string };
  scanTotalOnlyReceipt?(
    imageUri: string
  ): Promise<{ ok: boolean; id?: string; amountMinor?: number; currency?: string; merchant?: string; reason?: string }>;
  isDigestModeEnabled?(): boolean;
  setDigestModeEnabled?(enabled: boolean): boolean;
  scanReceiptTextTotalOnly?(
    rawText: string
  ): { ok: boolean; id?: string; amountMinor?: number; currency?: string; merchant?: string; reason?: string };
}

const nativeModule = requireOptionalNativeModule<JuvaruCaptureNative>('JuvaruCapture');

export const juvaruCapture = {
  isAvailable(): boolean {
    return nativeModule !== null;
  },
  isDebugBuild(): boolean {
    return nativeModule ? nativeModule.isDebugBuild() : false;
  },
  isNotificationAccessEnabled(): boolean {
    return nativeModule ? nativeModule.isNotificationAccessEnabled() : false;
  },
  openNotificationAccessSettings(): boolean {
    return nativeModule ? nativeModule.openNotificationAccessSettings() : false;
  },
  isTestPackageAllowed(): boolean {
    return nativeModule ? nativeModule.isTestPackageAllowed() : false;
  },
  setTestPackageAllowed(enabled: boolean): boolean {
    return nativeModule ? nativeModule.setTestPackageAllowed(enabled) : false;
  },
  getPendingInbox(): CaptureRecord[] {
    return nativeModule ? nativeModule.getPendingInbox() : [];
  },
  applyDecision(captureId: string, decision: UserDecision): boolean {
    return nativeModule ? nativeModule.applyDecision(captureId, decision) : false;
  },
  clearInbox(): boolean {
    return nativeModule ? nativeModule.clearInbox() : false;
  },
  generateRandomHexKey(): string | null {
    return nativeModule ? nativeModule.generateRandomHexKey() : null;
  },
  getParserConfigVersion(): number {
    return nativeModule ? nativeModule.getParserConfigVersion() : 0;
  },
  applySignedParserConfig(
    envelopeJson: string,
    publicKeyHex?: string
  ): { valid: boolean; version?: number; templateCount?: number; reason?: string } {
    if (!nativeModule) {
      return { valid: false, reason: 'native_module_unavailable' };
    }
    return nativeModule.applySignedParserConfig(envelopeJson, publicKeyHex);
  },
  setShortcutsConfigured(configured: boolean): boolean {
    if (!nativeModule?.setShortcutsConfigured) return false;
    return nativeModule.setShortcutsConfigured(configured);
  },
  ingestStructuredPayment(
    amountMinor: number,
    currency: string,
    merchant: string,
    cardLast4: string | null,
    source: string
  ) {
    if (!nativeModule?.ingestStructuredPayment) return null;
    return nativeModule.ingestStructuredPayment(amountMinor, currency, merchant, cardLast4, source);
  },
  async scanTotalOnlyReceipt(imageUri: string) {
    if (!nativeModule?.scanTotalOnlyReceipt) {
      return { ok: false, reason: 'vision_native_unavailable' };
    }
    return nativeModule.scanTotalOnlyReceipt(imageUri);
  },
  isDigestModeEnabled(): boolean {
    return nativeModule?.isDigestModeEnabled ? nativeModule.isDigestModeEnabled() : false;
  },
  setDigestModeEnabled(enabled: boolean): boolean {
    return nativeModule?.setDigestModeEnabled ? nativeModule.setDigestModeEnabled(enabled) : false;
  },
  scanReceiptTextTotalOnly(rawText: string) {
    if (!nativeModule?.scanReceiptTextTotalOnly) {
      return { ok: false, reason: 'native_receipt_unavailable' };
    }
    return nativeModule.scanReceiptTextTotalOnly(rawText);
  },
};
