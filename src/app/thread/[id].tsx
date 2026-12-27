import React, { useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../features/auth/AuthContext';
import { useChat } from '../../features/chat/ChatContext';
import { ReplyComposer } from '../../features/threads/components/ReplyComposer';
import { ReplyItem } from '../../features/threads/components/ReplyItem';
import { UserLine } from '../../features/threads/components/UserLine';
import { useThreads } from '../../features/threads/ThreadsContext';
import { colors, radius } from '../../shared/theme';
import { Avatar, EmptyState, RemoteImage, ScreenHeader, StatusBadge } from '../../shared/ui';
import { deadlineLabel, formatDate, formatRupiah } from '../../shared/utils/format';
import type { Reply, Thread } from '../../types';

type ReplyFilter = 'all' | 'offer' | 'discussion';

export default function ThreadDetailScreen() {
  const { id, focusComposer } = useLocalSearchParams<{ id: string; focusComposer?: string }>();
  const threadId = Array.isArray(id) ? id[0] : id ?? '';
  const { getThread, addReply, toggleThreadLike, toggleReplyLike, selectOffer } = useThreads();
  const { currentUser } = useAuth();
  const { openVendorChat } = useChat();

  const thread = getThread(threadId);
  const listRef = useRef<FlatList<Reply>>(null);
  const [filter, setFilter] = useState<ReplyFilter>('all');

  const replies = useMemo(() => {
    if (!thread) return [];
    return thread.replies.filter((r) => filter === 'all' || r.kind === filter);
  }, [thread, filter]);

  if (!thread) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Utas" onBack={() => router.back()} />
        <EmptyState
          icon="alert-circle-outline"
          title="Utas tidak ditemukan"
          text="Utas mungkin sudah dihapus."
        />
      </View>
    );
  }

  const confirmDeal = (reply: Reply) => {
    if (!reply.offer) return;
    const total = reply.offer.estimatedPrice * thread.qty;
    Alert.alert(
      'Pilih penawaran ini?',
      `${reply.author.name}\n${formatRupiah(reply.offer.estimatedPrice)}/pcs × ${thread.qty} pcs = ${formatRupiah(total)}\nPengerjaan ${reply.offer.leadTimeDays} hari.\n\nStatus utas akan berubah menjadi In Progress.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Deal',
          onPress: async () => {
            const ok = await selectOffer(thread.id, reply.id);
            if (ok) router.push(`/order/${thread.id}`);
          },
        },
      ],
    );
  };

  const handleChatVendor = async (reply: Reply) => {
    const conv = await openVendorChat({
      vendorId: reply.author.id,
      thread,
      offerId: reply.id,
      quotedPricePerPiece: reply.offer?.estimatedPrice,
      leadTimeDays: reply.offer?.leadTimeDays,
    });
    if (conv) router.push(`/chat/${conv.id}`);
  };

  const offers = thread.replies.filter((r) => r.kind === 'offer').length;
  const discussions = thread.replies.length - offers;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <ScreenHeader
        title="Utas"
        subtitle={thread.rfqCode}
        onBack={() => router.back()}
        right={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable
              onPress={() =>
                router.push({ pathname: '/chat/share-thread', params: { threadId: thread.id } })
              }
              hitSlop={8}
              accessibilityLabel="Bagikan utas ke diskusi pribadi"
            >
              <Ionicons name="paper-plane-outline" size={20} color={colors.text} />
            </Pressable>
            <StatusBadge status={thread.status} />
          </View>
        }
      />

      <FlatList
        ref={listRef}
        data={replies}
        keyExtractor={(r) => r.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <View>
            <ThreadBody
              thread={thread}
              meId={currentUser?.id ?? ''}
              onLike={() => toggleThreadLike(thread.id)}
              onOpenOrder={() => router.push(`/order/${thread.id}`)}
              onOpenVendor={(vendorId) => router.push(`/vendor/${vendorId}`)}
            />
            <View style={styles.segment}>
              {(
                [
                  ['all', `Semua (${thread.replies.length})`],
                  ['offer', `Penawaran (${offers})`],
                  ['discussion', `Diskusi (${discussions})`],
                ] as [ReplyFilter, string][]
              ).map(([key, label]) => (
                <Pressable
                  key={key}
                  onPress={() => setFilter(key)}
                  style={[styles.segItem, filter === key && styles.segActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filter === key }}
                >
                  <Text style={[styles.segText, filter === key && styles.segTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="chatbubbles-outline"
            title="Belum ada balasan"
            text="Bagikan saran bahan atau teknik, atau (untuk vendor) kirim penawaran harga."
          />
        }
        renderItem={({ item, index }) => (
          <ReplyItem
            reply={item}
            thread={thread}
            meId={currentUser?.id ?? ''}
            isLast={index === replies.length - 1}
            onLike={() => toggleReplyLike(thread.id, item.id)}
            onDeal={() => confirmDeal(item)}
            onChatVendor={
              item.author.role === 'vendor' && item.author.id !== currentUser?.id
                ? () => handleChatVendor(item)
                : undefined
            }
            onOpenVendor={
              item.author.role === 'vendor'
                ? () => router.push(`/vendor/${item.author.id}`)
                : undefined
            }
          />
        )}
        contentContainerStyle={{ paddingBottom: 16 }}
      />

      {currentUser ? (
        <ReplyComposer
          thread={thread}
          user={currentUser}
          autoFocus={focusComposer === '1'}
          onSubmit={async (input) => {
            const ok = await addReply(thread.id, input);
            if (ok) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 150);
            return ok;
          }}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}

function ThreadBody({
  thread,
  meId,
  onLike,
  onOpenOrder,
  onOpenVendor,
}: {
  thread: Thread;
  meId: string;
  onLike: () => void;
  onOpenOrder: () => void;
  onOpenVendor: (vendorId: string) => void;
}) {
  const { width } = useWindowDimensions();
  const imageWidth = width - 32;
  const liked = thread.likedBy.includes(meId);

  const specs: [string, string][] = [
    ['Jenis pakaian', thread.garmentType],
    ['Jumlah', `${thread.qty} pcs`],
    ['Estimasi budget', formatRupiah(thread.budget)],
    ['Tenggat', `${formatDate(thread.deadline)} (${deadlineLabel(thread.deadline)})`],
  ];

  return (
    <View style={styles.body}>
      <View style={styles.authorRow}>
        <Avatar user={thread.author} size={44} />
        <View style={{ flex: 1 }}>
          <UserLine
            user={thread.author}
            createdAt={thread.createdAt}
            onPressVendor={
              thread.author.role === 'vendor' ? () => onOpenVendor(thread.author.id) : undefined
            }
          />
          <Text style={styles.city}>{thread.author.city}</Text>
        </View>
      </View>

      <Text style={styles.title}>{thread.title}</Text>
      <Text style={styles.desc}>{thread.description}</Text>

      <View style={styles.specGrid}>
        {specs.map(([label, value]) => (
          <View key={label} style={styles.specCell}>
            <Text style={styles.specLabel}>{label}</Text>
            <Text style={styles.specValue}>{value}</Text>
          </View>
        ))}
      </View>

      {thread.tags.length > 0 ? (
        <Text style={styles.tags}>{thread.tags.map((t) => `#${t}`).join('  ')}</Text>
      ) : null}

      {thread.images.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={imageWidth + 8}
          decelerationRate="fast"
          contentContainerStyle={{ gap: 8 }}
        >
          {thread.images.map((uri) => (
            <RemoteImage
              key={uri}
              uri={uri}
              style={{ width: imageWidth, height: imageWidth * 0.65, borderRadius: radius.md }}
            />
          ))}
        </ScrollView>
      ) : null}

      {thread.production ? (
        <Pressable onPress={onOpenOrder} style={styles.orderBanner} accessibilityRole="button">
          <Ionicons name="construct-outline" size={20} color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Text style={styles.orderTitle}>
              {thread.status === 'Completed' ? 'Pesanan selesai' : 'Sedang diproduksi'} oleh{' '}
              {thread.production.vendor.name}
            </Text>
            <Text style={styles.orderSub}>Lihat progres produksi</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.accent} />
        </Pressable>
      ) : null}

      <View style={styles.actions}>
        <Pressable onPress={onLike} hitSlop={8} style={styles.action} accessibilityRole="button">
          <Ionicons
            name={liked ? 'heart' : 'heart-outline'}
            size={22}
            color={liked ? '#E0245E' : colors.text}
          />
          <Text style={styles.actionText}>{thread.likedBy.length} suka</Text>
        </Pressable>
        <View style={styles.action}>
          <Ionicons name="chatbubble-outline" size={20} color={colors.text} />
          <Text style={styles.actionText}>{thread.replies.length} balasan</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 16, gap: 12 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  city: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  title: { fontSize: 21, fontWeight: '800', color: colors.text, lineHeight: 28 },
  desc: { fontSize: 15, color: colors.text, lineHeight: 22 },
  specGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 14,
  },
  specCell: { width: '50%', paddingRight: 8 },
  specLabel: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  specValue: { fontSize: 14, color: colors.text, fontWeight: '700', marginTop: 2 },
  tags: { fontSize: 14, color: colors.accent, fontWeight: '600' },
  orderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    borderRadius: radius.md,
    padding: 12,
  },
  orderTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  orderSub: { fontSize: 12, color: colors.accent, marginTop: 1, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 20, paddingTop: 4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { fontSize: 13, color: colors.text },
  segment: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  segItem: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surface },
  segActive: { backgroundColor: colors.primary },
  segText: { fontSize: 12, fontWeight: '700', color: colors.text },
  segTextActive: { color: colors.onPrimary },
});
