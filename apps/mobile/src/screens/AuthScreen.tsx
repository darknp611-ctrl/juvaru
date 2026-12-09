import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Input, tokens, useTheme } from '@juvaru/ui';
import { ScreenHeader } from '../components/ScreenHeader';
import {
  getSupabaseConfig,
  signInWithEmail,
  signOut,
  signUpWithEmail,
} from '../data/supabaseClient';

export interface AuthScreenProps {
  authEmail: string | null;
  onAuthChanged: () => Promise<void>;
  onBack: () => void;
}

export function AuthScreen({ authEmail, onAuthChanged, onBack }: AuthScreenProps) {
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const supabaseConfigured = getSupabaseConfig() !== null;

  const handleSignIn = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      await signInWithEmail(email.trim(), password);
      await onAuthChanged();
      setStatusMessage('Signed in successfully.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      await signUpWithEmail(email.trim(), password);
      await onAuthChanged();
      setStatusMessage('Account created. Check email if confirmation is enabled.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Sign-up failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      await signOut();
      await onAuthChanged();
      setStatusMessage('Signed out. Local-first data stays encrypted on device.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Sign-out failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root} testID="auth-screen">
      <ScreenHeader title="Account & Sync Auth" subtitle="Local-first with optional cloud sync" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.container}>
        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {authEmail ? `Signed in as ${authEmail}` : 'Offline Local Mode'}
          </Text>
          <Text style={[styles.body, { color: colors.textMuted }]}>
            {supabaseConfigured
              ? 'Supabase sync endpoint is configured.'
              : 'No Supabase keys configured in this build. All data stays encrypted on device.'}
          </Text>
        </Card>

        {authEmail ? (
          <Button
            label="Sign Out"
            variant="secondary"
            disabled={busy}
            testID="auth-signout-btn"
            onPress={() => void handleSignOut()}
          />
        ) : (
          <Card>
            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              testID="auth-email-input"
            />
            <Input
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              secureTextEntry
              autoCapitalize="none"
              testID="auth-password-input"
            />
            <View style={styles.actions}>
              <Button
                label="Sign In"
                disabled={busy || !email.trim() || password.length < 6}
                disabledReason="Enter your email and a password of at least 6 characters"
                testID="auth-signin-btn"
                onPress={() => void handleSignIn()}
              />
              <Button
                label="Create Account"
                variant="secondary"
                disabled={busy || !email.trim() || password.length < 6}
                disabledReason="Enter an email and password (min 6 characters)"
                testID="auth-signup-btn"
                onPress={() => void handleSignUp()}
              />
            </View>
          </Card>
        )}

        {statusMessage ? (
          <Card testID="auth-status-card">
            <Text style={[styles.body, { color: colors.text }]}>{statusMessage}</Text>
          </Card>
        ) : null}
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
  },
  actions: {
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.sm,
  },
});
