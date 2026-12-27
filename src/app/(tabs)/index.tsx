import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../features/auth/AuthContext';
import { useChat } from '../../features/chat/ChatContext';
import { ThreadCard } from '../../features/threads/components/ThreadCard';
import { useThreads } from '../../features/threads/ThreadsContext';
import { repositories } from '../../shared/api/repositories';
import { colors, radius } from '../../shared/theme';
import { Avatar, Chip, EmptyState, LoadingState, ScreenHeader, VendorBadge } from '../../shared/ui';
import type { VendorSummary } from '../../types';
import { GARMENT_TYPES } from '../../types';

const FILTERS = ['Semua', ...GARMENT_TYPES] as const;

export default function HomeScreen() {
  const { threads, loading, refreshing, error, refresh, toggleThreadLike } = useThreads();
  const { currentUser } = useAuth();
  const { openVendorChat } = useChat();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('Semua');
  const [vendors, setVendors] = useState<VendorSummary[]>([]);

  useEffect(() => {
    repositories.vendors.listVendors().then(setVendors).catch(() => { });
  }, []);

  const data = useMemo(
    () =>
      threads
        .filter((t) => filter === 'Semua' || t.garmentType === filter)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [threads, filter],
  );

  const handleChatVendor = async (threadId: string, vendorId: string) => {
    const thread = threads.find((t) => t.id === threadId);
    const conv = await openVendorChat({ vendorId, thread });
    if (conv) router.push(`/chat/${conv.id}`);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="ThreadKonveksi"
        subtitle="Forum & pemesanan produksi baju"
        right={
          <Pressable
            onPress={() => router.push('/(tabs)/messages')}
            hitSlop={8}
            accessibilityLabel="Buka pesan"
          >
            <Ionicons name="chatbubble-ellipses-outline" size={24} color={colors.text} />
          </Pressable>
        }
      />

      <View style={styles.filters}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((f) => (
            <Chip key={f} label={f} selected={filter === f} onPress={() => setFilter(f)} />
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <LoadingState label="Memuat utas konveksi…" />
      ) : error && threads.length === 0 ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Gagal memuat feed"
          text={error}
          actionLabel="Muat Ulang"
          onAction={refresh}
        />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(t) => t.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListHeaderComponent={
            <View>
              <Pressable
                onPress={() => router.push('/(tabs)/create')}
                style={styles.prompt}
                accessibilityRole="button"
              >
                <Avatar user={currentUser} size={36} />
                <Text style={styles.promptText}>Butuh bikin baju? Mulai utas baru…</Text>
                <View style={styles.promptBtn}>
                  <Text style={styles.promptBtnText}>Buat</Text>
                </View>
              </Pressable>

              {vendors.length > 0 ? (
                <View style={styles.vendorStrip}>
                  <Text style={styles.vendorStripLabel}>Vendor Terverifikasi</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.vendorScroll}
                  >
                    {vendors.map((v) => (
                      <Pressable
                        key={v.user.id}
                        onPress={() => router.push(`/vendor/${v.user.id}`)}
                        style={styles.vendorPill}
                        accessibilityRole="button"
                      >
                        <Avatar user={v.user} size={28} />
                        <View style={{ maxWidth: 150 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Text style={styles.vendorName} numberOfLines={1}>
                              {v.user.name}
                            </Text>
                            {v.user.verified ? <VendorBadge /> : null}
                          </View>
                          <Text style={styles.vendorCity} numberOfLines={1}>
                            {v.user.city} · ★ {v.profile.rating.toFixed(1)}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon="shirt-outline"
              title="Belum ada utas"
              text="Belum ada permintaan untuk kategori ini. Jadilah yang pertama membuat utas."
            />
          }
          renderItem={({ item }) => (
            <ThreadCard
              thread={item}
              meId={currentUser?.id ?? ''}
              onOpen={() => router.push(`/thread/${item.id}`)}
                          onQuickReply={() =>
                            router.push({ pathname: '/thread/[id]', params: { id: item.id, focusComposer: '1' } })
                          }
                          onLike={() => toggleThreadLike(item.id)}
                          onShare={() =>
                            router.push({ pathname: '/chat/share-thread', params: { threadId: item.id } })
                          }
                          onChatVendor={(vendorId) => handleChatVendor(item.id, vendorId)}
                        />
                        )}
          contentContainerStyle={{ paddingBottom: 24 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  filters: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  filterRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  promptText: { flex: 1, color: colors.textMuted, fontSize: 15 },
  promptBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  promptBtnText: { color: colors.onPrimary, fontWeight: '700', fontSize: 13 },
  vendorStrip: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: 8,
  },
  vendorStripLabel: {
    paddingHorizontal: 16,
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  vendorScroll: { paddingHorizontal: 16, gap: 10 },
  vendorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  vendorName: { fontSize: 13, fontWeight: '700', color: colors.text, flexShrink: 1 },
  vendorCity: { fontSize: 11, color: colors.textMuted },
});
