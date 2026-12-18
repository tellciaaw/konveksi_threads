import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function LoadingState({ label = 'Memuat data…' }: { label?: string }) {
  return (
    <View style={styles.wrap}>
      <ActivityIndicator size="small" color={colors.text} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
  label: { fontSize: 13, color: colors.textMuted },
});
