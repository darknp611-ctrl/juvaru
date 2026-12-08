import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { createMoney } from '@juvaru/core';

export default function App() {
  const sample = createMoney(0, 'USD');

  return (
    <View style={styles.container} testID="juvaru-home-screen">
      <Text style={styles.title} testID="juvaru-app-title">
        Juvaru
      </Text>
      <Text style={styles.subtitle} testID="juvaru-status-text">
        Phase 0 Scaffold ({sample.currency})
      </Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#475569',
  },
});
