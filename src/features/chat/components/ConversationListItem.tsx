import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../../../shared/theme';
import { Avatar, OfferStatusBadge, VendorBadge } from '../../../shared/ui';
import { timeAgo } from '../../../shared/utils/format';
import type { Conversation, User } from '../../../types';

interface Props {
  conversation: Conversation;
  meId: string;
  users: User[];
  onPress: () => void;
}

export function ConversationListItem({ conversation, meId, users, onPress }: Props) {
  const isVendor = conversation.scope === 'vendor_direct';
  const isGroup = conversation.scope === 'private_group';
  const otherUsers = conversation.participantIds
    .filter((id) => id !== meId)
    .map((id) => users.find((u) => u.id === id))
    .filter((u): u is User => Boolean(u));

  const primaryOther = otherUsers[0];
  const title = isGroup
    ? conversation.title || 'Grup Privat'
    : primaryOther?.name ?? 'Percakapan';

  const settings = conversation.participantSettings[meId];
  const isMuted = Boolean(settings?.muted);
  const last = conversation.lastMessage;
  const unread =
    Boolean(last) &&
    last!.senderId !== meId &&
    !last!.readBy.includes(meId);

  const someoneTyping = conversation.typingUserIds.some((id) => id !== meId);

  let preview = 'Belum ada pesan';
  if (someoneTyping) {
    preview = 'Sedang mengetik…';
  } else if (last) {
    const senderPrefix =
      last.senderId === meId
        ? 'Anda: '
        : isGroup
          ? `${users.find((u) => u.id === last.senderId)?.name.split(' ')[0] ?? ''}: `
          : '';
    if (last.body) preview = `${senderPrefix}${last.body}`;
    else if (last.attachments.length > 0) preview = `${senderPrefix}📎 ${last.attachments.length} lampiran`;
    else if (last.threadShare) preview = `${senderPrefix}🔗 ${last.threadShare.rfqCode}`;
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceAlt }]}
      accessibilityRole="button"
    >
      {isGroup ? (
        <View style={styles.groupAvatar}>
          <Ionicons name="people" size={22} color={colors.primary} />
        </View>
      ) : primaryOther ? (
        <Avatar user={primaryOther} size={46} />
      ) : (
        <View style={styles.groupAvatar}>
          <Ionicons name="person" size={22} color={colors.textMuted} />
        </View>
      )}

      <View style={styles.body}>
        <View style={styles.top}>
          <View style={styles.titleWrap}>
            <Text style={[styles.title, unread && styles.titleUnread]} numberOfLines={1}>
              {title}
            </Text>
            {primaryOther?.role === 'vendor' && primaryOther.verified ? <VendorBadge /> : null}
            {isGroup ? (
              <Text style={styles.memberCount}>{conversation.participantIds.length}</Text>
            ) : null}
          </View>
          <View style={styles.timeRow}>
            {isMuted ? (
              <Ionicons name="notifications-off-outline" size={13} color={colors.textMuted} />
            ) : null}
            <Text style={styles.time}>{timeAgo(conversation.updatedAt)}</Text>
          </View>
        </View>

        {isVendor && conversation.orderContext ? (
          <View style={styles.contextRow}>
            <Text style={styles.rfqPill}>{conversation.orderContext.rfqCode}</Text>
            <OfferStatusBadge status={conversation.orderContext.offerStatus} />
          </View>
        ) : null}

        <View style={styles.bottom}>
          <Text
            style={[
              styles.preview,
              someoneTyping && styles.typing,
              unread && !someoneTyping && styles.previewUnread,
            ]}
            numberOfLines={1}
          >
            {preview}
          </Text>
          {unread ? (
            <View style={[styles.unreadDot, isMuted && styles.unreadDotMuted]} />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.bg,
  },
  groupAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: 4 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: 15, fontWeight: '700', color: colors.text, flexShrink: 1 },
  titleUnread: { fontWeight: '800' },
  memberCount: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    backgroundColor: colors.surface,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.pill,
  },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  time: { fontSize: 11, color: colors.textMuted },
  contextRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rfqPill: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text,
    backgroundColor: colors.surface,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  preview: { flex: 1, fontSize: 13, color: colors.textMuted },
  previewUnread: { color: colors.text, fontWeight: '600' },
  typing: { color: colors.accent, fontWeight: '600' },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.accent,
  },
  unreadDotMuted: { backgroundColor: colors.border },
});
