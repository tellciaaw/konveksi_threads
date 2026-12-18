import type { Attachment } from './common';
import type { GarmentType, ThreadStatus } from './thread';

export type ConversationScope = 'vendor_direct' | 'private_dm' | 'private_group';
export type ConversationInboxTab = 'vendor' | 'private';

export type MessageDeliveryStatus = 'sending' | 'sent' | 'read' | 'failed';
export type MessageKind = 'text' | 'attachment' | 'quick_action' | 'thread_share' | 'system';

export type OfferQuoteStatus =
  | 'none'
  | 'pending'
  | 'quoted'
  | 'revision_requested'
  | 'spec_confirmed'
  | 'deal';

export interface VendorOrderContext {
  threadId: string;
  rfqCode: string;
  threadTitle: string;
  garmentType: GarmentType;
  qty: number;
  threadStatus: ThreadStatus;
  offerId?: string;
  offerStatus: OfferQuoteStatus;
  quotedPricePerPiece?: number;
  leadTimeDays?: number;
}

export type QuickActionType = 'request_revision' | 'confirm_spec';

export interface QuickActionPayload {
  action: QuickActionType;
  label: string;
  rfqCode: string;
  note?: string;
}

export interface ThreadSharePayload {
  threadId: string;
  rfqCode: string;
  title: string;
  garmentType: GarmentType;
  qty: number;
  budget: number;
  status: ThreadStatus;
  deepLink: string;
}

export interface ReplySnippet {
  messageId: string;
  senderId: string;
  senderName: string;
  excerpt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  kind: MessageKind;
  body: string;
  attachments: Attachment[];
  replyTo?: ReplySnippet;
  quickAction?: QuickActionPayload;
  threadShare?: ThreadSharePayload;
  status: MessageDeliveryStatus;
  readBy: string[];
  createdAt: string; // ISO
}

export type NotificationLevel = 'all' | 'mentions' | 'muted';

export interface RoomParticipantSettings {
  userId: string;
  muted: boolean;
  notificationLevel: NotificationLevel;
  lastReadAt?: string;
}

export interface Conversation {
  id: string;
  scope: ConversationScope;
  title?: string;
  participantIds: string[];
  adminIds: string[];
  createdBy: string;
  vendorId?: string;
  clientId?: string;
  orderContext?: VendorOrderContext;
  typingUserIds: string[];
  participantSettings: Record<string, RoomParticipantSettings>;
  lastMessage?: ChatMessage;
  createdAt: string;
  updatedAt: string;
}

export interface SendMessageInput {
  conversationId: string;
  body: string;
  kind?: MessageKind;
  attachments?: Attachment[];
  replyToId?: string;
  quickAction?: QuickActionPayload;
  threadShare?: ThreadSharePayload;
}

export interface CreateVendorConversationInput {
  vendorId: string;
  orderContext?: VendorOrderContext;
  initialMessage?: string;
}

export interface CreatePrivateConversationInput {
  participantIds: string[];
  title?: string;
  initialMessage?: string;
}

export interface UserBlockRecord {
  blockerId: string;
  blockedUserId: string;
  createdAt: string;
}

export type ReportReason = 'spam' | 'harassment' | 'scam' | 'inappropriate' | 'other';

export interface SafetyReport {
  id: string;
  reporterId: string;
  conversationId: string;
  targetUserId?: string;
  reason: ReportReason;
  details: string;
  createdAt: string;
}
