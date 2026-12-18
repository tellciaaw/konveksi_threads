import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardVisible } from '../../../shared/hooks/useKeyboardVisible';
import { colors, radius } from '../../../shared/theme';
import { formatThousands } from '../../../shared/utils/format';
import type { NewReplyInput, Thread, User } from '../../../types';

interface Props {
  thread: Thread;
  user: User;
  autoFocus?: boolean;
  onSubmit: (input: NewReplyInput) => Promise<boolean>;
}

export function ReplyComposer({ thread, user, autoFocus, onSubmit }: Props) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const isVendor = user.role === 'vendor';
  const canOffer = isVendor && thread.status === 'Open';

  const [mode, setMode] = useState<'discussion' | 'offer'>('discussion');
  const [text, setText] = useState('');
  const [price, setPrice] = useState('');
  const [days, setDays] = useState('');
  const [sending, setSending] = useState(false);

  const offerMode = canOffer && mode === 'offer';
  const priceNum = Number(price);
  const daysNum = Number(days);
  const valid =
    text.trim().length > 0 && (!offerMode || (priceNum > 0 && daysNum > 0));

  const submit = async () => {
    if (!valid || sending) return;
    setSending(true);
    const ok = await onSubmit(
      offerMode
        ? {
            kind: 'offer',
            body: text.trim(),
            offer: {
              estimatedPrice: priceNum,
              leadTimeDays: daysNum,
              productionNotes: text.trim(),
            },
          }
        : { kind: 'discussion', body: text.trim() },
    );
    setSending(false);
    if (ok) {
      setText('');
      setPrice('');
      setDays('');
      setMode('discussion');
    }
  };

  return (
    <View
      style={[
        styles.wrap,
        { paddingBottom: keyboardVisible ? 8 : Math.max(insets.bottom, 8) },
      ]}
    >
      {canOffer ? (
        <View style={styles.modes}>
          {(['discussion', 'offer'] as const).map((m) => (
            <Pressable
              key={m}
              onPress={() => setMode(m)}
              style={[styles.mode, mode === m && styles.modeActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === m }}
            >
              <Text style={[styles.modeText, mode === m && styles.modeTextActive]}>
                {m === 'discussion' ? 'Diskusi' : 'Kirim Penawaran'}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {offerMode ? (
        <View style={styles.offerFields}>
          <View style={styles.field}>
            <Text style={styles.label}>Estimasi harga / pcs</Text>
            <View style={styles.inputBox}>
              <Text style={styles.prefix}>Rp</Text>
              <TextInput
                value={formatThousands(price)}
                onChangeText={(t) => setPrice(t.replace(/\D/g, ''))}
                keyboardType="number-pad"
                placeholder="70.000"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Waktu pengerjaan</Text>
            <View style={styles.inputBox}>
              <TextInput
                value={days}
                onChangeText={(t) => setDays(t.replace(/\D/g, ''))}
                keyboardType="number-pad"
                placeholder="21"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
              <Text style={styles.prefix}>hari</Text>
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.row}>
        <TextInput
          value={text}
          onChangeText={setText}
          autoFocus={autoFocus}
          multiline
          placeholder={
            offerMode
              ? 'Catatan produksi: bahan, teknik sablon/jahit, min. order…'
              : `Balas ${thread.author.name.split(' ')[0]}…`
          }
          placeholderTextColor={colors.textMuted}
          style={styles.textInput}
          maxLength={600}
        />
        <Pressable
          onPress={submit}
          disabled={!valid || sending}
          accessibilityRole="button"
          accessibilityLabel="Kirim balasan"
          style={[styles.send, (!valid || sending) && styles.sendDisabled]}
        >
          <Ionicons name="arrow-up" size={20} color={colors.onPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: 12,
    paddingTop: 8,
    gap: 8,
  },
  modes: { flexDirection: 'row', gap: 8 },
  mode: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  modeActive: { backgroundColor: colors.accent },
  modeText: { fontSize: 12, fontWeight: '700', color: colors.text },
  modeTextActive: { color: '#fff' },
  offerFields: { flexDirection: 'row', gap: 8 },
  field: { flex: 1, gap: 4 },
  label: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 12,
  },
  prefix: { fontSize: 14, color: colors.textMuted, fontWeight: '600' },
  input: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  textInput: {
    flex: 1,
    maxHeight: 110,
    minHeight: 40,
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 15,
    color: colors.text,
  },
  send: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.3 },
});
