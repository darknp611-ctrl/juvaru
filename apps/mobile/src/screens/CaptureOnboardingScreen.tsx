import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { Button, Card, Toggle, tokens, useTheme } from '@juvaru/ui';
import { ScreenHeader } from '../components/ScreenHeader';

export interface CaptureOnboardingScreenProps {
  hasNotificationAccess: boolean;
  consentGranted: boolean;
  onSaveConsent: (granted: boolean) => Promise<void>;
  onOpenSystemSettings: () => void;
  onBack: () => void;
}

export function CaptureOnboardingScreen({
  hasNotificationAccess,
  consentGranted,
  onSaveConsent,
  onOpenSystemSettings,
  onBack,
}: CaptureOnboardingScreenProps) {
  const { colors } = useTheme();
  const [acknowledged, setAcknowledged] = useState(consentGranted);

  const handleToggle = async (next: boolean) => {
    setAcknowledged(next);
    await onSaveConsent(next);
  };

  return (
    <View style={styles.root} testID="capture-onboarding-screen">
      <ScreenHeader
        title="Payment Capture Privacy"
        subtitle="Read this before enabling Notification Access"
        onBack={onBack}
      />
      <ScrollView contentContainerStyle={styles.container}>
        <Card>
          <View style={styles.iconRow}>
            <ShieldCheck color={colors.primary} size={24} />
            <Text style={[styles.heading, { color: colors.text }]}>
              What Juvaru Reads & Discards
            </Text>
          </View>
          <Text style={[styles.bullet, { color: colors.text }]}>
            1. Only your allowlisted wallet and bank apps are inspected. Messages from all other apps are dropped immediately in memory.
          </Text>
          <Text style={[styles.bullet, { color: colors.text }]}>
            2. Raw notification text is parsed on-device for amount, currency, merchant, and card last 4 digits, then immediately discarded.
          </Text>
          <Text style={[styles.bullet, { color: colors.text }]}>
            3. Unconfirmed captures stay in your on-device Pending Inbox and never create a shared expense or debt without your confirmation.
          </Text>
        </Card>

        <Toggle
          label="I understand and consent to local capture"
          description="Recorded locally in your consent log"
          value={acknowledged}
          testID="capture-consent-toggle"
          onValueChange={(next) => void handleToggle(next)}
        />

        <Button
          label={
            hasNotificationAccess
              ? 'Notification Access Enabled (Open Settings)'
              : 'Open Android Notification Access Settings'
          }
          disabled={!acknowledged}
          testID="onboarding-open-settings-btn"
          onPress={onOpenSystemSettings}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    padding: tokens.spacing.lg,
    gap: tokens.spacing.md,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.sm,
    marginBottom: tokens.spacing.md,
  },
  heading: {
    fontSize: tokens.typography.sizes.title,
    fontWeight: tokens.typography.weights.bold,
    flex: 1,
  },
  bullet: {
    fontSize: tokens.typography.sizes.body,
    marginBottom: tokens.spacing.sm,
  },
});
