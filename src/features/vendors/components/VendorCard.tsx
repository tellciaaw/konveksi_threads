import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../../../shared/theme';
import { Avatar, VendorBadge } from '../../../shared/ui';
import type { VendorSummary } from '../../../types';

interface Props {
  vendor: VendorSummary;
  onOpenDetail: () => void;
  onChat?: () => void;
}

export function VendorCard({ vendor, onOpenDetail, onChat }: Props) {
  const { user, profile } = vendor;
  return (
    <Pressable
      onPress={onOpenDetail}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.surfaceAlt }]}
      accessibilityRole="button"
    >
      <View style={styles.top}>
        <Avatar user={user} size={44} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {user.name}
            </Text>
            {user.verified ? <VendorBadge /> : null}
          </View>
          <Text style={styles.meta}>
            {user.city} · ★ {profile.rating.toFixed(1)} · {profile.completedOrdersCount} pesanan
          </Text>
        </View>
      </View>

      {user.bio ? (
        <Text style={styles.bio} numberOfLines={2}>
          {user.bio}
        </Text>
      ) : null}

      <View style={styles.tags}>
        {profile.specialties.map((s) => (
          <View key={s} style={styles.tag}>
            <Text style={styles.tagText}>{s}</Text>
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={styles.stat}>
          Min. {profile.minOrderQty} pcs · Respon {profile.responseTimeLabel}
        </Text>
        {onChat ? (
          <Pressable
            onPress={onChat}
            style={styles.chatBtn}
            hitSlop={6}
            accessibilityRole="button"
          >
            <Ionicons name="chatbubbles-outline" size={14} color={colors.accent} />
            <Text style={styles.chatBtnText}>Chat</Text>
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: 14,
    gap: 10,
    backgroundColor: colors.bg,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 15, fontWeight: '800', color: colors.text, flexShrink: 1 },
  meta: { fontSize: 12, color: colors.textMuted },
  bio: { fontSize: 13, color: colors.text, lineHeight: 19 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  tagText: { fontSize: 11, fontWeight: '600', color: colors.text },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  stat: { fontSize: 12, color: colors.textMuted, flex: 1 },
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  chatBtnText: { fontSize: 12, fontWeight: '700', color: colors.accent },
});
