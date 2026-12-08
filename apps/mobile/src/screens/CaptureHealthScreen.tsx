import React, { useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  evaluateCaptureHealth,
  IOS_SHORTCUT_TEMPLATES,
  parseTotalOnlyReceiptText,
  type ParsedCapture,
} from '@juvaru/core';
import { Button, Card, Chip, Input, ListItem, tokens, useTheme } from '@juvaru/ui';
import { ScreenHeader } from '../components/ScreenHeader';
import { t } from '../i18n';
import { juvaruCapture } from '../native/juvaruCapture';
import type { AppDataSnapshot } from '../types/navigation';
import { formatMinorPlain } from '../utils/formatting';

export interface CaptureHealthScreenProps {
  data: AppDataSnapshot;
  onQueueParsedCapture: (parsed: ParsedCapture) => Promise<void>;
  onRefreshCaptures?: () => Promise<void>;
  onOpenSystemSettings: () => void;
  onBack: () => void;
}

const SAMPLE_RECEIPT_TEXT = [
  'BLUE BOTTLE COFFEE',
  '123 Market St',
  'Latte               $6.50',
  'Croissant           $5.25',
  'Subtotal           $11.75',
  'Tax                 $1.00',
  'TOTAL              $12.75',
  'Visa ending in 4242',
].join('\n');

export function CaptureHealthScreen({
  data,
  onQueueParsedCapture,
  onRefreshCaptures,
  onOpenSystemSettings,
  onBack,
}: CaptureHealthScreenProps) {
  const { colors } = useTheme();
  const [receiptText, setReceiptText] = useState('');
  const [scanStatus, setScanStatus] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activePlatform: 'ios' | 'android' = Platform.OS === 'ios' ? 'ios' : 'android';
  const health = useMemo(
    () =>
      evaluateCaptureHealth({
        platform: activePlatform,
        hasNotificationAccess: data.hasNotificationAccess,
        allowlistCount: data.allowlist.length,
        signedConfigVersion: data.signedConfigVersion,
        shortcutsConfigured: data.hasNotificationAccess,
        captures: data.captures,
      }),
    [activePlatform, data.allowlist.length, data.captures, data.hasNotificationAccess, data.signedConfigVersion]
  );

  const handleExtractTotalOnly = async () => {
    setScanError(null);
    setScanStatus(null);
    const raw = receiptText;
    // Raw receipt text is cleared immediately after parsing and never persisted.
    setReceiptText('');

    if (!raw.trim()) {
      setScanError('Paste or load receipt text first.');
      return;
    }

    setBusy(true);
    try {
      if (Platform.OS === 'android' && juvaruCapture.isAvailable()) {
        const nativeRes = juvaruCapture.scanReceiptTextTotalOnly(raw);
        if (nativeRes.ok && nativeRes.amountMinor && nativeRes.currency && nativeRes.merchant) {
          if (onRefreshCaptures) {
            await onRefreshCaptures();
          }
          setScanStatus(
            `${nativeRes.merchant} • ${nativeRes.currency} ${formatMinorPlain(
              nativeRes.amountMinor
            )} — ${t(data.locale, 'receiptScanSuccess')}`
          );
          return;
        }
      }

      const parsed = parseTotalOnlyReceiptText(raw, {
        sourcePackage: 'receipt_total_scan',
        timestampMs: Date.now(),
      });
      if (!parsed.ok) {
        setScanError(
          parsed.reason === 'empty_text'
            ? 'Paste or load receipt text first.'
            : 'No positive receipt total found.'
        );
        return;
      }

      await onQueueParsedCapture(parsed.capture);
      setScanStatus(
        `${parsed.capture.merchant} • ${parsed.capture.currency} ${formatMinorPlain(
          parsed.capture.amountMinor
        )} — ${t(data.locale, 'receiptScanSuccess')}`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root} testID="capture-health-screen">
      <ScreenHeader
        title={t(data.locale, 'captureHealthTitle')}
        subtitle={`${health.platform.toUpperCase()} • ${health.status.toUpperCase()}`}
        onBack={onBack}
      />
      <ScrollView contentContainerStyle={styles.container}>
        <Card testID="capture-health-summary-card">
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t(data.locale, 'captureHealthTitle')}
          </Text>
          <Text style={[styles.body, { color: colors.textMuted }]} testID="capture-health-honest-note">
            {health.honestNote}
          </Text>
          <ListItem
            title="Captured / Unreviewed / Confirmed"
            testID="capture-health-counts-row"
            right={
              <Text style={[styles.metric, { color: colors.text }]}>
                {`${health.totalCaptured} / ${health.unreviewedCount} / ${health.confirmedCount}`}
              </Text>
            }
          />
          <ListItem
            title="Signed Parser Config Version"
            testID="capture-health-config-row"
            right={
              <Text style={[styles.metric, { color: colors.text }]}>
                {`v${health.signedConfigVersion}`}
              </Text>
            }
          />
          <ListItem
            title="Channels (Android / iOS & Receipt)"
            right={
              <Text style={[styles.metric, { color: colors.text }]}>
                {`${health.androidChannelCount} / ${health.iosChannelCount}`}
              </Text>
            }
          />
        </Card>

        <Card testID="ios-guided-setup-card">
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t(data.locale, 'iosGuidedSetupTitle')}
          </Text>
          <View style={styles.chipRow}>
            <Chip
              label="AppIntent: RecordJuvaruPaymentIntent"
              selected
              testID="ios-intent-chip"
            />
            <Chip label="WidgetKit + Action Button" selected={false} />
          </View>
          {IOS_SHORTCUT_TEMPLATES.map((tpl, idx) => (
            <ListItem
              key={tpl.id}
              title={t(data.locale, tpl.titleKey)}
              subtitle={`${t(data.locale, tpl.descKey)} (${tpl.deepLinkUrl})`}
              testID={`ios-template-item-${idx}`}
            />
          ))}
          <View style={styles.spacer} />
          <Button
            label={
              Platform.OS === 'ios'
                ? 'Open Apple Shortcuts'
                : 'Open System Capture Settings'
            }
            variant="secondary"
            testID="capture-health-open-settings-btn"
            onPress={onOpenSystemSettings}
          />
        </Card>

        <Card testID="receipt-total-scan-card">
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t(data.locale, 'receiptTotalScanTitle')}
          </Text>
          <Input
            label="Receipt / Share-Sheet Text (discarded immediately)"
            value={receiptText}
            onChangeText={setReceiptText}
            placeholder="Paste receipt text or tap Load Sample Receipt"
            multiline
            numberOfLines={4}
            testID="receipt-text-input"
          />
          <View style={styles.actionsRow}>
            <Button
              label={t(data.locale, 'receiptLoadSampleBtn')}
              variant="secondary"
              style={styles.flexBtn}
              testID="receipt-load-sample-btn"
              onPress={() => {
                setReceiptText(SAMPLE_RECEIPT_TEXT);
                setScanError(null);
                setScanStatus(null);
              }}
            />
            <Button
              label={t(data.locale, 'receiptScanBtn')}
              style={styles.flexBtn}
              disabled={busy || !receiptText.trim()}
              testID="receipt-scan-btn"
              onPress={() => void handleExtractTotalOnly()}
            />
          </View>
          {scanStatus ? (
            <Text style={[styles.status, { color: colors.positive }]} testID="receipt-scan-status">
              {scanStatus}
            </Text>
          ) : null}
          {scanError ? (
            <Text style={[styles.status, { color: colors.negative }]} testID="receipt-scan-error">
              {scanError}
            </Text>
          ) : null}
        </Card>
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
  sectionTitle: {
    fontSize: tokens.typography.sizes.title,
    fontWeight: tokens.typography.weights.bold,
    marginBottom: tokens.spacing.xs,
  },
  body: {
    fontSize: tokens.typography.sizes.body,
    marginBottom: tokens.spacing.sm,
  },
  metric: {
    fontSize: tokens.typography.sizes.body,
    fontWeight: tokens.typography.weights.bold,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.spacing.sm,
    marginBottom: tokens.spacing.sm,
  },
  spacer: {
    height: tokens.spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: tokens.spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
  status: {
    fontSize: tokens.typography.sizes.body,
    fontWeight: tokens.typography.weights.semibold,
    marginTop: tokens.spacing.sm,
  },
});
