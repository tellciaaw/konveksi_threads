import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../../../shared/theme';
import { Avatar } from '../../../shared/ui';
import { formatRupiah } from '../../../shared/utils/format';
import type { Reply, Thread } from '../../../types';
import { UserLine } from './UserLine';

interface Props {
  reply: Reply;
  thread: Thread;
  meId: string;
  isLast: boolean;
  onLike: () => void;
  onDeal: () => void;
  onChatVendor?: () => void;
  onOpenVendor?: () => void;
}

export function ReplyItem({
  reply,
  thread,
  meId,
  isLast,
  onLike,
  onDeal,
  onChatVendor,
  onOpenVendor,
}: Props) {
  const liked = reply.likedBy.includes(meId);
  const isOffer = reply.kind === 'offer' && !!reply.offer;
  const selected = thread.production?.replyId === reply.id;
  const canDeal = isOffer && thread.status === 'Open' && thread.author.id === meId;
  const canChatVendor = reply.author.role === 'vendor' && reply.author.id !== meId && !!onChatVendor;

  const total = reply.offer ? reply.offer.estimatedPrice * thread.qty : 0;
  const diff = total - thread.budget;

  return (
    <View style={styles.row}>
      <View style={styles.left}>
        <Pressable onPress={onOpenVendor} disabled={!onOpenVendor || reply.author.role !== 'vendor'}>
          <Avatar user={reply.author} size={34} />
        </Pressable>
        {!isLast ? <View style={styles.line} /> : null}
      </View>

      <View style={styles.body}>
        <UserLine
          user={reply.author}
          createdAt={reply.createdAt}
          onPressVendor={onOpenVendor}
        />
        <Text style={styles.text}>{reply.body}</Text>

        {isOffer && reply.offer ? (
          <View style={[styles.offer, selected && styles.offerSelected]}>
            <View style={styles.offerHead}>
              <Ionicons name="pricetag" size={15} color={colors.accent} />
              <Text style={styles.offerTitle}>Penawaran vendor</Text>
              {selected ? (
                <View style={styles.picked}>
                  <Ionicons name="checkmark" size={12} color="#fff" />
                  <Text style={styles.pickedText}>Dipilih</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.offerGrid}>
              <View style={styles.cell}>
                <Text style={styles.cellLabel}>Harga / pcs</Text>
                <Text style={styles.cellValue}>{formatRupiah(reply.offer.estimatedPrice)}</Text>
              </View>
              <View style={styles.cell}>
                <Text style={styles.cellLabel}>Total ({thread.qty} pcs)</Text>
                <Text style={styles.cellValue}>{formatRupiah(total)}</Text>
              </View>
              <View style={styles.cell}>
                <Text style={styles.cellLabel}>Waktu pengerjaan</Text>
                <Text style={styles.cellValue}>{reply.offer.leadTimeDays} hari</Text>
              </View>
              <View style={styles.cell}>
                <Text style={styles.cellLabel}>Vs budget</Text>
                <Text style={[styles.cellValue, { color: diff <= 0 ? colors.accent : colors.danger }]}>
                  {diff === 0 ? 'Pas' : `${diff < 0 ? '−' : '+'}${formatRupiah(Math.abs(diff))}`}
                </Text>
              </View>
            </View>

            {reply.offer.productionNotes ? (
              <Text style={styles.notes}>
                <Text style={styles.notesLabel}>Catatan produksi: </Text>
                {reply.offer.productionNotes}
              </Text>
            ) : null}

            <View style={styles.offerActions}>
              {canChatVendor ? (
                <Pressable
                  onPress={onChatVendor}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.chatBtn, pressed && { opacity: 0.8 }]}
                >
                  <Ionicons name="chatbubbles-outline" size={15} color={colors.accent} />
                  <Text style={styles.chatBtnText}>Tanya Vendor</Text>
                </Pressable>
              ) : null}
              {canDeal ? (
                <Pressable
                  onPress={onDeal}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.dealBtn, pressed && { opacity: 0.85 }]}
                >
                  <Ionicons name="checkmark-done-outline" size={16} color={colors.onPrimary} />
                  <Text style={styles.dealText}>Deal / Pilih</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        <Pressable onPress={onLike} hitSlop={8} style={styles.like} accessibilityRole="button">
          <Ionicons
            name={liked ? 'heart' : 'heart-outline'}
            size={18}
            color={liked ? '#E0245E' : colors.textMuted}
          />
          {reply.likedBy.length > 0 ? <Text style={styles.likeText}>{reply.likedBy.length}</Text> : null}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 12 },
  left: { alignItems: 'center' },
  line: { flex: 1, width: 2, backgroundColor: colors.border, borderRadius: 1, marginTop: 6 },
  body: { flex: 1, gap: 6, paddingBottom: 12 },
  text: { fontSize: 14, color: colors.text, lineHeight: 20 },
  offer: {
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    borderRadius: radius.md,
    padding: 12,
    gap: 10,
    marginTop: 4,
  },
  offerSelected: { borderColor: colors.accent, borderWidth: 2 },
  offerHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  offerTitle: { fontSize: 13, fontWeight: '800', color: colors.accent, flex: 1 },
  picked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  pickedText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  offerGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 },
  cell: { width: '50%' },
  cellLabel: { fontSize: 11, color: colors.textMuted },
  cellValue: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 1 },
  notes: { fontSize: 13, color: colors.text, lineHeight: 18 },
  notesLabel: { fontWeight: '700' },
  offerActions: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chatBtn: {
    flex: 1,
    minWidth: 120,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  chatBtnText: { color: colors.accent, fontWeight: '700', fontSize: 13 },
  dealBtn: {
    flex: 1,
    minWidth: 130,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  dealText: { color: colors.onPrimary, fontWeight: '700', fontSize: 13 },
  like: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', marginTop: 2 },
  likeText: { fontSize: 12, color: colors.textMuted },
});
