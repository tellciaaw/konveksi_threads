import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../../../shared/theme';
import { Avatar, RemoteImage, StatusBadge } from '../../../shared/ui';
import type { Thread } from '../../../types';
import { SpecRow } from './SpecRow';
import { UserLine } from './UserLine';

interface Props {
  thread: Thread;
  meId: string;
  onOpen: () => void;
  onQuickReply: () => void;
  onLike: () => void;
  onShare?: () => void;
  onChatVendor?: (vendorId: string) => void;
}

export function ThreadCard({
  thread,
  meId,
  onOpen,
  onQuickReply,
  onLike,
  onShare,
  onChatVendor,
}: Props) {
  const liked = thread.likedBy.includes(meId);
  const offers = thread.replies.filter((r) => r.kind === 'offer');
  const replyAvatars = thread.replies
    .map((r) => r.author)
    .filter((u, i, arr) => arr.findIndex((x) => x.id === u.id) === i)
    .slice(0, 3);

  const primaryVendorId =
    thread.production?.vendor.id ??
    (offers.length > 0 && offers[0].author.id !== meId ? offers[0].author.id : undefined);

  return (
    <Pressable onPress={onOpen} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      {/* Kolom kiri: avatar + garis utas ala Threads */}
      <View style={styles.left}>
        <Avatar user={thread.author} size={40} />
        {thread.replies.length > 0 ? <View style={styles.line} /> : null}
      </View>

      <View style={styles.body}>
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <UserLine user={thread.author} createdAt={thread.createdAt} />
          </View>
          <View style={styles.badges}>
            <Text style={styles.rfq}>{thread.rfqCode}</Text>
            <StatusBadge status={thread.status} />
          </View>
        </View>

        <Text style={styles.title}>{thread.title}</Text>
        <Text style={styles.desc} numberOfLines={3}>
          {thread.description}
        </Text>

        <SpecRow thread={thread} />

        {thread.tags.length > 0 ? (
          <Text style={styles.tags} numberOfLines={1}>
            {thread.tags.map((t) => `#${t}`).join('  ')}
          </Text>
        ) : null}

        {thread.images.length > 0 ? (
          <View style={styles.imageWrap}>
            <RemoteImage uri={thread.images[0]} style={styles.image} />
            {thread.images.length > 1 ? (
              <View style={styles.more}>
                <Ionicons name="images-outline" size={12} color="#fff" />
                <Text style={styles.moreText}>{thread.images.length}</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={styles.actions}>
          <Pressable
            onPress={onLike}
            hitSlop={8}
            style={styles.action}
            accessibilityRole="button"
            accessibilityLabel="Suka"
          >
            <Ionicons
              name={liked ? 'heart' : 'heart-outline'}
              size={21}
              color={liked ? '#E0245E' : colors.text}
            />
            <Text style={styles.actionText}>{thread.likedBy.length}</Text>
          </Pressable>
          <Pressable
            onPress={onQuickReply}
            hitSlop={8}
            style={styles.action}
            accessibilityRole="button"
            accessibilityLabel="Balas"
          >
            <Ionicons name="chatbubble-outline" size={20} color={colors.text} />
            <Text style={styles.actionText}>{thread.replies.length}</Text>
          </Pressable>
          {onShare ? (
            <Pressable
              onPress={onShare}
              hitSlop={8}
              style={styles.action}
              accessibilityRole="button"
              accessibilityLabel="Bagikan utas"
            >
              <Ionicons name="paper-plane-outline" size={19} color={colors.text} />
            </Pressable>
          ) : null}
          <View style={styles.rightBtns}>
            {onChatVendor && primaryVendorId && primaryVendorId !== meId ? (
              <Pressable
                onPress={() => onChatVendor(primaryVendorId)}
                hitSlop={6}
                style={styles.vendorChatBtn}
                accessibilityRole="button"
              >
                <Ionicons name="chatbubbles-outline" size={14} color={colors.accent} />
                <Text style={styles.vendorChatText}>Chat Vendor</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={onQuickReply} hitSlop={8} style={styles.quickReply}>
              <Text style={styles.quickReplyText}>Balas</Text>
            </Pressable>
          </View>
        </View>

        {thread.replies.length > 0 ? (
          <View style={styles.summary}>
            <View style={styles.stack}>
              {replyAvatars.map((u, i) => (
                <View key={u.id} style={[styles.stackItem, { marginLeft: i === 0 ? 0 : -6 }]}>
                  <Avatar user={u} size={20} />
                </View>
              ))}
            </View>
            <Text style={styles.summaryText}>
              {thread.replies.length} balasan
              {offers.length > 0 ? ` · ${offers.length} penawaran vendor` : ''}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 12,
    backgroundColor: colors.bg,
  },
  pressed: { backgroundColor: colors.surfaceAlt },
  left: { alignItems: 'center' },
  line: { flex: 1, width: 2, backgroundColor: colors.border, borderRadius: 1, marginTop: 6 },
  body: { flex: 1, gap: 8 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rfq: { fontSize: 10, fontWeight: '700', color: colors.textMuted },
  title: { fontSize: 16, fontWeight: '700', color: colors.text, lineHeight: 22 },
  desc: { fontSize: 14, color: colors.text, lineHeight: 20 },
  tags: { fontSize: 13, color: colors.accent, fontWeight: '600' },
  imageWrap: { borderRadius: radius.md, overflow: 'hidden' },
  image: { width: '100%', aspectRatio: 16 / 10 },
  more: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  moreText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 2 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionText: { fontSize: 13, color: colors.text },
  rightBtns: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6 },
  vendorChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
  },
  vendorChatText: { fontSize: 12, fontWeight: '700', color: colors.accent },
  quickReply: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickReplyText: { fontSize: 12, fontWeight: '700', color: colors.text },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stack: { flexDirection: 'row' },
  stackItem: { borderWidth: 2, borderColor: colors.bg, borderRadius: 12 },
  summaryText: { fontSize: 13, color: colors.textMuted },
});
