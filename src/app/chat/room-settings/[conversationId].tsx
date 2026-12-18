import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../../features/auth/AuthContext';
import { useChat } from '../../../features/chat/ChatContext';
import { colors, radius } from '../../../shared/theme';
import { Avatar, Chip, EmptyState, ScreenHeader } from '../../../shared/ui';
import type { NotificationLevel, ReportReason, User } from '../../../types';

const NOTIF_OPTIONS: { value: NotificationLevel; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'mentions', label: 'Mention Saja' },
  { value: 'muted', label: 'Bisukan' },
];

const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'spam', label: 'Spam' },
  { value: 'scam', label: 'Penipuan' },
  { value: 'harassment', label: 'Pelecehan' },
  { value: 'inappropriate', label: 'Konten tidak pantas' },
  { value: 'other', label: 'Lainnya' },
];

export default function RoomSettingsModal() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const convId = Array.isArray(conversationId) ? conversationId[0] : conversationId ?? '';

  const { currentUser, users } = useAuth();
  const {
    getConversationById,
    updateNotificationSettings,
    addGroupMembers,
    removeGroupMember,
    isUserBlocked,
    blockUser,
    unblockUser,
    reportConversation,
  } = useChat();

  const conversation = getConversationById(convId);
  const [showAddMember, setShowAddMember] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('spam');
  const [reportDetails, setReportDetails] = useState('');
  const [busy, setBusy] = useState(false);

  const nonMembers = useMemo(() => {
    if (!conversation) return [];
    return users.filter(
      (u) => !conversation.participantIds.includes(u.id) && !isUserBlocked(u.id),
    );
  }, [conversation, users, isUserBlocked]);

  if (!conversation) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Pengaturan Ruang" onBack={() => router.back()} />
        <EmptyState
          icon="lock-closed-outline"
          title="Ruang tidak ditemukan"
          text="Anda tidak memiliki akses ke percakapan ini."
        />
      </View>
    );
  }

  const isGroup = conversation.scope === 'private_group';
  const isAdmin = conversation.adminIds.includes(currentUser.id);
  const mySettings = conversation.participantSettings[currentUser.id] ?? {
    userId: currentUser.id,
    muted: false,
    notificationLevel: 'all' as NotificationLevel,
  };

  const members = conversation.participantIds
    .map((id) => users.find((u) => u.id === id))
    .filter((u): u is User => Boolean(u));

  const otherDirectUser = !isGroup
    ? members.find((u) => u.id !== currentUser.id)
    : undefined;

  const handleToggleBlock = (target: User) => {
    const blocked = isUserBlocked(target.id);
    if (blocked) {
      unblockUser(target.id);
      return;
    }
    Alert.alert(
      `Blokir ${target.name}?`,
      'Akun yang diblokir tidak bisa mengirim pesan ke Anda di percakapan privat maupun vendor.',
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Blokir', style: 'destructive', onPress: () => blockUser(target.id) },
      ],
    );
  };

  const handleRemoveMember = (target: User) => {
    const isSelf = target.id === currentUser.id;
    Alert.alert(
      isSelf ? 'Keluar dari grup?' : `Keluarkan ${target.name}?`,
      isSelf
        ? 'Anda tidak akan lagi menerima pesan dari grup ini.'
        : `${target.name} akan dihapus dari daftar anggota grup.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: isSelf ? 'Keluar' : 'Keluarkan',
          style: 'destructive',
          onPress: async () => {
            const ok = await removeGroupMember(conversation.id, target.id);
            if (ok && isSelf) {
              router.replace('/(tabs)/messages');
            }
          },
        },
      ],
    );
  };

  const submitReport = async () => {
    setBusy(true);
    const ok = await reportConversation({
      conversationId: conversation.id,
      targetUserId: otherDirectUser?.id,
      reason: reportReason,
      details: reportDetails,
    });
    setBusy(false);
    if (ok) {
      setReportOpen(false);
      setReportDetails('');
      Alert.alert('Laporan diterima', 'Terima kasih, laporan keamanan Anda telah dicatat.');
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Pengaturan & Privasi" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Bisukan notifikasi ruang</Text>
              <Text style={styles.cardSub}>Nonaktifkan penanda pesan belum dibaca untuk ruang ini</Text>
            </View>
            <Switch
              value={mySettings.muted}
              onValueChange={(muted) => {
                void updateNotificationSettings(conversation.id, {
                  muted,
                  notificationLevel: muted ? 'muted' : 'all',
                });
              }}
              trackColor={{ true: colors.accent }}
            />
          </View>

          <Text style={styles.subLabel}>Tingkat Notifikasi</Text>
          <View style={styles.chipRow}>
            {NOTIF_OPTIONS.map((opt) => (
              <Chip
                key={opt.value}
                label={opt.label}
                selected={mySettings.notificationLevel === opt.value}
                onPress={() =>
                  updateNotificationSettings(conversation.id, {
                    notificationLevel: opt.value,
                    muted: opt.value === 'muted',
                  })
                }
              />
            ))}
          </View>
        </View>

        {isGroup ? (
          <View style={styles.card}>
            <View style={styles.sectionHead}>
              <Text style={styles.cardTitle}>Anggota Grup ({members.length}/12)</Text>
              {isAdmin && nonMembers.length > 0 ? (
                <Pressable
                  onPress={() => setShowAddMember((prev) => !prev)}
                  style={styles.smallBtn}
                >
                  <Ionicons name="person-add-outline" size={14} color={colors.accent} />
                  <Text style={styles.smallBtnText}>
                    {showAddMember ? 'Tutup' : 'Tambah'}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {showAddMember && isAdmin ? (
              <View style={styles.addBox}>
                <Text style={styles.subLabel}>Tambah anggota ke grup</Text>
                {nonMembers.map((u) => (
                  <Pressable
                    key={u.id}
                    onPress={async () => {
                      const ok = await addGroupMembers(conversation.id, [u.id]);
                      if (ok) setShowAddMember(false);
                    }}
                    style={styles.addCandidate}
                  >
                    <Avatar user={u} size={30} />
                    <Text style={styles.memberName}>{u.name}</Text>
                    <Ionicons name="add-circle" size={20} color={colors.accent} />
                  </Pressable>
                ))}
              </View>
            ) : null}

            {members.map((m) => {
              const memberIsAdmin = conversation.adminIds.includes(m.id);
              const canRemove =
                conversation.participantIds.length > 2 &&
                ((isAdmin && m.id !== currentUser.id) || m.id === currentUser.id);

              return (
                <View key={m.id} style={styles.memberRow}>
                  <Avatar user={m} size={34} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>
                      {m.name}
                      {m.id === currentUser.id ? ' (Anda)' : ''}
                    </Text>
                    <Text style={styles.cardSub}>
                      {memberIsAdmin ? 'Admin grup' : 'Anggota'} · @{m.handle}
                    </Text>
                  </View>
                  {canRemove ? (
                    <Pressable
                      onPress={() => handleRemoveMember(m)}
                      style={styles.removeBtn}
                    >
                      <Text style={styles.removeBtnText}>
                        {m.id === currentUser.id ? 'Keluar' : 'Keluarkan'}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Kontrol Privasi & Keamanan</Text>

          {otherDirectUser ? (
            <Pressable
              onPress={() => handleToggleBlock(otherDirectUser)}
              style={styles.dangerRow}
              accessibilityRole="button"
            >
              <Ionicons name="ban-outline" size={18} color={colors.danger} />
              <Text style={styles.dangerText}>
                {isUserBlocked(otherDirectUser.id)
                  ? `Buka Blokir ${otherDirectUser.name}`
                  : `Blokir ${otherDirectUser.name}`}
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => setReportOpen((prev) => !prev)}
            style={styles.dangerRow}
            accessibilityRole="button"
          >
            <Ionicons name="flag-outline" size={18} color={colors.danger} />
            <Text style={styles.dangerText}>Laporkan Percakapan</Text>
          </Pressable>

          {reportOpen ? (
            <View style={styles.reportBox}>
              <Text style={styles.subLabel}>Pilih Alasan</Text>
              <View style={styles.chipRow}>
                {REPORT_REASONS.map((r) => (
                  <Chip
                    key={r.value}
                    label={r.label}
                    selected={reportReason === r.value}
                    onPress={() => setReportReason(r.value)}
                  />
                ))}
              </View>
              <TextInput
                value={reportDetails}
                onChangeText={setReportDetails}
                placeholder="Jelaskan kronologi singkat (min. 10 karakter)…"
                placeholderTextColor={colors.textMuted}
                style={styles.reportInput}
                multiline
                maxLength={500}
              />
              <Pressable
                onPress={submitReport}
                disabled={busy}
                style={[styles.reportSubmit, busy && { opacity: 0.6 }]}
              >
                <Text style={styles.reportSubmitText}>
                  {busy ? 'Mengirim…' : 'Kirim Laporan'}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 14,
    gap: 12,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  cardSub: { fontSize: 12, color: colors.textMuted },
  subLabel: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  smallBtnText: { fontSize: 12, fontWeight: '700', color: colors.accent },
  addBox: { backgroundColor: colors.surfaceAlt, padding: 10, borderRadius: radius.md, gap: 8 },
  addCandidate: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  memberName: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.text },
  removeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.dangerSoft,
  },
  removeBtnText: { fontSize: 12, fontWeight: '700', color: colors.danger },
  dangerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  dangerText: { fontSize: 14, fontWeight: '700', color: colors.danger },
  reportBox: { gap: 10, paddingTop: 4 },
  reportInput: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 12,
    minHeight: 76,
    fontSize: 13,
    color: colors.text,
    textAlignVertical: 'top',
  },
  reportSubmit: {
    backgroundColor: colors.danger,
    borderRadius: radius.pill,
    paddingVertical: 11,
    alignItems: 'center',
  },
  reportSubmitText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
