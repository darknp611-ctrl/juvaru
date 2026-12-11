import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Receipt, Sparkles, Split } from 'lucide-react-native';
import { Button, Card, Chip, tokens, useTheme, type ThemeMode } from '@juvaru/ui';
import { t, type AppLocale } from '../i18n';

export interface WelcomeScreenProps {
  locale: AppLocale;
  themeMode: ThemeMode;
  isDebugBuild: boolean;
  onCreateAccount: () => void;
  onSignIn: () => void;
  onContinueOffline: () => void;
  onReplayGuide: () => void;
  onChangeLocale: (next: AppLocale) => void;
  onChangeThemeMode: (next: ThemeMode) => void;
  onOpenPlayground?: () => void;
}

export function WelcomeScreen({
  locale,
  themeMode,
  isDebugBuild,
  onCreateAccount,
  onSignIn,
  onContinueOffline,
  onReplayGuide,
  onChangeLocale,
  onChangeThemeMode,
  onOpenPlayground,
}: WelcomeScreenProps) {
  const { colors } = useTheme();
  const showDebug = __DEV__ || isDebugBuild;

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.container}
      testID="welcome-screen"
    >
      <View style={styles.topRow}>
        <Button
          label={t(locale, 'welcomeReplayGuideBtn')}
          variant="text"
          testID="welcome-replay-guide-btn"
          onPress={onReplayGuide}
        />
        <Chip
          label={locale.toUpperCase()}
          tone="secondary"
          selected
          testID="welcome-locale-chip"
          onPress={() => onChangeLocale(locale === 'en' ? 'fr' : 'en')}
        />
      </View>

      <View style={styles.heroWrap}>
        <View style={[styles.heroStage, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}>
          <View style={[styles.orbitBadge, { backgroundColor: colors.secondarySoft }]}>
            <Split color={colors.secondary} size={20} />
          </View>
          <View style={[styles.logoTile, { backgroundColor: colors.primaryFill }]}>
            <Receipt color={colors.onPrimary} size={30} />
          </View>
          <View style={[styles.sparkPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Sparkles color={colors.primary} size={14} />
            <Text style={[styles.sparkText, { color: colors.text }]}>{t(locale, 'appName')}</Text>
          </View>
        </View>

        <Text style={[styles.wordmark, { color: colors.text }]}>{t(locale, 'appName')}</Text>
        <Text style={[styles.tagline, { color: colors.textMuted }]}>
          {t(locale, 'welcomeTagline')}
        </Text>
      </View>

      <View style={styles.actions}>
        <Button
          label={t(locale, 'welcomeCreateAccountBtn')}
          variant="primary"
          testID="welcome-create-account-btn"
          onPress={onCreateAccount}
        />
        <Button
          label={t(locale, 'welcomeSignInBtn')}
          variant="secondary"
          testID="welcome-sign-in-btn"
          onPress={onSignIn}
        />
        <Button
          label={t(locale, 'welcomeContinueOfflineBtn')}
          variant="text"
          testID="welcome-continue-offline-btn"
          onPress={onContinueOffline}
        />
        <Text style={[styles.offlineHint, { color: colors.textMuted }]}>
          {t(locale, 'welcomeOfflineHint')}
        </Text>
      </View>

      {showDebug ? (
        <Card style={styles.debugCard} testID="welcome-debug-card">
          <Text style={[styles.debugTitle, { color: colors.textMuted }]}>
            {t(locale, 'authDebugSectionTitle')}
          </Text>
          <View style={styles.debugRow}>
            <Chip
              label="Light"
              tone="primary"
              selected={themeMode === 'light'}
              testID="welcome-debug-theme-light"
              onPress={() => onChangeThemeMode('light')}
            />
            <Chip
              label="Dark"
              tone="primary"
              selected={themeMode === 'dark'}
              testID="welcome-debug-theme-dark"
              onPress={() => onChangeThemeMode('dark')}
            />
            {onOpenPlayground ? (
              <Button
                label="Playground"
                variant="ghost"
                testID="welcome-debug-playground-btn"
                onPress={onOpenPlayground}
              />
            ) : null}
          </View>
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    padding: tokens.spacing.lg,
    justifyContent: 'space-between',
    gap: tokens.spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroWrap: {
    alignItems: 'center',
    gap: tokens.spacing.sm,
    paddingVertical: tokens.spacing.md,
  },
  heroStage: {
    width: 196,
    height: 156,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: tokens.spacing.md,
    position: 'relative',
  },
  orbitBadge: {
    position: 'absolute',
    top: tokens.spacing.sm,
    left: tokens.spacing.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoTile: {
    width: 68,
    height: 68,
    borderRadius: tokens.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkPill: {
    position: 'absolute',
    bottom: tokens.spacing.sm,
    right: tokens.spacing.md,
    borderRadius: tokens.radius.pill,
    borderWidth: 1,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.spacing.xs,
  },
  sparkText: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.bold,
  },
  wordmark: {
    fontSize: tokens.typography.sizes.display,
    fontWeight: tokens.typography.weights.bold,
    textAlign: 'center',
  },
  tagline: {
    fontSize: tokens.typography.sizes.body,
    textAlign: 'center',
    lineHeight: 22,
  },
  actions: {
    gap: tokens.spacing.sm,
  },
  offlineHint: {
    fontSize: tokens.typography.sizes.caption,
    textAlign: 'center',
  },
  debugCard: {
    gap: tokens.spacing.sm,
  },
  debugTitle: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.semibold,
  },
  debugRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.spacing.sm,
    alignItems: 'center',
  },
});
