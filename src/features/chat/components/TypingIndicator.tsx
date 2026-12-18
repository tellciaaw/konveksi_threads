import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../../../shared/theme';
import type { User } from '../../../types';

export function TypingIndicator({ typingUsers }: { typingUsers: User[] }) {
  if (typingUsers.length === 0) return null;
  const label =
    typingUsers.length === 1
      ? `${typingUsers[0].name} sedang mengetik…`
      : `${typingUsers.length} orang sedang mengetik…`;

  return (
    <View style={styles.wrap}>
      <View style={styles.pill}>
        <View style={styles.dots}>
          <View style={styles.dot} />
          <View style={[styles.dot, { opacity: 0.65 }]} />
          <View style={[styles.dot, { opacity: 0.4 }]} />
        </View>
        <Text style={styles.text}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingVertical: 4, alignItems: 'flex-start' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  dots: { flexDirection: 'row', gap: 3 },
  dot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: colors.accent },
  text: { fontSize: 12, color: colors.textMuted, fontStyle: 'italic' },
});
