import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../../../shared/theme';
import type { QuickActionType } from '../../../types';

interface Props {
  disabled?: boolean;
  onTrigger: (action: QuickActionType) => void;
}

export function QuickActionsBar({ disabled, onTrigger }: Props) {
  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        <Pressable
          onPress={() => onTrigger('request_revision')}
          disabled={disabled}
          style={({ pressed }) => [styles.btn, styles.btnWarn, (pressed || disabled) && { opacity: 0.6 }]}
          accessibilityRole="button"
        >
          <Ionicons name="create-outline" size={14} color={colors.warning} />
          <Text style={styles.textWarn}>Minta Revisi</Text>
        </Pressable>

        <Pressable
          onPress={() => onTrigger('confirm_spec')}
          disabled={disabled}
          style={({ pressed }) => [styles.btn, styles.btnAccent, (pressed || disabled) && { opacity: 0.6 }]}
          accessibilityRole="button"
        >
          <Ionicons name="checkmark-circle-outline" size={14} color={colors.accent} />
          <Text style={styles.textAccent}>Konfirmasi Spesifikasi</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  row: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  btnWarn: { backgroundColor: colors.warningSoft, borderColor: '#F3D4A5' },
  btnAccent: { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder },
  textWarn: { fontSize: 12, fontWeight: '700', color: colors.warning },
  textAccent: { fontSize: 12, fontWeight: '700', color: colors.accent },
});
