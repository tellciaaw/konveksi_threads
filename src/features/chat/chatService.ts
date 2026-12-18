import { USERS } from '../../data/mock';
import { createInitialChatSeed } from '../../data/mockChat';
import type { ChatRepository, RealtimeChatEvent } from '../../shared/api/contracts';
import {
  validateCreatePrivateConversationInput,
  validateCreateVendorConversationInput,
  validateSafetyReport,
  validateSendMessageInput,
} from '../../shared/utils/validation';
import type {
  ChatMessage,
  Conversation,
  CreatePrivateConversationInput,
  CreateVendorConversationInput,
  NotificationLevel,
  ReportReason,
  RoomParticipantSettings,
  SafetyReport,
  SendMessageInput,
  UserBlockRecord,
} from '../../types';
import {
  AccessDeniedError,
  assertAuthenticated,
  assertConversationAccess,
  assertGroupAdmin,
  assertNotBlocked,
  filterAccessibleConversations,
} from '../auth/accessGuard';

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const delay = (ms: number) => (ms > 0 ? new Promise<void>((resolve) => setTimeout(resolve, ms)) : Promise.resolve());
const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export interface MockChatOptions {
  latencyMs?: number;
  maxAttachmentBytes?: number;
  simulateRealtimeReplies?: boolean;
}

export function createMockChatRepository(options: MockChatOptions = {}): ChatRepository {
  const {
    latencyMs = 120,
    maxAttachmentBytes = 10 * 1024 * 1024,
    simulateRealtimeReplies = true,
  } = options;

  const seed = createInitialChatSeed();
  let conversations: Conversation[] = seed.conversations;
  const messagesByConv: Record<string, ChatMessage[]> = seed.messagesByConversation;
  let blocks: UserBlockRecord[] = seed.blocks;
  const reports: SafetyReport[] = [];
  const listeners = new Set<(event: RealtimeChatEvent) => void>();

  const emit = (event: RealtimeChatEvent) => {
    listeners.forEach((fn) => fn(clone(event)));
  };

  const findConv = (conversationId: string): Conversation => {
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) throw new Error('Percakapan tidak ditemukan.');
    return conv;
  };

  const findUser = (userId: string) => USERS.find((u) => u.id === userId);

  const defaultSettings = (userId: string): RoomParticipantSettings => ({
    userId,
    muted: false,
    notificationLevel: 'all',
    lastReadAt: new Date().toISOString(),
  });

  const scheduleSimulatedVendorResponse = (conv: Conversation, triggerMessage: ChatMessage) => {
    if (!simulateRealtimeReplies) return;
    if (conv.scope !== 'vendor_direct' || !conv.vendorId) return;
    const counterpartId =
      triggerMessage.senderId === conv.vendorId ? conv.clientId : conv.vendorId;
    if (!counterpartId) return;

    // Simulasi pesan terbaca oleh lawan bicara + balasan kontekstual bila aksi cepat dikirim
    setTimeout(() => {
      const targetConv = conversations.find((c) => c.id === conv.id);
      if (!targetConv) return;
      const list = messagesByConv[conv.id] ?? [];
      const msg = list.find((m) => m.id === triggerMessage.id);
      if (msg && msg.status !== 'read') {
        msg.status = 'read';
        if (!msg.readBy.includes(counterpartId)) msg.readBy.push(counterpartId);
        if (targetConv.lastMessage?.id === msg.id) {
          targetConv.lastMessage = clone(msg);
        }
        emit({ type: 'message_updated', conversationId: conv.id, message: msg });
        emit({ type: 'conversation_updated', conversation: targetConv });
      }
    }, 650);

    if (triggerMessage.quickAction && triggerMessage.senderId === conv.clientId) {
      const vendorId = conv.vendorId;
      setTimeout(() => {
        const targetConv = conversations.find((c) => c.id === conv.id);
        if (!targetConv) return;
        targetConv.typingUserIds = [vendorId];
        emit({
          type: 'typing_changed',
          conversationId: conv.id,
          typingUserIds: [...targetConv.typingUserIds],
        });
      }, 900);

      setTimeout(() => {
        const targetConv = conversations.find((c) => c.id === conv.id);
        if (!targetConv) return;
        targetConv.typingUserIds = targetConv.typingUserIds.filter((id) => id !== vendorId);
        emit({
          type: 'typing_changed',
          conversationId: conv.id,
          typingUserIds: [...targetConv.typingUserIds],
        });

        const replyBody =
          triggerMessage.quickAction?.action === 'request_revision'
            ? `Baik kak, permintaan revisi untuk ${triggerMessage.quickAction.rfqCode} kami catat. Tim kami akan kirim penawaran/mockup revisi secepatnya.`
            : `Terima kasih! Spesifikasi ${triggerMessage.quickAction?.rfqCode} sudah kami kunci dan siap diproses.`;

        const autoMsg: ChatMessage = {
          id: newId('msg'),
          conversationId: conv.id,
          senderId: vendorId,
          kind: 'text',
          body: replyBody,
          attachments: [],
          status: 'sent',
          readBy: [vendorId],
          createdAt: new Date().toISOString(),
        };
        messagesByConv[conv.id] = [...(messagesByConv[conv.id] ?? []), autoMsg];
        targetConv.lastMessage = autoMsg;
        targetConv.updatedAt = autoMsg.createdAt;
        emit({ type: 'message_created', conversationId: conv.id, message: autoMsg });
        emit({ type: 'conversation_updated', conversation: targetConv });
      }, 2100);
    }
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async listConversations(actorId: string) {
      await delay(latencyMs);
      assertAuthenticated(actorId);
      const accessible = filterAccessibleConversations(conversations, actorId).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      );
      return clone(accessible);
    },

    async getConversation(conversationId: string, actorId: string) {
      await delay(latencyMs / 2);
      const conv = findConv(conversationId);
      assertConversationAccess(conv, actorId);
      return clone(conv);
    },

    async getMessages(conversationId: string, actorId: string) {
      await delay(latencyMs);
      const conv = findConv(conversationId);
      assertConversationAccess(conv, actorId);
      return clone(messagesByConv[conversationId] ?? []);
    },

    async getOrCreateVendorConversation(actorId: string, input: CreateVendorConversationInput) {
      await delay(latencyMs);
      assertAuthenticated(actorId);
      const checked = validateCreateVendorConversationInput(input, actorId);
      if (!checked.ok) throw new Error(checked.error);

      const vendorUser = findUser(checked.data.vendorId);
      if (!vendorUser || vendorUser.role !== 'vendor') {
        throw new Error('Akun tujuan bukan vendor terverifikasi.');
      }

      assertNotBlocked(blocks, actorId, [checked.data.vendorId]);

      const threadId = checked.data.orderContext?.threadId;
      const existing = conversations.find(
        (c) =>
          c.scope === 'vendor_direct' &&
          c.vendorId === checked.data.vendorId &&
          c.clientId === actorId &&
          (!threadId || c.orderContext?.threadId === threadId),
      );
      if (existing) {
        if (checked.data.orderContext && !existing.orderContext) {
          existing.orderContext = checked.data.orderContext;
          emit({ type: 'conversation_updated', conversation: existing });
        }
        return clone(existing);
      }

      const now = new Date().toISOString();
      const convId = newId('conv_v');
      const conv: Conversation = {
        id: convId,
        scope: 'vendor_direct',
        participantIds: [actorId, checked.data.vendorId],
        adminIds: [],
        createdBy: actorId,
        vendorId: checked.data.vendorId,
        clientId: actorId,
        orderContext: checked.data.orderContext,
        typingUserIds: [],
        participantSettings: {
          [actorId]: defaultSettings(actorId),
          [checked.data.vendorId]: defaultSettings(checked.data.vendorId),
        },
        createdAt: now,
        updatedAt: now,
      };

      conversations = [conv, ...conversations];
      messagesByConv[convId] = [];

      if (checked.data.initialMessage) {
        const firstMsg: ChatMessage = {
          id: newId('msg'),
          conversationId: convId,
          senderId: actorId,
          kind: 'text',
          body: checked.data.initialMessage,
          attachments: [],
          status: 'sent',
          readBy: [actorId],
          createdAt: now,
        };
        messagesByConv[convId].push(firstMsg);
        conv.lastMessage = firstMsg;
      }

      emit({ type: 'conversation_updated', conversation: conv });
      return clone(conv);
    },

    async createPrivateConversation(actorId: string, input: CreatePrivateConversationInput) {
      await delay(latencyMs);
      assertAuthenticated(actorId);
      const checked = validateCreatePrivateConversationInput(input, actorId);
      if (!checked.ok) throw new Error(checked.error);

      for (const uid of checked.data.participantIds) {
        if (!findUser(uid)) {
          throw new Error(`Pengguna dengan ID ${uid} tidak ditemukan.`);
        }
      }
      assertNotBlocked(blocks, actorId, checked.data.participantIds);

      const isGroup =
        checked.data.participantIds.length > 1 || Boolean(checked.data.title);

      if (!isGroup && checked.data.participantIds.length === 1) {
        const targetId = checked.data.participantIds[0];
        const existingDm = conversations.find(
          (c) =>
            c.scope === 'private_dm' &&
            c.participantIds.length === 2 &&
            c.participantIds.includes(actorId) &&
            c.participantIds.includes(targetId),
        );
        if (existingDm) {
          return clone(existingDm);
        }
      }

      const allParticipants = [actorId, ...checked.data.participantIds];
      const now = new Date().toISOString();
      const convId = newId(isGroup ? 'conv_g' : 'conv_p');
      const settings: Record<string, RoomParticipantSettings> = {};
      allParticipants.forEach((id) => {
        settings[id] = defaultSettings(id);
      });

      const conv: Conversation = {
        id: convId,
        scope: isGroup ? 'private_group' : 'private_dm',
        title: isGroup ? checked.data.title : undefined,
        participantIds: allParticipants,
        adminIds: isGroup ? [actorId] : [],
        createdBy: actorId,
        typingUserIds: [],
        participantSettings: settings,
        createdAt: now,
        updatedAt: now,
      };

      conversations = [conv, ...conversations];
      messagesByConv[convId] = [];

      if (checked.data.initialMessage) {
        const firstMsg: ChatMessage = {
          id: newId('msg'),
          conversationId: convId,
          senderId: actorId,
          kind: 'text',
          body: checked.data.initialMessage,
          attachments: [],
          status: 'sent',
          readBy: [actorId],
          createdAt: now,
        };
        messagesByConv[convId].push(firstMsg);
        conv.lastMessage = firstMsg;
      }

      emit({ type: 'conversation_updated', conversation: conv });
      return clone(conv);
    },

    async sendMessage(actorId: string, input: SendMessageInput) {
      await delay(latencyMs);
      const conv = findConv(input.conversationId);
      assertConversationAccess(conv, actorId);
      assertNotBlocked(blocks, actorId, conv.participantIds);

      const checked = validateSendMessageInput(input, maxAttachmentBytes);
      if (!checked.ok) throw new Error(checked.error);

      const list = messagesByConv[conv.id] ?? [];
      let replyTo = undefined;
      if (checked.data.replyToId) {
        const target = list.find((m) => m.id === checked.data.replyToId);
        if (!target) {
          throw new Error('Pesan yang dibalas tidak ditemukan di percakapan ini.');
        }
        const senderName = findUser(target.senderId)?.name ?? 'Pengguna';
        replyTo = {
          messageId: target.id,
          senderId: target.senderId,
          senderName,
          excerpt: target.body || target.attachments[0]?.name || 'Lampiran',
        };
      }

      const kind =
        checked.data.kind ??
        (checked.data.quickAction
          ? 'quick_action'
          : checked.data.threadShare
            ? 'thread_share'
            : (checked.data.attachments?.length ?? 0) > 0
              ? 'attachment'
              : 'text');

      const now = new Date().toISOString();
      const msg: ChatMessage = {
        id: newId('msg'),
        conversationId: conv.id,
        senderId: actorId,
        kind,
        body: checked.data.body,
        attachments: checked.data.attachments ?? [],
        replyTo,
        quickAction: checked.data.quickAction,
        threadShare: checked.data.threadShare,
        status: 'sent',
        readBy: [actorId],
        createdAt: now,
      };

      messagesByConv[conv.id] = [...list, msg];
      conv.lastMessage = msg;
      conv.updatedAt = now;
      conv.typingUserIds = conv.typingUserIds.filter((id) => id !== actorId);

      if (conv.orderContext && checked.data.quickAction) {
        conv.orderContext.offerStatus =
          checked.data.quickAction.action === 'request_revision'
            ? 'revision_requested'
            : 'spec_confirmed';
      }

      emit({ type: 'message_created', conversationId: conv.id, message: msg });
      emit({ type: 'conversation_updated', conversation: conv });

      scheduleSimulatedVendorResponse(conv, msg);
      return clone(msg);
    },

    async markConversationRead(conversationId: string, actorId: string) {
      const conv = findConv(conversationId);
      assertConversationAccess(conv, actorId);
      const now = new Date().toISOString();
      const prev = conv.participantSettings[actorId] ?? defaultSettings(actorId);
      conv.participantSettings[actorId] = { ...prev, lastReadAt: now };

      const list = messagesByConv[conversationId] ?? [];
      let updatedAny = false;
      for (const msg of list) {
        if (msg.senderId !== actorId && !msg.readBy.includes(actorId)) {
          msg.readBy.push(actorId);
          msg.status = 'read';
          updatedAny = true;
          emit({ type: 'message_updated', conversationId, message: msg });
        }
      }
      if (conv.lastMessage && updatedAny) {
        const last = list[list.length - 1];
        if (last) conv.lastMessage = clone(last);
      }
      emit({ type: 'conversation_updated', conversation: conv });
      return clone(conv);
    },

    async setTyping(conversationId: string, actorId: string, isTyping: boolean) {
      const conv = findConv(conversationId);
      assertConversationAccess(conv, actorId);
      const next = isTyping
        ? Array.from(new Set([...conv.typingUserIds, actorId]))
        : conv.typingUserIds.filter((id) => id !== actorId);
      conv.typingUserIds = next;
      emit({ type: 'typing_changed', conversationId, typingUserIds: [...next] });
    },

    async addGroupMembers(conversationId: string, actorId: string, memberIds: string[]) {
      await delay(latencyMs);
      const conv = findConv(conversationId);
      assertGroupAdmin(conv, actorId);

      const candidates = Array.from(new Set(memberIds.filter((id) => !conv.participantIds.includes(id))));
      if (candidates.length === 0) {
        throw new Error('Tidak ada anggota baru yang dipilih.');
      }
      for (const uid of candidates) {
        if (!findUser(uid)) throw new Error(`Pengguna ${uid} tidak ditemukan.`);
      }
      assertNotBlocked(blocks, actorId, candidates);

      if (conv.participantIds.length + candidates.length > 12) {
        throw new Error('Grup privat maksimal berisi 12 anggota.');
      }

      conv.participantIds = [...conv.participantIds, ...candidates];
      candidates.forEach((uid) => {
        conv.participantSettings[uid] = defaultSettings(uid);
      });
      conv.updatedAt = new Date().toISOString();

      const names = candidates.map((id) => findUser(id)?.name ?? id).join(', ');
      const sysMsg: ChatMessage = {
        id: newId('msg'),
        conversationId,
        senderId: actorId,
        kind: 'system',
        body: `Menambahkan ${names} ke grup.`,
        attachments: [],
        status: 'sent',
        readBy: [actorId],
        createdAt: conv.updatedAt,
      };
      messagesByConv[conversationId] = [...(messagesByConv[conversationId] ?? []), sysMsg];
      conv.lastMessage = sysMsg;

      emit({ type: 'message_created', conversationId, message: sysMsg });
      emit({ type: 'conversation_updated', conversation: conv });
      return clone(conv);
    },

    async removeGroupMember(conversationId: string, actorId: string, memberId: string) {
      await delay(latencyMs);
      const conv = findConv(conversationId);
      assertConversationAccess(conv, actorId);
      if (conv.scope !== 'private_group') {
        throw new AccessDeniedError('Pengeluaran anggota hanya berlaku pada grup privat.');
      }
      const isSelfLeave = actorId === memberId;
      if (!isSelfLeave) {
        assertGroupAdmin(conv, actorId);
      }
      if (!conv.participantIds.includes(memberId)) {
        throw new Error('Pengguna tersebut bukan anggota grup.');
      }
      if (conv.participantIds.length <= 2) {
        throw new Error('Grup privat minimal memiliki 2 anggota.');
      }

      conv.participantIds = conv.participantIds.filter((id) => id !== memberId);
      conv.adminIds = conv.adminIds.filter((id) => id !== memberId);
      if (conv.adminIds.length === 0 && conv.participantIds.length > 0) {
        conv.adminIds = [conv.participantIds[0]];
      }
      delete conv.participantSettings[memberId];
      conv.updatedAt = new Date().toISOString();

      const memberName = findUser(memberId)?.name ?? memberId;
      const sysMsg: ChatMessage = {
        id: newId('msg'),
        conversationId,
        senderId: actorId,
        kind: 'system',
        body: isSelfLeave ? `${memberName} keluar dari grup.` : `${memberName} dikeluarkan dari grup.`,
        attachments: [],
        status: 'sent',
        readBy: [actorId],
        createdAt: conv.updatedAt,
      };
      messagesByConv[conversationId] = [...(messagesByConv[conversationId] ?? []), sysMsg];
      conv.lastMessage = sysMsg;

      emit({ type: 'message_created', conversationId, message: sysMsg });
      emit({ type: 'conversation_updated', conversation: conv });
      return clone(conv);
    },

    async updateNotificationSettings(
      conversationId: string,
      actorId: string,
      settings: { muted?: boolean; notificationLevel?: NotificationLevel },
    ) {
      const conv = findConv(conversationId);
      assertConversationAccess(conv, actorId);
      const current = conv.participantSettings[actorId] ?? defaultSettings(actorId);
      const nextMuted = settings.muted ?? current.muted;
      const nextLevel: NotificationLevel =
        settings.notificationLevel ?? (nextMuted ? 'muted' : current.notificationLevel === 'muted' ? 'all' : current.notificationLevel);

      conv.participantSettings[actorId] = {
        ...current,
        muted: nextLevel === 'muted' ? true : nextMuted,
        notificationLevel: nextLevel,
      };
      emit({ type: 'conversation_updated', conversation: conv });
      return clone(conv);
    },

    async getBlockedUsers(actorId: string) {
      assertAuthenticated(actorId);
      return clone(blocks.filter((b) => b.blockerId === actorId));
    },

    async blockUser(actorId: string, targetUserId: string) {
      assertAuthenticated(actorId);
      if (actorId === targetUserId) throw new Error('Tidak dapat memblokir akun sendiri.');
      const already = blocks.some(
        (b) => b.blockerId === actorId && b.blockedUserId === targetUserId,
      );
      if (!already) {
        blocks = [
          ...blocks,
          { blockerId: actorId, blockedUserId: targetUserId, createdAt: new Date().toISOString() },
        ];
      }
      return clone(blocks.filter((b) => b.blockerId === actorId));
    },

    async unblockUser(actorId: string, targetUserId: string) {
      assertAuthenticated(actorId);
      blocks = blocks.filter(
        (b) => !(b.blockerId === actorId && b.blockedUserId === targetUserId),
      );
      return clone(blocks.filter((b) => b.blockerId === actorId));
    },

    async reportConversation(
      actorId: string,
      input: { conversationId: string; targetUserId?: string; reason: ReportReason; details: string },
    ) {
      await delay(latencyMs);
      const conv = findConv(input.conversationId);
      assertConversationAccess(conv, actorId);
      const checked = validateSafetyReport(input.reason, input.details);
      if (!checked.ok) throw new Error(checked.error);

      const report: SafetyReport = {
        id: newId('rep'),
        reporterId: actorId,
        conversationId: input.conversationId,
        targetUserId: input.targetUserId,
        reason: checked.data.reason,
        details: checked.data.details,
        createdAt: new Date().toISOString(),
      };
      reports.push(report);
      return clone(report);
    },
  };
}
