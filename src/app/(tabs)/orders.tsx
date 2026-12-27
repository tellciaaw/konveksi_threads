import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../features/auth/AuthContext';
import { useChat } from '../../features/chat/ChatContext';
import { useThreads } from '../../features/threads/ThreadsContext';
import { colors, radius } from '../../shared/theme';
import { Avatar, EmptyState, ScreenHeader, StatusBadge } from '../../shared/ui';
import { formatRupiah, timeAgo } from '../../shared/utils/format';
import { PRODUCTION_STAGES } from '../../types';

export default function OrdersScreen() {
  const { threads } = useThreads();
  const { currentUser } = useAuth();
  const meId = currentUser?.id ?? '';
  const { openVendorChat } = useChat();

  const orders = useMemo(
    () =>
      threads
        .filter(
          (t) =>
            Boolean(meId) &&
            t.production &&
            (t.author.id === meId || t.production.vendor.id === meId),
        )
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'In Progress' ? -1 : 1;
          const la = a.production!.updates[a.production!.updates.length - 1].createdAt;
          const lb = b.production!.updates[b.production!.updates.length - 1].createdAt;
          return lb.localeCompare(la);
        }),
    [threads, meId],
  );

  const openChatForOrder = async (threadId: string) => {
    const thread = orders.find((t) => t.id === threadId);
    if (!thread?.production || !meId) return;
    if (meId !== thread.author.id) {
      // Bila login sebagai vendor, cari percakapan yang terkait thread ini
      const conv = await openVendorChat({ vendorId: thread.production.vendor.id, thread });
      if (conv) router.push(`/chat/${conv.id}`);
      return;
    }
    const conv = await openVendorChat({ vendorId: thread.production.vendor.id, thread });
    if (conv) router.push(`/chat/${conv.id}`);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Pesanan"
        subtitle={
          currentUser?.role === 'vendor' ? 'Pesanan yang Anda kerjakan' : 'Pesanan yang sudah deal'
        }
      />
      <FlatList
        data={orders}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="receipt-outline"
            title="Belum ada pesanan"
            text="Pesanan muncul di sini setelah Anda menekan Deal pada penawaran vendor."
          />
        }
        renderItem={({ item }) => {
          const p = item.production!;
          const progress = p.stageIndex / (PRODUCTION_STAGES.length - 1);
          const lastUpdate = p.updates[p.updates.length - 1];
          const counterpart = meId === item.author.id ? p.vendor : item.author;
          return (
            <Pressable
              onPress={() => router.push(`/order/${item.id}`)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
            >
              <View style={styles.top}>
                <Avatar user={counterpart} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.title} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.sub}>
                    {item.rfqCode} · {meId === item.author.id ? 'Vendor' : 'Klien'}:{' '}
                    {counterpart.name}
                  </Text>
                </View>
                <StatusBadge status={item.status} />
              </View>

              <View style={styles.bar}>
                <View style={[styles.barFill, { width: `${Math.round(progress * 100)}%` }]} />
              </View>
              <View style={styles.row}>
                <Text style={styles.stage}>{PRODUCTION_STAGES[p.stageIndex]}</Text>
                <Text style={styles.meta}>
                  {item.qty} pcs · {formatRupiah(p.agreedPricePerPiece * item.qty)}
                </Text>
              </View>
              <View style={styles.footer}>
                <Text style={[styles.meta, { flex: 1 }]} numberOfLines={1}>
                  Update {timeAgo(lastUpdate.createdAt)} lalu: {lastUpdate.note}
                </Text>
                {meId === item.author.id ? (
                  <Pressable
                    onPress={() => openChatForOrder(item.id)}
                    style={styles.chatPill}
                    hitSlop={6}
                  >
                    <Ionicons name="chatbubbles-outline" size={13} color={colors.accent} />
                    <Text style={styles.chatPillText}>Chat Vendor</Text>
                  </Pressable>
                ) : null}
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  list: { padding: 16, gap: 12 },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 14,
    gap: 10,
    backgroundColor: colors.bg,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.surface, overflow: 'hidden' },
  barFill: { height: 6, backgroundColor: colors.accent, borderRadius: 3 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  stage: { fontSize: 13, fontWeight: '700', color: colors.accent },
  meta: { fontSize: 12, color: colors.textMuted },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  chatPillText: { fontSize: 11, fontWeight: '700', color: colors.accent },
});
