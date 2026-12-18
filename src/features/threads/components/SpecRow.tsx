import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../../../shared/theme';
import { deadlineLabel, formatRupiahCompact } from '../../../shared/utils/format';
import type { Thread } from '../../../types';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function Item({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.item}>
      <Ionicons name={icon} size={14} color={colors.textMuted} />
      <Text style={styles.text} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

/** Ringkasan spesifikasi singkat untuk kartu feed. */
export function SpecRow({ thread }: { thread: Thread }) {
  return (
    <View style={styles.box}>
      <Item icon="shirt-outline" text={thread.garmentType} />
      <Item icon="layers-outline" text={`${thread.qty} pcs`} />
      <Item icon="cash-outline" text={formatRupiahCompact(thread.budget)} />
      <Item icon="calendar-outline" text={deadlineLabel(thread.deadline)} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 14,
    rowGap: 6,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  text: { fontSize: 13, color: colors.text, fontWeight: '500' },
});
