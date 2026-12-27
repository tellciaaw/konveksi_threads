import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { repositories } from '../../shared/api/repositories';
import type {
  ChatMessage,
  Conversation,
  CreatePrivateConversationInput,
  NotificationLevel,
  OfferQuoteStatus,
  QuickActionType,
  ReportReason,
  SendMessageInput,
  Thread,
  UserBlockRecord,
  VendorOrderContext,
} from '../../types';
import { useAuth } from '../auth/AuthContext';

interface ChatContextValue {
  conversations: Conversation[];
  messagesByConversation: Record<string, ChatMessage[]>;
  blockedUsers: UserBlockRecord[];
  loading: boolean;
  error: string | null;
  vendorUnreadCount: number;
  privateUnreadCount: number;
  totalUnreadCount: number;
  refreshConversations: () => Promise<void>;
  loadMessages: (conversationId: string) => Promise<ChatMessage[]>;
  getConversationById: (conversationId: string) => Conversation | undefined;
  openVendorChat: (params: {
    vendorId: string;
    thread?: Thread;
    offerId?: string;
    quotedPricePerPiece?: number;
    leadTimeDays?: number;
    initialMessage?: string;
  }) => Promise<Conversation | null>;
  createPrivateChat: (input: CreatePrivateConversationInput) => Promise<Conversation | null>;
  sendMessage: (input: SendMessageInput) => Promise<boolean>;
  sendQuickAction: (
    conversationId: string,
    action: QuickActionType,
    note?: string,
  ) => Promise<boolean>;
  shareThreadToConversation: (
    conversationId: string,
    thread: Thread,
    note?: string,
  ) => Promise<boolean>;
  markAsRead: (conversationId: string) => Promise<void>;
  setTyping: (conversationId: string, isTyping: boolean) => Promise<void>;
  addGroupMembers: (conversationId: string, memberIds: string[]) => Promise<boolean>;
  removeGroupMember: (conversationId: string, memberId: string) => Promise<boolean>;
  updateNotificationSettings: (
    conversationId: string,
    settings: { muted?: boolean; notificationLevel?: NotificationLevel },
  ) => Promise<boolean>;
  isUserBlocked: (targetUserId: string) => boolean;
  blockUser: (targetUserId: string) => Promise<boolean>;
  unblockUser: (targetUserId: string) => Promise<boolean>;
  reportConversation: (input: {
    conversationId: string;
    targetUserId?: string;
    reason: ReportReason;
    details: string;
  }) => Promise<boolean>;
}

const ChatContext = createContext<ChatContextValue | null>(null);

function countUnread(convs: Conversation[], userId: string): number {
  let count = 0;
  for (const conv of convs) {
    const last = conv.lastMessage;
    if (!last) continue;
    const settings = conv.participantSettings[userId];
    if (settings?.muted) continue;
    if (last.senderId !== userId && !last.readBy.includes(userId)) {
      count += 1;
    }
  }
  return count;
}

export function buildOrderContextFromThread(
  thread: Thread,
  vendorId: string,
  overrides?: { offerId?: string; quotedPricePerPiece?: number; leadTimeDays?: number },
): VendorOrderContext {
  const vendorOffer = thread.replies.find(
    (r) =>
      r.kind === 'offer' &&
      r.author.id === vendorId &&
      (!overrides?.offerId || r.id === overrides.offerId),
  );
  const isDeal = thread.production?.vendor.id === vendorId;
  let offerStatus: OfferQuoteStatus = 'none';
  if (isDeal) offerStatus = 'deal';
  else if (vendorOffer?.offer) offerStatus = 'quoted';

  return {
    threadId: thread.id,
    rfqCode: thread.rfqCode,
    threadTitle: thread.title,
    garmentType: thread.garmentType,
    qty: thread.qty,
    threadStatus: thread.status,
    offerId: vendorOffer?.id ?? overrides?.offerId,
    offerStatus,
    quotedPricePerPiece:
      overrides?.quotedPricePerPiece ??
      thread.production?.agreedPricePerPiece ??
      vendorOffer?.offer?.estimatedPrice,
    leadTimeDays:
      overrides?.leadTimeDays ??
      thread.production?.leadTimeDays ??
      vendorOffer?.offer?.leadTimeDays,
  };
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();
  const activeUserId = currentUser?.id ?? null;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messagesByConversation, setMessagesByConversation] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [blockedUsers, setBlockedUsers] = useState<UserBlockRecord[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loading = activeUserId === null || (loadedUserId !== activeUserId && error === null);

  const showError = useCallback((title: string, e: unknown) => {
    Alert.alert(title, e instanceof Error ? e.message : 'Terjadi kesalahan.');
  }, []);

  const refreshConversations = useCallback(async () => {
    if (!activeUserId) return;
    setError(null);
    const [convs, blocks] = await Promise.all([
      repositories.chat.listConversations(activeUserId),
      repositories.chat.getBlockedUsers(activeUserId),
    ]);
    setConversations(convs);
    setBlockedUsers(blocks);
    setLoadedUserId(activeUserId);
  }, [activeUserId]);

  const activeConversations = useMemo(
    () => (activeUserId && loadedUserId === activeUserId ? conversations : []),
    [activeUserId, loadedUserId, conversations],
  );
  const activeMessagesByConversation = useMemo(
    () => (activeUserId && loadedUserId === activeUserId ? messagesByConversation : {}),
    [activeUserId, loadedUserId, messagesByConversation],
  );
  const activeBlockedUsers = useMemo(
    () => (activeUserId && loadedUserId === activeUserId ? blockedUsers : []),
    [activeUserId, loadedUserId, blockedUsers],
  );
  const activeError = activeUserId ? error : null;

  // Reset state saat ganti akun agar percakapan antar-akun tidak pernah bocor di memori UI
  useEffect(() => {
    if (!activeUserId) return;

    let active = true;
    const targetUserId = activeUserId;

    Promise.all([
      repositories.chat.listConversations(targetUserId),
      repositories.chat.getBlockedUsers(targetUserId),
    ])
      .then(([convs, blocks]) => {
        if (!active) return;
        setError(null);
        setConversations(convs);
        setMessagesByConversation({});
        setBlockedUsers(blocks);
        setLoadedUserId(targetUserId);
      })
      .catch((e) => {
        if (!active) return;
        setConversations([]);
        setMessagesByConversation({});
        setBlockedUsers([]);
        setError(e instanceof Error ? e.message : 'Gagal memuat percakapan.');
        setLoadedUserId(targetUserId);
      });

    return () => {
      active = false;
    };
  }, [activeUserId]);

  // Langganan event realtime dari repository chat
  useEffect(() => {
    if (!activeUserId) return;

    const unsubscribe = repositories.chat.subscribe((event) => {
      if (event.type === 'conversation_updated') {
        const conv = event.conversation;
        const allowed =
          conv.participantIds.includes(activeUserId) &&
          (conv.scope !== 'vendor_direct' ||
            conv.vendorId === activeUserId ||
            conv.clientId === activeUserId);

        setConversations((prev) => {
          if (!allowed) {
            return prev.filter((c) => c.id !== conv.id);
          }
          const exists = prev.some((c) => c.id === conv.id);
          const next = exists ? prev.map((c) => (c.id === conv.id ? conv : c)) : [conv, ...prev];
          return next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        });
      } else if (event.type === 'message_created') {
        setMessagesByConversation((prev) => {
          const current = prev[event.conversationId];
          if (!current) return prev;
          if (current.some((m) => m.id === event.message.id)) return prev;
          return { ...prev, [event.conversationId]: [...current, event.message] };
        });
      } else if (event.type === 'message_updated') {
        setMessagesByConversation((prev) => {
          const current = prev[event.conversationId];
          if (!current) return prev;
          return {
            ...prev,
            [event.conversationId]: current.map((m) =>
              m.id === event.message.id ? event.message : m,
            ),
          };
        });
      } else if (event.type === 'typing_changed') {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === event.conversationId ? { ...c, typingUserIds: event.typingUserIds } : c,
          ),
        );
      }
    });
    return unsubscribe;
  }, [activeUserId]);

  const loadMessages = useCallback(
    async (conversationId: string): Promise<ChatMessage[]> => {
      if (!activeUserId) return [];
      const msgs = await repositories.chat.getMessages(conversationId, activeUserId);
      setMessagesByConversation((prev) => ({ ...prev, [conversationId]: msgs }));
      return msgs;
    },
    [activeUserId],
  );

  const openVendorChat = useCallback<ChatContextValue['openVendorChat']>(
    async ({ vendorId, thread, offerId, quotedPricePerPiece, leadTimeDays, initialMessage }) => {
      if (!activeUserId) return null;
      try {
        const orderContext = thread
          ? buildOrderContextFromThread(thread, vendorId, {
            offerId,
            quotedPricePerPiece,
            leadTimeDays,
          })
          : undefined;

        const conv = await repositories.chat.getOrCreateVendorConversation(activeUserId, {
          vendorId,
          orderContext,
          initialMessage,
        });
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === conv.id);
          const next = exists ? prev.map((c) => (c.id === conv.id ? conv : c)) : [conv, ...prev];
          return next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        });
        return conv;
      } catch (e) {
        showError('Tidak bisa membuka chat vendor', e);
        return null;
      }
    },
    [activeUserId, showError],
  );

  const createPrivateChat = useCallback<ChatContextValue['createPrivateChat']>(
    async (input) => {
      if (!activeUserId) return null;
      try {
        const conv = await repositories.chat.createPrivateConversation(activeUserId, input);
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === conv.id);
          const next = exists ? prev.map((c) => (c.id === conv.id ? conv : c)) : [conv, ...prev];
          return next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        });
        return conv;
      } catch (e) {
        showError('Gagal membuat diskusi pribadi', e);
        return null;
      }
    },
    [activeUserId, showError],
  );

  const sendMessage = useCallback<ChatContextValue['sendMessage']>(
    async (input) => {
      if (!activeUserId) return false;
      const tempId = `temp_${Date.now().toString(36)}`;
      const optimistic: ChatMessage = {
        id: tempId,
        conversationId: input.conversationId,
        senderId: activeUserId,
        kind: input.kind ?? 'text',
        body: input.body.trim(),
        attachments: input.attachments ?? [],
        quickAction: input.quickAction,
        threadShare: input.threadShare,
        status: 'sending',
        readBy: [activeUserId],
        createdAt: new Date().toISOString(),
      };

      setMessagesByConversation((prev) => ({
        ...prev,
        [input.conversationId]: [...(prev[input.conversationId] ?? []), optimistic],
      }));

      try {
        const saved = await repositories.chat.sendMessage(activeUserId, input);
        setMessagesByConversation((prev) => ({
          ...prev,
          [input.conversationId]: (prev[input.conversationId] ?? []).map((m) =>
            m.id === tempId ? saved : m,
          ),
        }));
        return true;
      } catch (e) {
        setMessagesByConversation((prev) => ({
          ...prev,
          [input.conversationId]: (prev[input.conversationId] ?? []).map((m) =>
            m.id === tempId ? { ...m, status: 'failed' } : m,
          ),
        }));
        showError('Gagal mengirim pesan', e);
        return false;
      }
    },
    [activeUserId, showError],
  );

  const sendQuickAction = useCallback<ChatContextValue['sendQuickAction']>(
    async (conversationId, action, note) => {
      const conv = conversations.find((c) => c.id === conversationId);
      const rfqCode = conv?.orderContext?.rfqCode ?? 'RFQ';
      const label = action === 'request_revision' ? 'Minta Revisi Penawaran' : 'Konfirmasi Spesifikasi';
      const defaultBody =
        action === 'request_revision'
          ? `Mohon revisi penawaran / detail produksi untuk ${rfqCode}.${note ? ` Catatan: ${note}` : ''}`
          : `Spesifikasi untuk ${rfqCode} sudah sesuai dan saya konfirmasi lanjut.${note ? ` Catatan: ${note}` : ''}`;

      return sendMessage({
        conversationId,
        kind: 'quick_action',
        body: defaultBody,
        quickAction: {
          action,
          label,
          rfqCode,
          note,
        },
      });
    },
    [conversations, sendMessage],
  );

  const shareThreadToConversation = useCallback<ChatContextValue['shareThreadToConversation']>(
    async (conversationId, thread, note) => {
      return sendMessage({
        conversationId,
        kind: 'thread_share',
        body: note?.trim() || `Membagikan utas konveksi: ${thread.title}`,
        threadShare: {
          threadId: thread.id,
          rfqCode: thread.rfqCode,
          title: thread.title,
          garmentType: thread.garmentType,
          qty: thread.qty,
          budget: thread.budget,
          status: thread.status,
          deepLink: `threadkonveksi://thread/${thread.id}`,
        },
      });
    },
    [sendMessage],
  );

  const markAsRead = useCallback(
    async (conversationId: string) => {
      if (!activeUserId) return;
      try {
        await repositories.chat.markConversationRead(conversationId, activeUserId);
      } catch {
        // Abaikan jika ruang belum termuat atau akses berubah saat switch akun
      }
    },
    [activeUserId],
  );

  const setTyping = useCallback(
    async (conversationId: string, isTyping: boolean) => {
      if (!activeUserId) return;
      try {
        await repositories.chat.setTyping(conversationId, activeUserId, isTyping);
      } catch {
        // Non-blocking
      }
    },
    [activeUserId],
  );

  const addGroupMembers = useCallback<ChatContextValue['addGroupMembers']>(
    async (conversationId, memberIds) => {
      if (!activeUserId) return false;
      try {
        await repositories.chat.addGroupMembers(conversationId, activeUserId, memberIds);
        return true;
      } catch (e) {
        showError('Gagal menambah anggota', e);
        return false;
      }
    },
    [activeUserId, showError],
  );

  const removeGroupMember = useCallback<ChatContextValue['removeGroupMember']>(
    async (conversationId, memberId) => {
      if (!activeUserId) return false;
      try {
        await repositories.chat.removeGroupMember(conversationId, activeUserId, memberId);
        return true;
      } catch (e) {
        showError('Gagal mengeluarkan anggota', e);
        return false;
      }
    },
    [activeUserId, showError],
  );

  const updateNotificationSettings = useCallback<ChatContextValue['updateNotificationSettings']>(
    async (conversationId, settings) => {
      if (!activeUserId) return false;
      try {
        await repositories.chat.updateNotificationSettings(conversationId, activeUserId, settings);
        return true;
      } catch (e) {
        showError('Gagal memperbarui notifikasi', e);
        return false;
      }
    },
    [activeUserId, showError],
  );

  const isUserBlocked = useCallback(
    (targetUserId: string) => activeBlockedUsers.some((b) => b.blockedUserId === targetUserId),
    [activeBlockedUsers],
  );

  const blockUser = useCallback(
    async (targetUserId: string) => {
      if (!activeUserId) return false;
      try {
        const next = await repositories.chat.blockUser(activeUserId, targetUserId);
        setBlockedUsers(next);
        return true;
      } catch (e) {
        showError('Gagal memblokir akun', e);
        return false;
      }
    },
    [activeUserId, showError],
  );

  const unblockUser = useCallback(
    async (targetUserId: string) => {
      if (!activeUserId) return false;
      try {
        const next = await repositories.chat.unblockUser(activeUserId, targetUserId);
        setBlockedUsers(next);
        return true;
      } catch (e) {
        showError('Gagal membuka blokir', e);
        return false;
      }
    },
    [activeUserId, showError],
  );

  const reportConversation = useCallback<ChatContextValue['reportConversation']>(
    async (input) => {
      if (!activeUserId) return false;
      try {
        await repositories.chat.reportConversation(activeUserId, input);
        return true;
      } catch (e) {
        showError('Gagal mengirim laporan', e);
        return false;
      }
    },
    [activeUserId, showError],
  );

  const vendorUnreadCount = useMemo(() => {
    if (!activeUserId) return 0;
    return countUnread(
      activeConversations.filter((c) => c.scope === 'vendor_direct'),
      activeUserId,
    );
  }, [activeConversations, activeUserId]);

  const privateUnreadCount = useMemo(() => {
    if (!activeUserId) return 0;
    return countUnread(
      activeConversations.filter((c) => c.scope !== 'vendor_direct'),
      activeUserId,
    );
  }, [activeConversations, activeUserId]);

  const value = useMemo<ChatContextValue>(
    () => ({
      conversations: activeConversations,
      messagesByConversation: activeMessagesByConversation,
      blockedUsers: activeBlockedUsers,
      loading,
      error: activeError,
      vendorUnreadCount,
      privateUnreadCount,
      totalUnreadCount: vendorUnreadCount + privateUnreadCount,
      refreshConversations,
      loadMessages,
      getConversationById: (id) => activeConversations.find((c) => c.id === id),
      openVendorChat,
      createPrivateChat,
      sendMessage,
      sendQuickAction,
      shareThreadToConversation,
      markAsRead,
      setTyping,
      addGroupMembers,
      removeGroupMember,
      updateNotificationSettings,
      isUserBlocked,
      blockUser,
      unblockUser,
      reportConversation,
    }),
    [
      activeConversations,
      activeMessagesByConversation,
      activeBlockedUsers,
      loading,
      activeError,
      vendorUnreadCount,
      privateUnreadCount,
      refreshConversations,
      loadMessages,
      openVendorChat,
      createPrivateChat,
      sendMessage,
      sendQuickAction,
      shareThreadToConversation,
      markAsRead,
      setTyping,
      addGroupMembers,
      removeGroupMember,
      updateNotificationSettings,
      isUserBlocked,
      blockUser,
      unblockUser,
      reportConversation,
    ],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat harus dipakai di dalam <ChatProvider>.');
  return ctx;
}
