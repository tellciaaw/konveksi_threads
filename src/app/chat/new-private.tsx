import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../features/auth/AuthContext';
import { useChat } from '../../features/chat/ChatContext';
import { colors, radius } from '../../shared/theme';
import { Avatar, ScreenHeader, VendorBadge } from '../../shared/ui';

export default function NewPrivateChatModal() {
  const { currentUser, users } = useAuth();
  const { createPrivateChat, isUserBlocked } = useChat();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [groupTitle, setGroupTitle] = useState('');
  const [initialMessage, setInitialMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const meId = currentUser?.id ?? '';
  const candidates = useMemo(
    () =>
      users.filter(
        (u) => u.id !== meId && !isUserBlocked(u.id),
      ),
    [users, meId, isUserBlocked],
  );

  const isGroup = selectedIds.length > 1;

  const toggleUser = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const submit = async () => {
    if (selectedIds.length === 0 || busy) return;
    setBusy(true);
    const conv = await createPrivateChat({
      participantIds: selectedIds,
      title: isGroup ? groupTitle : undefined,
      initialMessage: initialMessage.trim() || undefined,
    });
    setBusy(false);
    if (conv) {
      router.replace(`/chat/${conv.id}`);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <ScreenHeader
        title="Diskusi Pribadi Baru"
        subtitle={isGroup ? `Grup privat (${selectedIds.length + 1} anggota)` : 'Pilih 1 orang untuk DM atau 2+ untuk grup'}
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {isGroup ? (
          <View style={styles.field}>
            <Text style={styles.label}>Nama Grup Privat</Text>
            <TextInput
              value={groupTitle}
              onChangeText={setGroupTitle}
              placeholder="mis. Panitia Kaos Event Komunitas"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              maxLength={60}
            />
          </View>
        ) : null}

        <Text style={styles.label}>Pilih Anggota ({selectedIds.length} dipilih)</Text>
        <View style={styles.list}>
          {candidates.map((u) => {
            const picked = selectedIds.includes(u.id);
            return (
              <Pressable
                key={u.id}
                onPress={() => toggleUser(u.id)}
                style={[styles.userRow, picked && styles.userRowActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: picked }}
              >
                <Avatar user={u} size={38} />
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name}>{u.name}</Text>
                    {u.role === 'vendor' && u.verified ? <VendorBadge /> : null}
                  </View>
                  <Text style={styles.meta}>
                    @{u.handle} · {u.city}
                  </Text>
                </View>
                <Ionicons
                  name={picked ? 'checkmark-circle' : 'ellipse-outline'}
                  size={22}
                  color={picked ? colors.accent : colors.border}
                />
              </Pressable>
            );
          })}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Pesan pembuka (opsional)</Text>
          <TextInput
            value={initialMessage}
            onChangeText={setInitialMessage}
            placeholder="Tulis salam atau topik diskusi…"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { minHeight: 72, textAlignVertical: 'top' }]}
            multiline
            maxLength={500}
          />
        </View>

        <Pressable
          onPress={submit}
          disabled={selectedIds.length === 0 || busy}
          style={[styles.cta, (selectedIds.length === 0 || busy) && { opacity: 0.4 }]}
          accessibilityRole="button"
        >
          <Text style={styles.ctaText}>
            {busy ? 'Membuat Ruang…' : isGroup ? 'Buat Grup Privat' : 'Mulai Diskusi 1-on-1'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '700', color: colors.text },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.text,
  },
  list: { gap: 8 },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 11,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  userRowActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 14, fontWeight: '700', color: colors.text },
  meta: { fontSize: 12, color: colors.textMuted },
  cta: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  ctaText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
});
