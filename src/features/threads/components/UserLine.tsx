import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../../shared/theme';
import { VendorBadge } from '../../../shared/ui';
import { timeAgo } from '../../../shared/utils/format';
import type { User } from '../../../types';

export function UserLine({
  user,
  createdAt,
  onPressVendor,
}: {
  user: User;
  createdAt?: string;
  onPressVendor?: () => void;
}) {
  const isVendor = user.role === 'vendor' && user.verified;
  const content = (
    <View style={styles.row}>
      <Text style={styles.name} numberOfLines={1}>
        {user.name}
      </Text>
      {isVendor ? <VendorBadge /> : null}
      <Text style={styles.meta} numberOfLines={1}>
        @{user.handle}
        {createdAt ? ` · ${timeAgo(createdAt)}` : ''}
      </Text>
    </View>
  );

  if (onPressVendor && user.role === 'vendor') {
    return (
      <Pressable onPress={onPressVendor} hitSlop={4} accessibilityRole="button">
        {content}
      </Pressable>
    );
  }
  return content;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text, flexShrink: 1 },
  meta: { fontSize: 13, color: colors.textMuted, flexShrink: 1 },
});
