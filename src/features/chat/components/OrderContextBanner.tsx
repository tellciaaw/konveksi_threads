import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../../../shared/theme';
import { OfferStatusBadge } from '../../../shared/ui';
import { formatRupiah } from '../../../shared/utils/format';
import type { VendorOrderContext } from '../../../types';

interface Props {
  context: VendorOrderContext;
  onOpenThread: () => void;
}

export function OrderContextBanner({ context, onOpenThread }: Props) {
  return (
    <Pressable
      onPress={onOpenThread}
      style={({ pressed }) => [styles.banner, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
    >
      <View style={styles.top}>
        <View style={styles.rfqWrap}>
          <Ionicons name="document-text-outline" size={14} color={colors.accent} />
          <Text style={styles.rfq}>{context.rfqCode}</Text>
        </View>
        <OfferStatusBadge status={context.offerStatus} />
      </View>

      <Text style={styles.title} numberOfLines={1}>
        {context.threadTitle}
      </Text>

      <View style={styles.metaRow}>
        <Text style={styles.meta}>
          {context.garmentType} · {context.qty} pcs
          {context.quotedPricePerPiece ? ` · ${formatRupiah(context.quotedPricePerPiece)}/pcs` : ''}
          {context.leadTimeDays ? ` · ${context.leadTimeDays} hr` : ''}
        </Text>
        <Ionicons name="chevron-forward" size={15} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginHorizontal: 12,
    marginTop: 8,
    marginBottom: 4,
    padding: 11,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rfqWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rfq: { fontSize: 12, fontWeight: '800', color: colors.accent },
  title: { fontSize: 13, fontWeight: '700', color: colors.text },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  meta: { fontSize: 12, color: colors.textMuted, flex: 1 },
});
