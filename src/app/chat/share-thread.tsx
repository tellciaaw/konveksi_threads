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
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../features/auth/AuthContext';
import { useChat } from '../../features/chat/ChatContext';
import { useThreads } from '../../features/threads/ThreadsContext';
import { colors, radius } from '../../shared/theme';
import { EmptyState, ScreenHeader, StatusBadge } from '../../shared/ui';
import { formatRupiahCompact } from '../../shared/utils/format';

export default function ShareThreadModal() {
  const { threadId, conversationId } = useLocalSearchParams<{
    threadId?: string;
    conversationId?: string;
  }>();
  const initialThreadId = Array.isArray(threadId) ? threadId[0] : threadId;
  const fixedConvId = Array.isArray(conversationId) ? conversationId[0] : conversationId;

  const { currentUser, users } = useAuth();
  const { threads } = useThreads();
  const { conversations, shareThreadToConversation } = useChat();

  const [selectedThreadId, setSelectedThreadId] = useState(initialThreadId ?? '');
  const [selectedConvId, setSelectedConvId] = useState(fixedConvId ?? '');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  const selectedThread = threads.find((t) => t.id === selectedThreadId);

  const meId = currentUser?.id ?? '';
  const convOptions = useMemo(
    () =>
      conversations.map((c) => {
        const others = c.participantIds
          .filter((id) => id !== meId)
          .map((id) => users.find((u) => u.id === id)?.name ?? 'Pengguna');
        const label =
          c.scope === 'private_group'
            ? c.title || 'Grup Privat'
            : others.join(', ');
        return {
          id: c.id,
          label,
          badge: c.scope === 'vendor_direct' ? 'Vendor' : c.scope === 'private_group' ? 'Grup' : 'DM',
        };
      }),
    [conversations, meId, users],
  );

  const handleShare = async () => {
    if (!selectedThread || !selectedConvId || sending) return;
    setSending(true);
    const ok = await shareThreadToConversation(selectedConvId, selectedThread, note);
    setSending(false);
    if (ok) {
      if (fixedConvId) {
        router.back();
      } else {
        router.replace(`/chat/${selectedConvId}`);
      }
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <ScreenHeader title="Bagikan Tautan Utas" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!initialThreadId ? (
          <View style={styles.section}>
            <Text style={styles.label}>Pilih Utas Konveksi</Text>
            {threads.map((t) => {
              const active = selectedThreadId === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setSelectedThreadId(t.id)}
                  style={[styles.card, active && styles.cardActive]}
                >
                  <View style={styles.top}>
                    <Text style={styles.rfq}>{t.rfqCode}</Text>
                    <StatusBadge status={t.status} />
                  </View>
                  <Text style={styles.title}>{t.title}</Text>
                  <Text style={styles.meta}>
                    {t.garmentType} · {t.qty} pcs · {formatRupiahCompact(t.budget)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : selectedThread ? (
          <View style={[styles.card, styles.cardActive]}>
            <View style={styles.top}>
              <Text style={styles.rfq}>{selectedThread.rfqCode}</Text>
              <StatusBadge status={selectedThread.status} />
            </View>
            <Text style={styles.title}>{selectedThread.title}</Text>
            <Text style={styles.meta}>
              {selectedThread.garmentType} · {selectedThread.qty} pcs ·{' '}
              {formatRupiahCompact(selectedThread.budget)}
            </Text>
          </View>
        ) : null}

        {!fixedConvId ? (
          <View style={styles.section}>
            <Text style={styles.label}>Pilih Percakapan Tujuan</Text>
            {convOptions.length === 0 ? (
              <EmptyState
                icon="chatbubbles-outline"
                title="Belum ada percakapan"
                text="Buat diskusi pribadi baru terlebih dahulu untuk membagikan utas."
                actionLabel="Buat Diskusi Baru"
                onAction={() => router.replace('/chat/new-private')}
              />
            ) : (
              convOptions.map((opt) => {
                const active = selectedConvId === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setSelectedConvId(opt.id)}
                    style={[styles.convRow, active && styles.cardActive]}
                  >
                    <View style={styles.scopeBadge}>
                      <Text style={styles.scopeText}>{opt.badge}</Text>
                    </View>
                    <Text style={styles.convName} numberOfLines={1}>
                      {opt.label}
                    </Text>
                    <Ionicons
                      name={active ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={active ? colors.accent : colors.border}
                    />
                  </Pressable>
                );
              })
            )}
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.label}>Catatan tambahan (opsional)</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="mis. Tolong cek penawaran di utas ini ya"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            multiline
            maxLength={300}
          />
        </View>

        <Pressable
          onPress={handleShare}
          disabled={!selectedThread || !selectedConvId || sending}
          style={[
            styles.cta,
            (!selectedThread || !selectedConvId || sending) && { opacity: 0.4 },
          ]}
          accessibilityRole="button"
        >
          <Text style={styles.ctaText}>
            {sending ? 'Mengirim…' : 'Bagikan Tautan Utas'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  section: { gap: 8 },
  label: { fontSize: 13, fontWeight: '700', color: colors.text },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    gap: 4,
  },
  cardActive: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rfq: { fontSize: 11, fontWeight: '800', color: colors.accent },
  title: { fontSize: 14, fontWeight: '700', color: colors.text },
  meta: { fontSize: 12, color: colors.textMuted },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
  },
  scopeBadge: {
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  scopeText: { fontSize: 11, fontWeight: '700', color: colors.text },
  convName: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.text },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 12,
    minHeight: 70,
    fontSize: 14,
    color: colors.text,
    textAlignVertical: 'top',
  },
  cta: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
});
