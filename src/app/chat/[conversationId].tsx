import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../features/auth/AuthContext';
import { useChat } from '../../features/chat/ChatContext';
import { ChatComposer } from '../../features/chat/components/ChatComposer';
import { MessageBubble } from '../../features/chat/components/MessageBubble';
import { OrderContextBanner } from '../../features/chat/components/OrderContextBanner';
import { QuickActionsBar } from '../../features/chat/components/QuickActionsBar';
import { TypingIndicator } from '../../features/chat/components/TypingIndicator';
import { colors, radius } from '../../shared/theme';
import { EmptyState, LoadingState, ScreenHeader } from '../../shared/ui';
import { sanitizeSearchQuery } from '../../shared/utils/sanitize';
import type { ChatMessage, QuickActionType, User } from '../../types';

export default function ChatRoomScreen() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const convId = Array.isArray(conversationId) ? conversationId[0] : conversationId ?? '';

  const { currentUser, users } = useAuth();
  const {
    getConversationById,
    messagesByConversation,
    loadMessages,
    sendMessage,
    sendQuickAction,
    markAsRead,
    setTyping,
    isUserBlocked,
  } = useChat();

  const conversation = getConversationById(convId);
  const allMessages = useMemo(
    () => messagesByConversation[convId] ?? [],
    [messagesByConversation, convId],
  );

  const [loadedConvId, setLoadedConvId] = useState<string | null>(null);
  const [accessErrorState, setAccessErrorState] = useState<{ id: string; message: string } | null>(
    null,
  );
  const [replyTarget, setReplyTarget] = useState<{ message: ChatMessage; senderName: string } | null>(
    null,
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickNoteAction, setQuickNoteAction] = useState<QuickActionType | null>(null);
  const [quickNote, setQuickNote] = useState('');

  const listRef = useRef<FlatList<ChatMessage>>(null);

  const accessError =
    accessErrorState && accessErrorState.id === convId ? accessErrorState.message : null;
  const loading = loadedConvId !== convId && !accessError;

  useEffect(() => {
    let active = true;
    loadMessages(convId)
      .then(() => {
        if (!active) return;
        setAccessErrorState(null);
        setLoadedConvId(convId);
        void markAsRead(convId);
      })
      .catch((e) => {
        if (!active) return;
        setAccessErrorState({
          id: convId,
          message: e instanceof Error ? e.message : 'Akses percakapan ditolak.',
        });
      });
    return () => {
      active = false;
    };
  }, [convId, loadMessages, markAsRead]);

  useEffect(() => {
    if (allMessages.length > 0 && !loading) {
      markAsRead(convId);
    }
  }, [allMessages.length, loading, convId, markAsRead]);

  const filteredMessages = useMemo(() => {
    const q = sanitizeSearchQuery(searchQuery).toLowerCase();
    if (!q) return allMessages;
    return allMessages.filter(
      (m) =>
        m.body.toLowerCase().includes(q) ||
        m.attachments.some((a) => a.name.toLowerCase().includes(q)) ||
        (m.threadShare?.title.toLowerCase().includes(q) ?? false) ||
        (m.threadShare?.rfqCode.toLowerCase().includes(q) ?? false),
    );
  }, [allMessages, searchQuery]);

  if (!conversation || accessError) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Percakapan" onBack={() => router.back()} />
        <EmptyState
          icon="lock-closed-outline"
          title="Percakapan tidak dapat diakses"
          text={
            accessError ||
            'Percakapan ini tidak ditemukan atau tidak termasuk akun yang sedang aktif.'
          }
          actionLabel="Kembali ke Pesan"
          onAction={() => router.replace('/(tabs)/messages')}
        />
      </View>
    );
  }

  const meId = currentUser?.id ?? '';
  const isVendorDirect = conversation.scope === 'vendor_direct';
  const isGroup = conversation.scope === 'private_group';
  const otherUsers = conversation.participantIds
    .filter((id) => id !== meId)
    .map((id) => users.find((u) => u.id === id))
    .filter((u): u is User => Boolean(u));

  const primaryOther = otherUsers[0];
  const headerTitle = isGroup
    ? conversation.title || 'Grup Privat'
    : primaryOther?.name ?? 'Percakapan';
  const headerSubtitle = isVendorDirect
    ? `Chat Vendor · ${conversation.orderContext?.rfqCode ?? 'Konsultasi'}`
    : isGroup
      ? `${conversation.participantIds.length} anggota`
      : `@${primaryOther?.handle ?? ''} · Diskusi pribadi`;

  const typingUsers = conversation.typingUserIds
    .filter((id) => id !== meId)
    .map((id) => users.find((u) => u.id === id))
    .filter((u): u is User => Boolean(u));

  const blockedOther = !isGroup && primaryOther ? isUserBlocked(primaryOther.id) : false;

  const confirmQuickAction = async () => {
    if (!quickNoteAction) return;
    const action = quickNoteAction;
    const note = quickNote.trim();
    setQuickNoteAction(null);
    setQuickNote('');
    const ok = await sendQuickAction(convId, action, note || undefined);
    if (ok) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 150);
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <ScreenHeader
        title={headerTitle}
        subtitle={headerSubtitle}
        onBack={() => router.back()}
        right={
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                setSearchOpen((prev) => !prev);
                setSearchQuery('');
              }}
              hitSlop={8}
              accessibilityLabel="Cari dalam percakapan"
            >
              <Ionicons
                name={searchOpen ? 'search' : 'search-outline'}
                size={21}
                color={searchOpen ? colors.accent : colors.text}
              />
            </Pressable>
            {isVendorDirect && primaryOther ? (
              <Pressable
                onPress={() => router.push(`/vendor/${primaryOther.id}`)}
                hitSlop={8}
                accessibilityLabel="Profil vendor"
              >
                <Ionicons name="storefront-outline" size={20} color={colors.text} />
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => router.push(`/chat/room-settings/${convId}`)}
              hitSlop={8}
              accessibilityLabel="Pengaturan ruang"
            >
              <Ionicons name="ellipsis-horizontal-circle-outline" size={22} color={colors.text} />
            </Pressable>
          </View>
        }
      />

      {searchOpen ? (
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={16} color={colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari teks, nama lampiran, atau kode RFQ…"
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            autoFocus
            maxLength={80}
          />
          {searchQuery ? (
            <Text style={styles.searchCount}>{filteredMessages.length} hasil</Text>
          ) : null}
        </View>
      ) : null}

      {isVendorDirect && conversation.orderContext ? (
        <OrderContextBanner
          context={conversation.orderContext}
          onOpenThread={() => router.push(`/thread/${conversation.orderContext!.threadId}`)}
        />
      ) : null}

      {loading ? (
        <LoadingState label="Memuat pesan…" />
      ) : (
        <FlatList
          ref={listRef}
          data={filteredMessages}
          keyExtractor={(m) => m.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingVertical: 10 }}
          ListEmptyComponent={
            <EmptyState
              icon="chatbubble-outline"
              title={searchQuery ? 'Tidak ada pesan cocok' : 'Mulai percakapan'}
              text={
                searchQuery
                  ? 'Coba kata kunci lain.'
                  : 'Kirim pesan, lampirkan mockup desain/PDF, atau bagikan tautan utas konveksi.'
              }
            />
          }
          renderItem={({ item }) => {
            const sender = users.find((u) => u.id === item.senderId);
            return (
              <MessageBubble
                message={item}
                sender={sender}
                isMine={item.senderId === meId}
                showSenderName={isGroup}
                onReply={() =>
                  setReplyTarget({
                    message: item,
                    senderName: sender?.name ?? 'Pengguna',
                  })
                }
                onOpenThread={(threadId) => router.push(`/thread/${threadId}`)}
              />
            );
          }}
          ListFooterComponent={<TypingIndicator typingUsers={typingUsers} />}
        />
      )}

      {isVendorDirect && !blockedOther ? (
        <QuickActionsBar
          onTrigger={(action) => {
            if (action === 'request_revision') {
              setQuickNoteAction('request_revision');
            } else {
              Alert.alert(
                'Konfirmasi Spesifikasi?',
                'Kirim konfirmasi bahwa spesifikasi dan rincian produksi sudah sesuai.',
                [
                  { text: 'Batal', style: 'cancel' },
                  {
                    text: 'Konfirmasi',
                    onPress: () => sendQuickAction(convId, 'confirm_spec'),
                  },
                ],
              );
            }
          }}
        />
      ) : null}

      <ChatComposer
        replyTarget={replyTarget}
        onCancelReply={() => setReplyTarget(null)}
        onShareThread={() =>
          router.push({ pathname: '/chat/share-thread', params: { conversationId: convId } })
        }
        onTypingChange={(typing) => setTyping(convId, typing)}
        disabled={blockedOther}
        disabledReason={
          blockedOther
            ? `Anda memblokir ${primaryOther?.name ?? 'akun ini'}. Buka blokir di Pengaturan Ruang untuk mengirim pesan.`
            : undefined
        }
        onSend={async (payload) => {
          const ok = await sendMessage({
            conversationId: convId,
            body: payload.body,
            attachments: payload.attachments,
            replyToId: payload.replyToId,
          });
          if (ok) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 150);
          return ok;
        }}
      />

      <Modal
        visible={quickNoteAction !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setQuickNoteAction(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Minta Revisi Penawaran</Text>
            <Text style={styles.modalSub}>
              Tambahkan detail revisi (mis. ganti gramasi kain, jumlah pcs, atau titik sablon).
            </Text>
            <TextInput
              value={quickNote}
              onChangeText={setQuickNote}
              placeholder="Contoh: Mohon revisi ke dryfit 160gsm + tambah size XXL"
              placeholderTextColor={colors.textMuted}
              style={styles.modalInput}
              multiline
              maxLength={300}
            />
            <View style={styles.modalBtns}>
              <Pressable
                onPress={() => {
                  setQuickNoteAction(null);
                  setQuickNote('');
                }}
                style={styles.modalCancel}
              >
                <Text style={styles.modalCancelText}>Batal</Text>
              </Pressable>
              <Pressable onPress={confirmQuickAction} style={styles.modalSend}>
                <Text style={styles.modalSendText}>Kirim Aksi Cepat</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  searchInput: { flex: 1, fontSize: 13, color: colors.text, paddingVertical: 4 },
  searchCount: { fontSize: 11, fontWeight: '700', color: colors.accent },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    padding: 18,
    gap: 12,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  modalSub: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  modalInput: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 12,
    minHeight: 80,
    fontSize: 14,
    color: colors.text,
    textAlignVertical: 'top',
  },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  modalCancel: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.pill },
  modalCancelText: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  modalSend: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  modalSendText: { fontSize: 13, fontWeight: '700', color: colors.onPrimary },
});
