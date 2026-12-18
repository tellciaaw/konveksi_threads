import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../shared/theme';
import { timeAgo } from '../../../shared/utils/format';
import type { Production } from '../../../types';
import { PRODUCTION_STAGES } from '../../../types';

/** Stepper vertikal tahapan produksi + catatan terakhir tiap tahap. */
export function ProductionStepper({ production }: { production: Production }) {
  const finished = production.stageIndex >= PRODUCTION_STAGES.length - 1;

  return (
    <View>
      {PRODUCTION_STAGES.map((stage, i) => {
        const done = i < production.stageIndex || finished;
        const current = i === production.stageIndex && !finished;
        const update = [...production.updates].reverse().find((u) => u.stage === stage);
        const last = i === PRODUCTION_STAGES.length - 1;

        return (
          <View key={stage} style={styles.row}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  done && styles.dotDone,
                  current && styles.dotCurrent,
                ]}
              >
                {done ? (
                  <Ionicons name="checkmark" size={14} color="#fff" />
                ) : current ? (
                  <View style={styles.dotInner} />
                ) : null}
              </View>
              {!last ? <View style={[styles.rail2, done && styles.rail2Done]} /> : null}
            </View>

            <View style={styles.content}>
              <Text style={[styles.stage, !done && !current && styles.stagePending]}>
                {stage}
                {current ? '  · sedang berjalan' : ''}
              </Text>
              {update ? (
                <>
                  <Text style={styles.note}>{update.note}</Text>
                  <Text style={styles.time}>{timeAgo(update.createdAt)} lalu</Text>
                </>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  rail: { alignItems: 'center' },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: colors.accent, borderColor: colors.accent },
  dotCurrent: { borderColor: colors.accent },
  dotInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
  rail2: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 2 },
  rail2Done: { backgroundColor: colors.accent },
  content: { flex: 1, paddingBottom: 20, gap: 2 },
  stage: { fontSize: 15, fontWeight: '700', color: colors.text },
  stagePending: { color: colors.textMuted, fontWeight: '600' },
  note: { fontSize: 13, color: colors.text, lineHeight: 18 },
  time: { fontSize: 12, color: colors.textMuted },
});
