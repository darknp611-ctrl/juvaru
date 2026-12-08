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
};
