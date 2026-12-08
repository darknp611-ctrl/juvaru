import { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { CaptureRecord, UserDecision } from '@juvaru/core';
import { juvaruCapture } from './src/native/juvaruCapture';

function formatMoney(amountMinor: number, currency: string): string {
  const major = (amountMinor / 100).toFixed(2);
  return `${currency} ${major}`;
}

export default function App() {
  const [hasAccess, setHasAccess] = useState(false);
  const [isDebug, setIsDebug] = useState(false);
  const [testPkgAllowed, setTestPkgAllowed] = useState(false);
  const [items, setItems] = useState<CaptureRecord[]>([]);

  const refresh = useCallback(() => {
    setHasAccess(juvaruCapture.isNotificationAccessEnabled());
    setIsDebug(juvaruCapture.isDebugBuild());
    setTestPkgAllowed(juvaruCapture.isTestPackageAllowed());
    setItems(juvaruCapture.getPendingInbox());
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleToggleTestPkg = () => {
    const next = !testPkgAllowed;
    juvaruCapture.setTestPackageAllowed(next);
    refresh();
  };

  const handleDecision = (captureId: string, decision: UserDecision) => {
    juvaruCapture.applyDecision(captureId, decision);
    refresh();
  };

  return (
    <SafeAreaView style={styles.container} testID="juvaru-home-screen">
      <View style={styles.header}>
        <Text style={styles.title} testID="juvaru-app-title">
          Juvaru
        </Text>
        <Text style={styles.subtitle} testID="notification-access-status">
          Notification Access: {hasAccess ? 'ENABLED' : 'DISABLED'}
        </Text>
      </View>

      <View style={styles.controls}>
        {!hasAccess && (
          <Pressable
            style={styles.buttonSecondary}
            testID="open-access-settings-btn"
            onPress={() => juvaruCapture.openNotificationAccessSettings()}
          >
            <Text style={styles.buttonSecondaryText}>Enable Notification Access</Text>
          </Pressable>
        )}

        {isDebug && (
          <Pressable
            style={styles.buttonSecondary}
            testID="toggle-debug-allowlist-btn"
            onPress={handleToggleTestPkg}
          >
            <Text style={styles.buttonSecondaryText}>
              Debug Shell Allowlist: {testPkgAllowed ? 'ON' : 'OFF'}
            </Text>
          </Pressable>
        )}

        <Pressable
          style={styles.buttonPrimary}
          testID="refresh-inbox-btn"
          onPress={refresh}
        >
          <Text style={styles.buttonPrimaryText}>Refresh Pending Inbox</Text>
        </Pressable>
      </View>

      <ScrollView style={styles.list} testID="pending-inbox-list">
        {items.length === 0 ? (
          <Text style={styles.emptyText} testID="empty-inbox-text">
            No captured payments yet.
          </Text>
        ) : (
          items.map((item, idx) => (
            <View key={item.id} style={styles.card} testID={`capture-card-${idx}`}>
              <View style={styles.cardTop}>
                <Text style={styles.merchant} testID={`capture-merchant-${idx}`}>
                  {item.merchant}
                </Text>
                <Text style={styles.amount} testID={`capture-amount-${idx}`}>
                  {formatMoney(item.amountMinor, item.currency)}
                </Text>
              </View>
              <Text style={styles.meta} testID={`capture-decision-${idx}`}>
                Status: {item.status} | Decision: {item.decision}
              </Text>
              <View style={styles.actionsRow}>
                <Pressable
                  style={styles.actionBtn}
                  testID={`action-personal-${idx}`}
                  onPress={() => handleDecision(item.id, 'PERSONAL')}
                >
                  <Text style={styles.actionText}>Personal</Text>
                </Pressable>
                <Pressable
                  style={styles.actionBtn}
                  testID={`action-share-${idx}`}
                  onPress={() => handleDecision(item.id, 'SHARED')}
                >
                  <Text style={styles.actionText}>Share</Text>
                </Pressable>
                <Pressable
                  style={styles.actionBtn}
                  testID={`action-ignore-${idx}`}
                  onPress={() => handleDecision(item.id, 'IGNORED')}
                >
                  <Text style={styles.actionText}>Ignore</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 14,
    color: '#475569',
    marginTop: 4,
  },
  controls: {
    gap: 8,
    marginBottom: 16,
  },
  buttonPrimary: {
    backgroundColor: '#0f766e',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonPrimaryText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  buttonSecondary: {
    backgroundColor: '#e2e8f0',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonSecondaryText: {
    color: '#0f172a',
    fontWeight: '600',
  },
  list: {
    flex: 1,
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748b',
    marginTop: 32,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  merchant: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f766e',
  },
  meta: {
    fontSize: 13,
    color: '#475569',
    marginBottom: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
});
