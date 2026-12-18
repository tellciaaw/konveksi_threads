import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../../../shared/theme';
import { Avatar, RemoteImage, StatusBadge } from '../../../shared/ui';
import { formatBytes, formatRupiahCompact, formatTime } from '../../../shared/utils/format';
import type { ChatMessage, MessageDeliveryStatus, User } from '../../../types';

interface Props {
  message: ChatMessage;
  sender?: User;
  isMine: boolean;
  showSenderName: boolean;
  onReply: () => void;
  onOpenThread?: (threadId: string) => void;
}

function StatusIcon({ status }: { status: MessageDeliveryStatus }) {
  if (status === 'sending') {
    return <Ionicons name="time-outline" size={13} color="rgba(255,255,255,0.75)" />;
  }
  if (status === 'failed') {
    return <Ionicons name="alert-circle" size={13} color="#FFCDD2" />;
  }
  if (status === 'read') {
    return <Ionicons name="checkmark-done" size={14} color="#7CE8CC" />;
  }
  return <Ionicons name="checkmark" size={13} color="rgba(255,255,255,0.85)" />;
}

export function MessageBubble({
  message,
  sender,
  isMine,
  showSenderName,
  onReply,
  onOpenThread,
}: Props) {
  if (message.kind === 'system') {
    return (
      <View style={styles.systemWrap}>
        <Text style={styles.systemText}>{message.body}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.outer, isMine ? styles.outerMine : styles.outerOther]}>
      {!isMine && sender ? <Avatar user={sender} size={28} /> : null}

      <Pressable
        onLongPress={onReply}
        style={[
          styles.bubble,
          isMine ? styles.bubbleMine : styles.bubbleOther,
          message.quickAction ? styles.bubbleAction : null,
        ]}
      >
        {showSenderName && !isMine && sender ? (
          <Text style={styles.senderName}>{sender.name}</Text>
        ) : null}

        {message.replyTo ? (
          <View style={[styles.replyBox, isMine ? styles.replyBoxMine : styles.replyBoxOther]}>
            <Text style={[styles.replySender, isMine && { color: '#BFE6D7' }]}>
              {message.replyTo.senderName}
            </Text>
            <Text
              style={[styles.replyExcerpt, isMine && { color: 'rgba(255,255,255,0.85)' }]}
              numberOfLines={2}
            >
              {message.replyTo.excerpt}
            </Text>
          </View>
        ) : null}

        {message.quickAction ? (
          <View style={styles.actionBadge}>
            <Ionicons
              name={
                message.quickAction.action === 'request_revision'
                  ? 'create-outline'
                  : 'checkmark-circle-outline'
              }
              size={13}
              color={colors.accent}
            />
            <Text style={styles.actionBadgeText}>
              {message.quickAction.label} · {message.quickAction.rfqCode}
            </Text>
          </View>
        ) : null}

        {message.body ? (
          <Text style={[styles.body, isMine && styles.bodyMine]}>{message.body}</Text>
        ) : null}

        {message.attachments.map((att) =>
          att.kind === 'image' ? (
            <View key={att.id} style={styles.attImageWrap}>
              <RemoteImage uri={att.uri} style={styles.attImage} />
              <Text style={[styles.attCaption, isMine && { color: 'rgba(255,255,255,0.85)' }]} numberOfLines={1}>
                {att.name}
              </Text>
            </View>
          ) : (
            <View
              key={att.id}
              style={[styles.docCard, isMine ? styles.docCardMine : styles.docCardOther]}
            >
              <Ionicons
                name={att.kind === 'design' ? 'color-palette-outline' : 'document-attach-outline'}
                size={18}
                color={isMine ? '#fff' : colors.accent}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.docName, isMine && { color: '#fff' }]} numberOfLines={1}>
                  {att.name}
                </Text>
                <Text style={[styles.docMeta, isMine && { color: 'rgba(255,255,255,0.75)' }]}>
                  {att.mimeType}
                  {att.sizeBytes ? ` · ${formatBytes(att.sizeBytes)}` : ''}
                </Text>
              </View>
            </View>
          ),
        )}

        {message.threadShare ? (
          <Pressable
            onPress={() => onOpenThread?.(message.threadShare!.threadId)}
            style={[styles.shareCard, isMine ? styles.shareCardMine : styles.shareCardOther]}
            accessibilityRole="button"
          >
            <View style={styles.shareTop}>
              <Text style={styles.shareRfq}>{message.threadShare.rfqCode}</Text>
              <StatusBadge status={message.threadShare.status} />
            </View>
            <Text style={styles.shareTitle} numberOfLines={2}>
              {message.threadShare.title}
            </Text>
            <Text style={styles.shareMeta}>
              {message.threadShare.garmentType} · {message.threadShare.qty} pcs ·{' '}
              {formatRupiahCompact(message.threadShare.budget)}
            </Text>
            <View style={styles.shareLinkRow}>
              <Ionicons name="link-outline" size={13} color={colors.accent} />
              <Text style={styles.shareLinkText}>Buka utas konveksi</Text>
            </View>
          </Pressable>
        ) : null}

        <View style={styles.metaRow}>
          <Pressable onPress={onReply} hitSlop={6} accessibilityLabel="Balas pesan">
            <Ionicons
              name="return-up-back-outline"
              size={13}
              color={isMine ? 'rgba(255,255,255,0.7)' : colors.textMuted}
            />
          </Pressable>
          <Text style={[styles.time, isMine && styles.timeMine]}>
            {formatTime(message.createdAt)}
          </Text>
          {isMine ? <StatusIcon status={message.status} /> : null}
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  systemWrap: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 24 },
  systemText: {
    fontSize: 12,
    color: colors.textMuted,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    textAlign: 'center',
  },
  outer: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, marginVertical: 4, alignItems: 'flex-end' },
  outerMine: { justifyContent: 'flex-end' },
  outerOther: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '80%',
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 6,
  },
  bubbleMine: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleOther: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bubbleAction: { borderWidth: 1.5, borderColor: colors.accent },
  senderName: { fontSize: 11, fontWeight: '800', color: colors.accent },
  replyBox: {
    borderLeftWidth: 3,
    paddingLeft: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  replyBoxMine: { borderLeftColor: '#7CE8CC', backgroundColor: 'rgba(255,255,255,0.1)' },
  replyBoxOther: { borderLeftColor: colors.accent, backgroundColor: colors.bg },
  replySender: { fontSize: 11, fontWeight: '700', color: colors.accent },
  replyExcerpt: { fontSize: 12, color: colors.textMuted },
  actionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  actionBadgeText: { fontSize: 11, fontWeight: '800', color: colors.accent },
  body: { fontSize: 14, color: colors.text, lineHeight: 20 },
  bodyMine: { color: colors.onPrimary },
  attImageWrap: { gap: 4 },
  attImage: { width: 210, height: 140, borderRadius: radius.md },
  attCaption: { fontSize: 11, color: colors.textMuted },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: radius.sm,
  },
  docCardMine: { backgroundColor: 'rgba(255,255,255,0.12)' },
  docCardOther: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
  docName: { fontSize: 12, fontWeight: '700', color: colors.text },
  docMeta: { fontSize: 10, color: colors.textMuted },
  shareCard: {
    borderRadius: radius.md,
    padding: 10,
    gap: 4,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shareCardMine: { borderColor: 'rgba(255,255,255,0.25)' },
  shareCardOther: {},
  shareTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  shareRfq: { fontSize: 11, fontWeight: '800', color: colors.accent },
  shareTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
  shareMeta: { fontSize: 11, color: colors.textMuted },
  shareLinkRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  shareLinkText: { fontSize: 11, fontWeight: '700', color: colors.accent },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  time: { fontSize: 10, color: colors.textMuted },
  timeMine: { color: 'rgba(255,255,255,0.75)' },
});
