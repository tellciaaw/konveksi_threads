import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { OfferQuoteStatus, ThreadStatus } from '../../types';
import { colors, radius } from '../theme';

const STATUS_STYLE: Record<ThreadStatus, { fg: string; bg: string; label: string }> = {
  Open: { fg: colors.statusOpen, bg: colors.statusOpenBg, label: 'Open' },
  'In Progress': { fg: colors.statusProgress, bg: colors.statusProgressBg, label: 'In Progress' },
  Completed: { fg: colors.statusDone, bg: colors.statusDoneBg, label: 'Completed' },
};

const QUOTE_STATUS_STYLE: Record<OfferQuoteStatus, { fg: string; bg: string; label: string }> = {
  none: { fg: colors.textMuted, bg: colors.surface, label: 'Konsultasi Awal' },
  pending: { fg: colors.statusOpen, bg: colors.statusOpenBg, label: 'Menunggu Penawaran' },
  quoted: { fg: colors.statusOpen, bg: colors.statusOpenBg, label: 'Penawaran Masuk' },
  revision_requested: { fg: colors.warning, bg: colors.warningSoft, label: 'Minta Revisi' },
  spec_confirmed: { fg: colors.accent, bg: colors.accentSoft, label: 'Spek Terkonfirmasi' },
  deal: { fg: colors.statusDone, bg: colors.statusDoneBg, label: 'Deal Produksi' },
};

export function StatusBadge({ status }: { status: ThreadStatus }) {
  const s = STATUS_STYLE[status];
  return (
    <View style={[styles.status, { backgroundColor: s.bg }]}>
      <Text style={[styles.statusText, { color: s.fg }]}>{s.label}</Text>
    </View>
  );
}

export function OfferStatusBadge({ status }: { status: OfferQuoteStatus }) {
  const s = QUOTE_STATUS_STYLE[status];
  return (
    <View style={[styles.status, { backgroundColor: s.bg }]}>
      <Text style={[styles.statusText, { color: s.fg }]}>{s.label}</Text>
    </View>
  );
}

export function VendorBadge() {
  return (
    <View style={styles.vendor}>
      <Ionicons name="checkmark-circle" size={13} color={colors.accent} />
      <Text style={styles.vendorText}>Vendor</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  status: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  statusText: { fontSize: 11, fontWeight: '700' },
  vendor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  vendorText: { fontSize: 11, fontWeight: '700', color: colors.accent },
});
