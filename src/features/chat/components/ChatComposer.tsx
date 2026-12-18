import React, { useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardVisible } from '../../../shared/hooks/useKeyboardVisible';
import { colors, radius } from '../../../shared/theme';
import type { Attachment, ChatMessage } from '../../../types';

interface Props {
  replyTarget: { message: ChatMessage; senderName: string } | null;
  onCancelReply: () => void;
  onShareThread?: () => void;
  onTypingChange: (isTyping: boolean) => void;
  onSend: (payload: { body: string; attachments: Attachment[]; replyToId?: string }) => Promise<boolean>;
  disabled?: boolean;
  disabledReason?: string;
}

export function ChatComposer({
  replyTarget,
  onCancelReply,
  onShareThread,
  onTypingChange,
  onSend,
  disabled,
  disabledReason,
}: Props) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [sending, setSending] = useState(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleTextChange = (next: string) => {
    setText(next);
    if (next.trim().length > 0) {
      onTypingChange(true);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => onTypingChange(false), 1800);
    } else {
      onTypingChange(false);
    }
  };

  const pickImage = async () => {
    if (attachments.length >= 5) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 5 - attachments.length,
        quality: 0.75,
      });
      if (!result.canceled) {
        const picked: Attachment[] = result.assets.map((a, idx) => ({
          id: `att_${Date.now().toString(36)}_${idx}`,
          kind: 'image',
          name: a.fileName || `desain-${Date.now()}-${idx + 1}.jpg`,
          uri: a.uri,
          mimeType: a.mimeType || 'image/jpeg',
          sizeBytes: a.fileSize,
        }));
        setAttachments((prev) => [...prev, ...picked].slice(0, 5));
      }
    } catch {
      Alert.alert('Gagal membuka galeri', 'Pastikan izin foto diberikan.');
    }
  };

  const pickDocument = async () => {
    if (attachments.length >= 5) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*', 'application/zip'],
        multiple: false,
      });
      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        const mime = asset.mimeType || 'application/pdf';
        const picked: Attachment = {
          id: `doc_${Date.now().toString(36)}`,
          kind: mime.startsWith('image/') ? 'design' : 'document',
          name: asset.name,
          uri: asset.uri,
          mimeType: mime,
          sizeBytes: asset.size,
        };
        setAttachments((prev) => [...prev, picked].slice(0, 5));
      }
    } catch {
      Alert.alert('Gagal memilih dokumen', 'Coba ulangi memilih berkas.');
    }
  };

  const submit = async () => {
    if (disabled || sending) return;
    if (!text.trim() && attachments.length === 0) return;

    setSending(true);
    onTypingChange(false);
    const ok = await onSend({
      body: text,
      attachments,
      replyToId: replyTarget?.message.id,
    });
    setSending(false);
    if (ok) {
      setText('');
      setAttachments([]);
      onCancelReply();
    }
  };

  if (disabled) {
    return (
      <View
        style={[
          styles.blockedWrap,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <Ionicons name="ban-outline" size={16} color={colors.danger} />
        <Text style={styles.blockedText}>
          {disabledReason || 'Percakapan dinonaktifkan karena status blokir.'}
        </Text>
      </View>
    );
  }

  const canSend = (text.trim().length > 0 || attachments.length > 0) && !sending;

  return (
    <View
      style={[
        styles.wrap,
        { paddingBottom: keyboardVisible ? 8 : Math.max(insets.bottom, 8) },
      ]}
    >
      {replyTarget ? (
        <View style={styles.replyBanner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.replyLabel}>Membalas {replyTarget.senderName}</Text>
            <Text style={styles.replyExcerpt} numberOfLines={1}>
              {replyTarget.message.body || replyTarget.message.attachments[0]?.name || 'Lampiran'}
            </Text>
          </View>
          <Pressable onPress={onCancelReply} hitSlop={8} accessibilityLabel="Batal balas">
            <Ionicons name="close" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      ) : null}

      {attachments.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.attRow}
        >
          {attachments.map((att) => (
            <View key={att.id} style={styles.attChip}>
              <Ionicons
                name={att.kind === 'image' ? 'image-outline' : 'document-outline'}
                size={14}
                color={colors.accent}
              />
              <Text style={styles.attChipText} numberOfLines={1}>
                {att.name}
              </Text>
              <Pressable
                onPress={() => setAttachments((prev) => prev.filter((x) => x.id !== att.id))}
                hitSlop={6}
              >
                <Ionicons name="close-circle" size={16} color={colors.textMuted} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      ) : null}

      <View style={styles.row}>
        <Pressable onPress={pickImage} style={styles.iconBtn} hitSlop={6} accessibilityLabel="Lampirkan gambar">
          <Ionicons name="image-outline" size={22} color={colors.text} />
        </Pressable>
        <Pressable onPress={pickDocument} style={styles.iconBtn} hitSlop={6} accessibilityLabel="Lampirkan dokumen">
          <Ionicons name="document-attach-outline" size={21} color={colors.text} />
        </Pressable>
        {onShareThread ? (
          <Pressable onPress={onShareThread} style={styles.iconBtn} hitSlop={6} accessibilityLabel="Bagikan utas konveksi">
            <Ionicons name="shirt-outline" size={20} color={colors.accent} />
          </Pressable>
        ) : null}

        <TextInput
          value={text}
          onChangeText={handleTextChange}
          multiline
          placeholder="Tulis pesan…"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          maxLength={1500}
        />

        <Pressable
          onPress={submit}
          disabled={!canSend}
          style={[styles.sendBtn, !canSend && { opacity: 0.3 }]}
          accessibilityRole="button"
          accessibilityLabel="Kirim pesan"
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
    paddingHorizontal: 10,
    paddingTop: 8,
    gap: 8,
  },
  blockedWrap: {
    backgroundColor: colors.dangerSoft,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  blockedText: { fontSize: 13, color: colors.danger, fontWeight: '600', textAlign: 'center' },
  replyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  replyLabel: { fontSize: 11, fontWeight: '700', color: colors.accent },
  replyExcerpt: { fontSize: 12, color: colors.textMuted },
  attRow: { gap: 8, paddingHorizontal: 2 },
  attChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: 190,
  },
  attChipText: { fontSize: 12, fontWeight: '600', color: colors.text, flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  iconBtn: { width: 34, height: 38, alignItems: 'center', justifyContent: 'center' },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 110,
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingTop: 9,
    paddingBottom: 9,
    fontSize: 15,
    color: colors.text,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
