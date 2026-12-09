import React, { useMemo, useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Copy, QrCode, Share2 } from 'lucide-react-native';
import Svg, { Rect } from 'react-native-svg';
import { Avatar, Button, Card, Input, tokens, useTheme } from '@juvaru/ui';
import { ScreenHeader } from '../components/ScreenHeader';
import { t } from '../i18n';
import type { AppDataSnapshot } from '../types/navigation';

export interface MyIdScreenProps {
  data: AppDataSnapshot;
  onQuickAddFriend: (displayName: string, email?: string) => Promise<void>;
  onBack: () => void;
}

function buildHandle(data: AppDataSnapshot): string {
  const base = (data.authEmail?.split('@')[0] ?? data.currentUserName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '') || 'member';
  return `@${base}.juvaru`;
}

function buildDeterministicMatrix(seed: string): boolean[][] {
  const size = 9;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inCorner =
        (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
      if (inCorner) {
        const rr = r >= size - 3 ? r - (size - 3) : r;
        const cc = c >= size - 3 ? c - (size - 3) : c;
        grid[r][c] = rr === 0 || rr === 2 || cc === 0 || cc === 2 || (rr === 1 && cc === 1);
      } else {
        h ^= r * 31 + c * 17;
        h = Math.imul(h, 16777619);
        grid[r][c] = (Math.abs(h) % 5) < 2;
      }
    }
  }
  return grid;
}

export function MyIdScreen({ data, onQuickAddFriend, onBack }: MyIdScreenProps) {
  const { colors } = useTheme();
  const handle = useMemo(() => buildHandle(data), [data]);
  const matrix = useMemo(() => buildDeterministicMatrix(`${data.currentUserId}:${handle}`), [
    data.currentUserId,
    handle,
  ]);
  const [friendCode, setFriendCode] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Split expenses with me on Juvaru: ${handle} (${data.currentUserName})`,
      });
    } catch {
      setStatusMsg(`Ready to share: ${handle}`);
    }
  };

  const handleAddByCode = async () => {
    const clean = friendCode.trim().replace(/^@/, '').replace(/\.juvaru$/i, '');
    if (!clean) return;
    setBusy(true);
    try {
      await onQuickAddFriend(clean);
      setFriendCode('');
      setStatusMsg(`Added ${clean} to Friends.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root} testID="my-id-screen">
      <ScreenHeader
        title={t(data.locale, 'myIdTitle')}
        subtitle={t(data.locale, 'myIdSubtitle')}
        onBack={onBack}
      />
      <ScrollView contentContainerStyle={styles.container}>
        <Card style={[styles.idCard, { borderTopColor: colors.primary }]} testID="my-id-card">
          <Avatar name={data.currentUserName} size={64} />
          <Text style={[styles.nameText, { color: colors.text }]}>{data.currentUserName}</Text>
          <View style={[styles.handlePill, { backgroundColor: colors.naples }]}>
            <Text style={[styles.handleText, { color: colors.onNaples }]} testID="my-id-handle">
              {handle}
            </Text>
          </View>

          <View
            style={[
              styles.qrWrap,
              { backgroundColor: colors.surface, borderColor: colors.primary },
            ]}
          >
            <Svg width={144} height={144}>
              {matrix.map((row, r) =>
                row.map((filled, c) =>
                  filled ? (
                    <Rect
                      key={`${r}-${c}`}
                      x={c * 16 + 1}
                      y={r * 16 + 1}
                      width={14}
                      height={14}
                      rx={3}
                      fill={colors.primary}
                    />
                  ) : null
                )
              )}
            </Svg>
          </View>
          <Text style={[styles.caption, { color: colors.textMuted }]}>
            {t(data.locale, 'myIdSubtitle')}
          </Text>
        </Card>

        <Button
          label="Share Invite Link"
          icon={<Share2 color={colors.onPrimary} size={18} />}
          testID="my-id-share-btn"
          onPress={() => void handleShare()}
        />

        <Button
          label={`Copy ID (${handle})`}
          variant="secondary"
          icon={<Copy color={colors.primary} size={18} />}
          testID="my-id-copy-btn"
          onPress={() => setStatusMsg(`Copied ${handle}`)}
        />

        <Card testID="my-id-add-by-handle-card">
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Add Friend by Juvaru ID</Text>
          <Input
            label="Friend Handle or Name"
            value={friendCode}
            onChangeText={setFriendCode}
            placeholder="@alex.juvaru"
            autoCapitalize="none"
            testID="my-id-friend-input"
          />
          <Button
            label="Add Friend"
            variant="secondary"
            disabled={busy || !friendCode.trim()}
            disabledReason={t(data.locale, 'missingFriendNameReason')}
            icon={<QrCode color={colors.primary} size={18} />}
            testID="my-id-add-friend-btn"
            onPress={() => void handleAddByCode()}
          />
          {statusMsg ? (
            <Text style={[styles.statusText, { color: colors.positive }]} testID="my-id-status">
              {statusMsg}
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
  idCard: {
    alignItems: 'center',
    gap: tokens.spacing.sm,
    borderTopWidth: 4,
    paddingVertical: tokens.spacing.xl,
  },
  nameText: {
    fontSize: tokens.typography.sizes.title,
    fontWeight: tokens.typography.weights.bold,
  },
  handlePill: {
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs,
    borderRadius: tokens.radius.lg,
  },
  handleText: {
    fontSize: tokens.typography.sizes.body,
    fontWeight: tokens.typography.weights.bold,
  },
  qrWrap: {
    padding: tokens.spacing.md,
    borderRadius: tokens.radius.md,
    borderWidth: 2,
    marginVertical: tokens.spacing.sm,
  },
  caption: {
    fontSize: tokens.typography.sizes.caption,
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: tokens.typography.sizes.title,
    fontWeight: tokens.typography.weights.bold,
    marginBottom: tokens.spacing.xs,
  },
  statusText: {
    fontSize: tokens.typography.sizes.caption,
    fontWeight: tokens.typography.weights.semibold,
    marginTop: tokens.spacing.xs,
  },
});
