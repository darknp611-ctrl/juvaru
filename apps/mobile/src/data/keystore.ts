import * as SecureStore from 'expo-secure-store';
import { juvaruCapture } from '../native/juvaruCapture';

const DB_KEY_ALIAS = 'juvaru_sqlcipher_key_v1';

function fallbackRandomHex(): string {
  const bytes = new Uint8Array(32);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  throw new Error('Secure random generator unavailable on this runtime');
}

export async function getOrCreateDatabaseKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(DB_KEY_ALIAS);
  if (existing && /^[0-9a-f]{64}$/i.test(existing)) {
    return existing;
  }

  const generated = juvaruCapture.generateRandomHexKey() ?? fallbackRandomHex();
  await SecureStore.setItemAsync(DB_KEY_ALIAS, generated, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return generated;
}
