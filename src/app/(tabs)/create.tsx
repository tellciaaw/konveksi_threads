import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useAuth } from '../../features/auth/AuthContext';
import { useThreads } from '../../features/threads/ThreadsContext';
import { colors, radius } from '../../shared/theme';
import { Chip, RemoteImage, ScreenHeader } from '../../shared/ui';
import { daysFromNow, daysLeft, formatThousands, parseDateOnly } from '../../shared/utils/format';
import { sanitizeTag } from '../../shared/utils/sanitize';
import type { GarmentType } from '../../types';
import { GARMENT_TYPES } from '../../types';

const MAX_IMAGES = 4;
const SUGGESTED_TAGS = ['sablon', 'bordir', 'dryfit', 'komunitas', 'seragam', 'event'];
const DEADLINE_SHORTCUTS = [7, 14, 30, 60];

type Errors = Partial<Record<'title' | 'description' | 'qty' | 'budget' | 'deadline', string>>;

export default function CreateThreadScreen() {
  const { createThread } = useThreads();
  const { currentUser } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [garment, setGarment] = useState<GarmentType>('Kaos');
  const [qty, setQty] = useState('');
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState(daysFromNow(30));
  const [tags, setTags] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const toggleTag = (tag: string) =>
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  const addCustomTag = () => {
    const tag = sanitizeTag(customTag);
    if (tag && !tags.includes(tag) && tags.length < 6) setTags([...tags, tag]);
    setCustomTag('');
  };

  const pickImages = async () => {
    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.7,
      });
      if (!result.canceled) {
        setImages((prev) => [...prev, ...result.assets.map((a) => a.uri)].slice(0, MAX_IMAGES));
      }
    } catch {
      Alert.alert('Gagal membuka galeri', 'Pastikan izin akses foto diberikan, lalu coba lagi.');
    }
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (title.trim().length < 8) e.title = 'Judul minimal 8 karakter.';
    if (description.trim().length < 20) e.description = 'Jelaskan kebutuhan minimal 20 karakter.';
    if (!(Number(qty) > 0)) e.qty = 'Isi jumlah (pcs).';
    if (!(Number(budget) > 0)) e.budget = 'Isi estimasi budget.';
    const parsed = parseDateOnly(deadline);
    if (!parsed) e.deadline = 'Gunakan format TTTT-BB-HH, mis. 2027-01-31.';
    else if ((daysLeft(deadline) ?? -1) < 0) e.deadline = 'Tenggat tidak boleh sebelum hari ini.';
    return e;
  };

  const submit = async () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    setSubmitting(true);
    const created = await createThread({
      title: title.trim(),
      description: description.trim(),
      garmentType: garment,
      qty: Number(qty),
      budget: Number(budget),
      deadline,
      tags,
      images,
    });
    setSubmitting(false);
    if (created) {
      setTitle('');
      setDescription('');
      setGarment('Kaos');
      setQty('');
      setBudget('');
      setDeadline(daysFromNow(30));
      setTags([]);
      setImages([]);
      setErrors({});
      router.push(`/thread/${created.id}`);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <ScreenHeader title="Buat Utas Pesanan" subtitle={`Sebagai ${currentUser?.name ?? 'Pengguna'}`} />
      <ScrollView
        contentContainerStyle={styles.form}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Field label="Judul kebutuhan" error={errors.title}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="mis. Kaos komunitas 100 pcs, sablon 2 warna"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, !!errors.title && styles.inputError]}
            maxLength={100}
          />
        </Field>

        <Field label="Deskripsi" error={errors.description}>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Ceritakan desain, bahan yang diinginkan, ukuran, dan hal penting lainnya…"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, styles.multiline, !!errors.description && styles.inputError]}
            multiline
            textAlignVertical="top"
            maxLength={800}
          />
        </Field>

        <Field label="Jenis pakaian">
          <View style={styles.wrapRow}>
            {GARMENT_TYPES.map((g) => (
              <Chip key={g} label={g} selected={garment === g} onPress={() => setGarment(g)} />
            ))}
          </View>
        </Field>

        <View style={styles.twoCol}>
          <View style={{ flex: 1 }}>
            <Field label="Estimasi jumlah" error={errors.qty}>
              <View style={[styles.inputRow, !!errors.qty && styles.inputError]}>
                <TextInput
                  value={formatThousands(qty)}
                  onChangeText={(t) => setQty(t.replace(/\D/g, ''))}
                  keyboardType="number-pad"
                  placeholder="100"
                  placeholderTextColor={colors.textMuted}
                  style={styles.inputBare}
                />
                <Text style={styles.suffix}>pcs</Text>
              </View>
            </Field>
          </View>
          <View style={{ flex: 1.4 }}>
            <Field label="Estimasi budget total" error={errors.budget}>
              <View style={[styles.inputRow, !!errors.budget && styles.inputError]}>
                <Text style={styles.suffix}>Rp</Text>
                <TextInput
                  value={formatThousands(budget)}
                  onChangeText={(t) => setBudget(t.replace(/\D/g, ''))}
                  keyboardType="number-pad"
                  placeholder="7.500.000"
                  placeholderTextColor={colors.textMuted}
                  style={styles.inputBare}
                />
              </View>
            </Field>
          </View>
        </View>

        <Field label="Target tenggat (TTTT-BB-HH)" error={errors.deadline}>
          <TextInput
            value={deadline}
            onChangeText={setDeadline}
            placeholder="2027-01-31"
            placeholderTextColor={colors.textMuted}
            keyboardType="numbers-and-punctuation"
            style={[styles.input, !!errors.deadline && styles.inputError]}
            maxLength={10}
          />
          <View style={[styles.wrapRow, { marginTop: 8 }]}>
            {DEADLINE_SHORTCUTS.map((d) => (
              <Chip
                key={d}
                label={`+${d} hari`}
                selected={deadline === daysFromNow(d)}
                onPress={() => setDeadline(daysFromNow(d))}
              />
            ))}
          </View>
        </Field>

        <Field label={`Kategori / tag (${tags.length}/6)`}>
          <View style={styles.wrapRow}>
            {Array.from(new Set([...SUGGESTED_TAGS, ...tags])).map((t) => (
              <Chip key={t} label={`#${t}`} selected={tags.includes(t)} onPress={() => toggleTag(t)} />
            ))}
          </View>
          <View style={[styles.inputRow, { marginTop: 8 }]}>
            <TextInput
              value={customTag}
              onChangeText={setCustomTag}
              onSubmitEditing={addCustomTag}
              returnKeyType="done"
              placeholder="Tag lain, lalu tekan selesai"
              placeholderTextColor={colors.textMuted}
              style={styles.inputBare}
              autoCapitalize="none"
            />
            <Pressable onPress={addCustomTag} hitSlop={8} accessibilityLabel="Tambah tag">
              <Ionicons name="add-circle" size={24} color={colors.text} />
            </Pressable>
          </View>
        </Field>

        <Field label={`Gambar referensi desain / mockup (${images.length}/${MAX_IMAGES})`}>
          <View style={styles.wrapRow}>
            {images.map((uri) => (
              <View key={uri} style={styles.thumbWrap}>
                <RemoteImage uri={uri} style={styles.thumb} />
                <Pressable
                  onPress={() => setImages((prev) => prev.filter((u) => u !== uri))}
                  style={styles.thumbRemove}
                  hitSlop={6}
                  accessibilityLabel="Hapus gambar"
                >
                  <Ionicons name="close-circle" size={22} color="#000" />
                </Pressable>
              </View>
            ))}
            {images.length < MAX_IMAGES ? (
              <Pressable onPress={pickImages} style={styles.addImage} accessibilityRole="button">
                <Ionicons name="image-outline" size={24} color={colors.textMuted} />
                <Text style={styles.addImageText}>Tambah</Text>
              </Pressable>
            ) : null}
          </View>
        </Field>

        <Pressable
          onPress={submit}
          disabled={submitting}
          accessibilityRole="button"
          style={({ pressed }) => [styles.submit, (pressed || submitting) && { opacity: 0.7 }]}
        >
          <Text style={styles.submitText}>{submitting ? 'Memposting…' : 'Posting Utas'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  form: { padding: 16, gap: 18, paddingBottom: 40 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '700', color: colors.text },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  multiline: { minHeight: 110 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  inputBare: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 12 },
  inputError: { borderColor: colors.danger },
  suffix: { fontSize: 14, color: colors.textMuted, fontWeight: '600' },
  error: { fontSize: 12, color: colors.danger },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  twoCol: { flexDirection: 'row', gap: 12 },
  thumbWrap: { width: 84, height: 84 },
  thumb: { width: 84, height: 84, borderRadius: radius.md },
  thumbRemove: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#fff',
    borderRadius: 11,
  },
  addImage: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  addImageText: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  submit: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
});
