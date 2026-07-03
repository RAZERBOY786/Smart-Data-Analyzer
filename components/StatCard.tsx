import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, Sp } from '@/constants/theme';
import { GlassCard } from './GlassCard';
import { StatCard as StatCardType } from '@/types';

interface Props { stat: StatCardType; compact?: boolean; }

export function StatCard({ stat, compact }: Props) {
  const cc = stat.changeType === 'positive' ? C.accent.green : stat.changeType === 'negative' ? C.accent.red : C.text.secondary;
  return (
    <GlassCard style={compact ? { padding: Sp.md } : undefined}>
      <View style={s.header}>
        <Text style={s.label}>{stat.label}</Text>
        {stat.icon && <View style={s.iconBox}><Ionicons name={stat.icon as any} size={16} color={C.primary.light} /></View>}
      </View>
      <Text style={s.value}>{stat.value}</Text>
      {stat.change && (
        <View style={s.changeRow}>
          <Ionicons name={stat.changeType === 'positive' ? 'trending-up' : stat.changeType === 'negative' ? 'trending-down' : 'remove'} size={14} color={cc} />
          <Text style={[s.change, { color: cc }]}>{stat.change}</Text>
        </View>
      )}
    </GlassCard>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Sp.sm },
  label: { fontSize: Sp.f.sm, color: C.text.secondary, fontWeight: Sp.w.med },
  iconBox: { width: 28, height: 28, borderRadius: Sp.r.sm, backgroundColor: C.primary.glow, alignItems: 'center', justifyContent: 'center' },
  value: { fontSize: Sp.f.xxl, fontWeight: Sp.w.bold, color: C.text.primary, marginBottom: Sp.xs },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  change: { fontSize: Sp.f.xs, fontWeight: Sp.w.med },
});
