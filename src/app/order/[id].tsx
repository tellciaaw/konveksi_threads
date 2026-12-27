import React, { useState } from 'react';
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
import { ProductionStepper } from '../../features/threads/components/ProductionStepper';
import { useThreads } from '../../features/threads/ThreadsContext';
import { colors, radius } from '../../shared/theme';
import { Avatar, EmptyState, ScreenHeader, StatusBadge } from '../../shared/ui';
import { formatDate, formatRupiah } from '../../shared/utils/format';
import { PRODUCTION_STAGES } from '../../types';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const threadId = Array.isArray(id) ? id[0] : id ?? '';
  const { getThread, advanceProduction } = useThreads();
  const { currentUser } = useAuth();
  const { openVendorChat } = useChat();
  const thread = getThread(threadId);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  if (!thread || !thread.production) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Detail Pesanan" onBack={() => router.back()} />
        <EmptyState
          icon="receipt-outline"
          title="Pesanan tidak ditemukan"
          text="Utas ini belum memiliki deal."
        />
      </View>
    );
  }

  const meId = currentUser?.id ?? '';
  const p = thread.production;
  const isVendor = Boolean(meId) && p.vendor.id === meId;
  const isClient = Boolean(meId) && thread.author.id === meId;
  const nextStage = PRODUCTION_STAGES[p.stageIndex + 1];
  const canAdvance = isVendor && thread.status === 'In Progress' && !!nextStage;

  const advance = async () => {
    setBusy(true);
    const ok = await advanceProduction(thread.id, note);
    setBusy(false);
    if (ok) setNote('');
  };

  const openChatWithVendor = async () => {
    const conv = await openVendorChat({
      vendorId: p.vendor.id,
      thread,
      quotedPricePerPiece: p.agreedPricePerPiece,
      leadTimeDays: p.leadTimeDays,
    });
    if (conv) router.push(`/chat/${conv.id}`);
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <ScreenHeader
        title="Detail Pesanan"
        subtitle={thread.rfqCode}
        onBack={() => router.back()}
        right={<StatusBadge status={thread.status} />}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Pressable
          onPress={() => router.push(`/thread/${thread.id}`)}
          style={styles.summary}
          accessibilityRole="button"
        >
          <Text style={styles.title}>{thread.title}</Text>
          <View style={styles.people}>
            <View style={styles.person}>
              <Avatar user={thread.author} size={28} />
              <View>
                <Text style={styles.pLabel}>Klien</Text>
                <Text style={styles.pName}>{thread.author.name}</Text>
              </View>
            </View>
            <Pressable
              onPress={() => router.push(`/vendor/${p.vendor.id}`)}
              style={styles.person}
              accessibilityRole="button"
            >
              <Avatar user={p.vendor} size={28} />
              <View>
                <Text style={styles.pLabel}>Vendor</Text>
                <Text style={[styles.pName, { color: colors.accent }]}>{p.vendor.name}</Text>
              </View>
            </Pressable>
          </View>
          <View style={styles.grid}>
            <Info label="Jenis / jumlah" value={`${thread.garmentType} · ${thread.qty} pcs`} />
            <Info label="Harga / pcs" value={formatRupiah(p.agreedPricePerPiece)} />
            <Info label="Total deal" value={formatRupiah(p.agreedPricePerPiece * thread.qty)} />
            <Info label="Estimasi pengerjaan" value={`${p.leadTimeDays} hari`} />
            <Info label="Mulai" value={formatDate(p.startedAt)} />
            <Info label="Tenggat klien" value={formatDate(thread.deadline)} />
          </View>
        </Pressable>

        {isClient ? (
          <Pressable onPress={openChatWithVendor} style={styles.chatVendorBtn} accessibilityRole="button">
            <Ionicons name="chatbubbles-outline" size={18} color={colors.accent} />
            <Text style={styles.chatVendorText}>Chat Vendor ({p.vendor.name})</Text>
          </Pressable>
        ) : null}

        <Text style={styles.section}>Progres produksi</Text>
        <ProductionStepper production={p} />

        {canAdvance ? (
          <View style={styles.vendorBox}>
            <Text style={styles.vendorTitle}>Perbarui progres</Text>
            <Text style={styles.vendorSub}>
              Tahap berikutnya: <Text style={{ fontWeight: '800' }}>{nextStage}</Text>
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Catatan untuk klien (opsional)"
              placeholderTextColor={colors.textMuted}
              style={styles.noteInput}
              multiline
              maxLength={240}
            />
            <Pressable
              onPress={advance}
              disabled={busy}
              accessibilityRole="button"
              style={({ pressed }) => [styles.advance, (pressed || busy) && { opacity: 0.7 }]}
            >
              <Text style={styles.advanceText}>
                {busy
                  ? 'Menyimpan…'
                  : nextStage === 'Selesai'
                    ? 'Tandai Selesai'
                    : `Lanjut ke ${nextStage}`}
              </Text>
            </Pressable>
          </View>
        ) : thread.status === 'In Progress' && isClient ? (
          <Text style={styles.hint}>Menunggu pembaruan tahap berikutnya dari vendor.</Text>
        ) : thread.status === 'In Progress' ? (
          <Text style={styles.hint}>
            Hanya vendor pesanan ini yang bisa memperbarui progres. Ganti akun di tab Profil untuk mencoba peran vendor.
          </Text>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.info}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  summary: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, gap: 12 },
  title: { fontSize: 17, fontWeight: '800', color: colors.text, lineHeight: 23 },
  people: { flexDirection: 'row', gap: 16 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  pLabel: { fontSize: 11, color: colors.textMuted },
  pName: { fontSize: 13, fontWeight: '700', color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 },
  info: { width: '50%', paddingRight: 8 },
  infoLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  infoValue: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 1 },
  chatVendorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
  },
  chatVendorText: { fontSize: 14, fontWeight: '700', color: colors.accent },
  section: { fontSize: 16, fontWeight: '800', color: colors.text },
  vendorBox: {
    borderWidth: 1,
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.lg,
    padding: 14,
    gap: 10,
  },
  vendorTitle: { fontSize: 15, fontWeight: '800', color: colors.accent },
  vendorSub: { fontSize: 13, color: colors.text },
  noteInput: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 60,
    fontSize: 14,
    color: colors.text,
    textAlignVertical: 'top',
  },
  advance: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 12,
    alignItems: 'center',
  },
  advanceText: { color: colors.onPrimary, fontWeight: '700', fontSize: 14 },
  hint: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
});
