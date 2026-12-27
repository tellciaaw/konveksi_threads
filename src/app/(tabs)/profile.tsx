import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../features/auth/AuthContext';
import { useChat } from '../../features/chat/ChatContext';
import { useThreads } from '../../features/threads/ThreadsContext';
import { VendorCard } from '../../features/vendors/components/VendorCard';
import { repositories } from '../../shared/api/repositories';
import { colors, radius } from '../../shared/theme';
import { Avatar, ScreenHeader, VendorBadge } from '../../shared/ui';
import type { VendorSummary } from '../../types';

export default function ProfileScreen() {
  const { currentUser, users, switchUser, getUserById } = useAuth();
  const meId = currentUser?.id ?? '';
  const { threads } = useThreads();
  const { blockedUsers, unblockUser, openVendorChat } = useChat();
  const [vendors, setVendors] = useState<VendorSummary[]>([]);

  useEffect(() => {
    repositories.vendors.listVendors().then(setVendors).catch(() => {});
  }, []);

  const myThreads = meId ? threads.filter((t) => t.author.id === meId).length : 0;
  const myReplies = meId
    ? threads.reduce(
        (sum, t) => sum + t.replies.filter((r) => r.author.id === meId).length,
        0,
      )
    : 0;
  const myOrders = meId
    ? threads.filter(
        (t) => t.production && (t.author.id === meId || t.production.vendor.id === meId),
      ).length
    : 0;

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Profil"
        right={
          <Pressable
            onPress={() => router.push('/register')}
            style={styles.registerBtn}
            accessibilityRole="button"
          >
            <Ionicons name="person-add-outline" size={14} color={colors.onPrimary} />
            <Text style={styles.registerBtnText}>Daftar</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.me}>
          <Avatar user={currentUser} size={64} />
          <View style={styles.meText}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{currentUser?.name ?? 'Pengguna'}</Text>
              {currentUser?.role === 'vendor' && currentUser.verified ? <VendorBadge /> : null}
            </View>
            <Text style={styles.handle}>
              @{currentUser?.handle ?? 'user'} · {currentUser?.city ?? 'Indonesia'}
            </Text>
            {currentUser?.bio ? <Text style={styles.bio}>{currentUser.bio}</Text> : null}
          </View>
        </View>

        <View style={styles.stats}>
          <Stat label="Utas" value={myThreads} />
          <Stat label="Balasan" value={myReplies} />
          <Stat label="Pesanan" value={myOrders} />
        </View>

        {blockedUsers.length > 0 ? (
          <View style={styles.blockSection}>
            <Text style={styles.section}>Akun yang diblokir ({blockedUsers.length})</Text>
            {blockedUsers.map((b) => {
              const target = getUserById(b.blockedUserId);
              return (
                <View key={b.blockedUserId} style={styles.blockedRow}>
                  <Text style={styles.blockedName}>{target?.name ?? b.blockedUserId}</Text>
                  <Pressable onPress={() => unblockUser(b.blockedUserId)} style={styles.unblockBtn}>
                    <Text style={styles.unblockText}>Buka Blokir</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : null}

        <Text style={styles.section}>Akun demo</Text>
        <Text style={styles.sectionSub}>
          Ganti akun untuk menguji isolasi percakapan privat & vendor antar-akun serta peran Klien dan Vendor.
        </Text>

        {users.map((u) => {
          const active = u.id === meId;
          return (
            <Pressable
              key={u.id}
              onPress={() => switchUser(u.id)}
              style={[styles.account, active && styles.accountActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Avatar user={u} size={38} />
              <View style={{ flex: 1 }}>
                <Text style={styles.accName}>{u.name}</Text>
                <Text style={styles.accRole}>
                  {u.role === 'vendor' ? 'Vendor konveksi terverifikasi' : 'Klien / anggota komunitas'}
                </Text>
              </View>
              {active ? <Ionicons name="checkmark-circle" size={22} color={colors.accent} /> : null}
            </Pressable>
          );
        })}

        <Text style={styles.section}>Direktori Vendor</Text>
        {vendors.map((v) => (
          <VendorCard
            key={v.user.id}
            vendor={v}
            onOpenDetail={() => router.push(`/vendor/${v.user.id}`)}
            onChat={
              v.user.id !== meId
                ? async () => {
                    const conv = await openVendorChat({ vendorId: v.user.id });
                    if (conv) router.push(`/chat/${conv.id}`);
                  }
                : undefined
            }
          />
        ))}
      </ScrollView>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  me: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  meText: { flex: 1, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
  handle: { fontSize: 13, color: colors.textMuted },
  bio: { fontSize: 14, color: colors.text, marginTop: 2 },
  stats: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: 14,
    marginTop: 4,
  },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  blockSection: { gap: 8 },
  blockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.dangerSoft,
  },
  blockedName: { fontSize: 14, fontWeight: '700', color: colors.text },
  unblockBtn: {
    backgroundColor: colors.bg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  unblockText: { fontSize: 12, fontWeight: '700', color: colors.danger },
  section: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 12 },
  sectionSub: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  accountActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  accName: { fontSize: 14, fontWeight: '700', color: colors.text },
  accRole: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  registerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  registerBtnText: { fontSize: 12, fontWeight: '700', color: colors.onPrimary },
});
