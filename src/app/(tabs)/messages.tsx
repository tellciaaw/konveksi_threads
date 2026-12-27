import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../features/auth/AuthContext';
import { useChat } from '../../features/chat/ChatContext';
import { ConversationListItem } from '../../features/chat/components/ConversationListItem';
import { colors, radius } from '../../shared/theme';
import { EmptyState, LoadingState, ScreenHeader } from '../../shared/ui';
import { sanitizeSearchQuery } from '../../shared/utils/sanitize';
import type { ConversationInboxTab } from '../../types';

export default function MessagesInboxScreen() {
  const { currentUser, users } = useAuth();
  const {
    conversations,
    loading,
    error,
    vendorUnreadCount,
    privateUnreadCount,
    refreshConversations,
  } = useChat();

  const [tab, setTab] = useState<ConversationInboxTab>('vendor');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshConversations();
    } finally {
      setRefreshing(false);
    }
  };

  const filtered = useMemo(() => {
    const q = sanitizeSearchQuery(search).toLowerCase();
    return conversations.filter((conv) => {
      const inTab =
        tab === 'vendor' ? conv.scope === 'vendor_direct' : conv.scope !== 'vendor_direct';
      if (!inTab) return false;
      if (!q) return true;

      const participantNames = conv.participantIds
        .map((id) => users.find((u) => u.id === id)?.name ?? '')
        .join(' ')
        .toLowerCase();
      const title = (conv.title ?? '').toLowerCase();
      const rfq = (conv.orderContext?.rfqCode ?? '').toLowerCase();
      const threadTitle = (conv.orderContext?.threadTitle ?? '').toLowerCase();
      const lastBody = (conv.lastMessage?.body ?? '').toLowerCase();

      return (
        participantNames.includes(q) ||
        title.includes(q) ||
        rfq.includes(q) ||
        threadTitle.includes(q) ||
        lastBody.includes(q)
      );
    });
  }, [conversations, tab, search, users]);

  const handleHeaderAction = () => {
    if (tab === 'private') {
      router.push('/chat/new-private');
    } else {
      router.push('/(tabs)');
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Pesan"
        subtitle={tab === 'vendor' ? 'Chat langsung dengan vendor & RFQ' : 'Diskusi pribadi & grup'}
        right={
          tab === 'private' ? (
            <Pressable
              onPress={handleHeaderAction}
              style={styles.newBtn}
              accessibilityRole="button"
            >
              <Ionicons name="add" size={16} color={colors.onPrimary} />
              <Text style={styles.newBtnText}>Baru</Text>
            </Pressable>
          ) : null
        }
      />

      <View style={styles.tabs}>
        <Pressable
          onPress={() => setTab('vendor')}
          style={[styles.tabBtn, tab === 'vendor' && styles.tabBtnActive]}
          accessibilityRole="button"
          accessibilityState={{ selected: tab === 'vendor' }}
        >
          <Ionicons
            name="storefront-outline"
            size={15}
            color={tab === 'vendor' ? colors.onPrimary : colors.text}
          />
          <Text style={[styles.tabText, tab === 'vendor' && styles.tabTextActive]}>
            Vendor{vendorUnreadCount > 0 ? ` (${vendorUnreadCount})` : ''}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setTab('private')}
          style={[styles.tabBtn, tab === 'private' && styles.tabBtnActive]}
          accessibilityRole="button"
          accessibilityState={{ selected: tab === 'private' }}
        >
          <Ionicons
            name="lock-closed-outline"
            size={15}
            color={tab === 'private' ? colors.onPrimary : colors.text}
          />
          <Text style={[styles.tabText, tab === 'private' && styles.tabTextActive]}>
            Pribadi{privateUnreadCount > 0 ? ` (${privateUnreadCount})` : ''}
          </Text>
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={
            tab === 'vendor'
              ? 'Cari nama vendor, kode RFQ, atau isi pesan…'
              : 'Cari teman, nama grup, atau isi pesan…'
          }
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
          maxLength={80}
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <LoadingState label="Memuat percakapan…" />
      ) : error && conversations.length === 0 ? (
        <EmptyState
          icon="alert-circle-outline"
          title="Gagal memuat pesan"
          text={error}
          actionLabel="Coba Lagi"
          onAction={onRefresh}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(c) => c.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={
            <EmptyState
              icon={tab === 'vendor' ? 'storefront-outline' : 'chatbubbles-outline'}
              title={
                search
                  ? 'Percakapan tidak ditemukan'
                  : tab === 'vendor'
                    ? 'Belum ada chat vendor'
                    : 'Belum ada diskusi pribadi'
              }
              text={
                search
                  ? 'Coba kata kunci lain seperti nama vendor atau kode RFQ.'
                  : tab === 'vendor'
                    ? 'Buka halaman detail vendor atau penawaran di utas untuk mulai chat langsung.'
                    : 'Buat diskusi 1-on-1 atau grup privat kecil bersama anggota komunitas.'
              }
              actionLabel={tab === 'private' && !search ? 'Buat Diskusi Pribadi' : undefined}
              onAction={tab === 'private' && !search ? () => router.push('/chat/new-private') : undefined}
            />
          }
          renderItem={({ item }) => (
            <ConversationListItem
              conversation={item}
              meId={currentUser?.id ?? ''}
              users={users}
              onPress={() => router.push(`/chat/${item.id}`)}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  newBtnText: { color: colors.onPrimary, fontSize: 12, fontWeight: '700' },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 13, fontWeight: '700', color: colors.text },
  tabTextActive: { color: colors.onPrimary },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.text, paddingVertical: 10 },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 74 },
});
