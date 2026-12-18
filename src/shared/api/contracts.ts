import type {
  AuthSession,
  ChatMessage,
  Conversation,
  CreatePrivateConversationInput,
  CreateVendorConversationInput,
  NewReplyInput,
  NewThreadInput,
  NotificationLevel,
  ReportReason,
  SafetyReport,
  SendMessageInput,
  Thread,
  User,
  UserBlockRecord,
  VendorSummary,
} from '../../types';

export interface AuthRepository {
  getUsers(): Promise<User[]>;
  getCurrentSession(): Promise<AuthSession>;
  switchAccount(userId: string): Promise<AuthSession>;
}

export interface ThreadRepository {
  fetchThreads(): Promise<Thread[]>;
  createThread(input: NewThreadInput, author: User): Promise<Thread>;
  addReply(threadId: string, input: NewReplyInput, author: User): Promise<Thread>;
  toggleThreadLike(threadId: string, userId: string): Promise<Thread>;
  toggleReplyLike(threadId: string, replyId: string, userId: string): Promise<Thread>;
  selectOffer(threadId: string, replyId: string, actingUserId: string): Promise<Thread>;
  advanceProduction(threadId: string, actingUserId: string, note?: string): Promise<Thread>;
}

export interface VendorRepository {
  listVendors(): Promise<VendorSummary[]>;
  getVendorById(vendorId: string): Promise<VendorSummary | null>;
}

export type RealtimeChatEvent =
  | { type: 'message_created'; conversationId: string; message: ChatMessage }
  | { type: 'message_updated'; conversationId: string; message: ChatMessage }
  | { type: 'conversation_updated'; conversation: Conversation }
  | { type: 'typing_changed'; conversationId: string; typingUserIds: string[] };

export interface ChatRepository {
  subscribe(listener: (event: RealtimeChatEvent) => void): () => void;
  listConversations(actorId: string): Promise<Conversation[]>;
  getConversation(conversationId: string, actorId: string): Promise<Conversation>;
  getMessages(conversationId: string, actorId: string): Promise<ChatMessage[]>;
  getOrCreateVendorConversation(
    actorId: string,
    input: CreateVendorConversationInput,
  ): Promise<Conversation>;
  createPrivateConversation(
    actorId: string,
    input: CreatePrivateConversationInput,
  ): Promise<Conversation>;
  sendMessage(actorId: string, input: SendMessageInput): Promise<ChatMessage>;
  markConversationRead(conversationId: string, actorId: string): Promise<Conversation>;
  setTyping(conversationId: string, actorId: string, isTyping: boolean): Promise<void>;
  addGroupMembers(conversationId: string, actorId: string, memberIds: string[]): Promise<Conversation>;
  removeGroupMember(conversationId: string, actorId: string, memberId: string): Promise<Conversation>;
  updateNotificationSettings(
    conversationId: string,
    actorId: string,
    settings: { muted?: boolean; notificationLevel?: NotificationLevel },
  ): Promise<Conversation>;
  getBlockedUsers(actorId: string): Promise<UserBlockRecord[]>;
  blockUser(actorId: string, targetUserId: string): Promise<UserBlockRecord[]>;
  unblockUser(actorId: string, targetUserId: string): Promise<UserBlockRecord[]>;
  reportConversation(
    actorId: string,
    input: { conversationId: string; targetUserId?: string; reason: ReportReason; details: string },
  ): Promise<SafetyReport>;
}
