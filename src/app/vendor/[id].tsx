import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../features/auth/AuthContext';
import { useChat } from '../../features/chat/ChatContext';
import { useThreads } from '../../features/threads/ThreadsContext';
import { repositories } from '../../shared/api/repositories';
import { colors, radius } from '../../shared/theme';
import {
  Avatar,
  EmptyState,
  LoadingState,
  RemoteImage,
  ScreenHeader,
  StatusBadge,
  VendorBadge,
} from '../../shared/ui';
import type { VendorSummary } from '../../types';

export default function VendorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vendorId = Array.isArray(id) ? id[0] : id ?? '';
  const { currentUser } = useAuth();
  const { threads } = useThreads();
  const { openVendorChat } = useChat();

  const [vendor, setVendor] = useState<VendorSummary | null>(null);
  const [loadedVendorId, setLoadedVendorId] = useState<string | null>(null);
  const loading = loadedVendorId !== vendorId;

  useEffect(() => {
    let active = true;
    repositories.vendors
      .getVendorById(vendorId)
      .then((v) => {
        if (!active) return;
        setVendor(v);
        setLoadedVendorId(vendorId);
      })
      .catch(() => {
        if (active) setLoadedVendorId(vendorId);
      });
    return () => {
      active = false;
    };
  }, [vendorId]);

  const relatedThreads = useMemo(
    () =>
      threads.filter(
        (t) =>
          t.production?.vendor.id === vendorId ||
          t.replies.some((r) => r.kind === 'offer' && r.author.id === vendorId),
      ),
    [threads, vendorId],
  );

  if (loading) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Detail Vendor" onBack={() => router.back()} />
        <LoadingState label="Memuat profil vendor…" />
      </View>
    );
  }

  if (!vendor) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Detail Vendor" onBack={() => router.back()} />
        <EmptyState
          icon="storefront-outline"
          title="Vendor tidak ditemukan"
          text="Profil vendor tidak tersedia atau sudah tidak aktif."
        />
      </View>
    );
  }

  const { user, profile } = vendor;
  const isSelf = currentUser?.id === user.id;

  const startDirectChat = async (threadId?: string) => {
    const thread = threadId ? threads.find((t) => t.id === threadId) : undefined;
    const conv = await openVendorChat({
      vendorId: user.id,
      thread,
      initialMessage: thread
        ? undefined
        : `Halo ${user.name}, saya ingin konsultasi estimasi produksi konveksi.`,
    });
    if (conv) router.push(`/chat/${conv.id}`);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Detail Vendor" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Avatar user={user} size={64} />
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{user.name}</Text>
              {user.verified ? <VendorBadge /> : null}
            </View>
            <Text style={styles.handle}>
              @{user.handle} · {user.city}
            </Text>
            {user.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}
          </View>
        </View>

        <View style={styles.stats}>
          <Stat label="Rating" value={`★ ${profile.rating.toFixed(1)}`} />
          <Stat label="Selesai" value={`${profile.completedOrdersCount}`} />
          <Stat label="Min. Order" value={`${profile.minOrderQty} pcs`} />
          <Stat label="Respon" value={profile.responseTimeLabel} />
        </View>

        {!isSelf ? (
          <Pressable
            onPress={() => startDirectChat()}
            style={({ pressed }) => [styles.cta, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            <Ionicons name="chatbubbles" size={18} color={colors.onPrimary} />
            <Text style={styles.ctaText}>Chat Langsung dengan Vendor</Text>
          </Pressable>
        ) : null}

        <Text style={styles.section}>Spesialisasi & Kapabilitas</Text>
        <View style={styles.chips}>
          {profile.specialties.map((s) => (
            <View key={s} style={styles.chipAccent}>
              <Text style={styles.chipAccentText}>{s}</Text>
            </View>
          ))}
          {profile.capabilities.map((c) => (
            <View key={c} style={styles.chip}>
              <Text style={styles.chipText}>{c}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.section}>Estimasi Pengerjaan</Text>
        <Text style={styles.leadTime}>
          {profile.leadTimeRangeDays[0]}–{profile.leadTimeRangeDays[1]} hari kerja tergantung jumlah dan tingkat kerumitan sablon/bordir.
        </Text>

        {profile.portfolioImages.length > 0 ? (
          <>
            <Text style={styles.section}>Portofolio Produksi</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 10 }}
            >
              {profile.portfolioImages.map((uri) => (
                <RemoteImage key={uri} uri={uri} style={styles.portfolioImg} />
              ))}
            </ScrollView>
          </>
        ) : null}

        <Text style={styles.section}>Utas & Penawaran Terkait ({relatedThreads.length})</Text>
        {relatedThreads.length === 0 ? (
          <Text style={styles.muted}>Belum ada riwayat penawaran di utas aktif.</Text>
        ) : (
          relatedThreads.map((t) => (
            <View key={t.id} style={styles.threadCard}>
              <Pressable onPress={() => router.push(`/thread/${t.id}`)} style={{ gap: 6 }}>
                <View style={styles.threadTop}>
                  <Text style={styles.rfq}>{t.rfqCode}</Text>
                  <StatusBadge status={t.status} />
                </View>
                <Text style={styles.threadTitle}>{t.title}</Text>
                <Text style={styles.muted}>
                  {t.garmentType} · {t.qty} pcs
                </Text>
              </Pressable>
              {!isSelf ? (
                <Pressable
                  onPress={() => startDirectChat(t.id)}
                  style={styles.threadChatBtn}
                  accessibilityRole="button"
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={14} color={colors.accent} />
                  <Text style={styles.threadChatText}>Tanya via Chat dengan Konteks {t.rfqCode}</Text>
                </Pressable>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statVal}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  hero: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  name: { fontSize: 19, fontWeight: '800', color: colors.text },
  handle: { fontSize: 13, color: colors.textMuted },
  bio: { fontSize: 13, color: colors.text, lineHeight: 19 },
  stats: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: 12,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statVal: { fontSize: 14, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 11, color: colors.textMuted },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: radius.pill,
  },
  ctaText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
  section: { fontSize: 15, fontWeight: '800', color: colors.text, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chipAccent: {
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  chipAccentText: { fontSize: 12, fontWeight: '700', color: colors.accent },
  chip: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.text },
  leadTime: { fontSize: 13, color: colors.text, lineHeight: 19 },
  portfolioImg: { width: 220, height: 145, borderRadius: radius.md },
  threadCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    gap: 8,
  },
  threadTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rfq: { fontSize: 11, fontWeight: '800', color: colors.accent },
  threadTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  muted: { fontSize: 12, color: colors.textMuted },
  threadChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  threadChatText: { fontSize: 12, fontWeight: '700', color: colors.accent },
});
