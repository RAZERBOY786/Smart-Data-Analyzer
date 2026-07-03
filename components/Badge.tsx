import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { C, Sp } from '@/constants/theme';

interface Props {
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple';
}

const bc: Record<string, { bg: string; text: string }> = {
  default: { bg: C.bg.card, text: C.text.secondary },
  success: { bg: 'rgba(34,197,94,0.15)', text: C.accent.green },
  warning: { bg: 'rgba(245,158,11,0.15)', text: C.accent.yellow },
  danger: { bg: 'rgba(239,68,68,0.15)', text: C.accent.red },
  info: { bg: C.primary.glow, text: C.primary.light },
  purple: { bg: 'rgba(139,92,246,0.15)', text: C.accent.purple },
};

export function Badge({ label, variant = 'default' }: Props) {
  const c = bc[variant] || bc.default;
  return (
    <View style={[s.c, { backgroundColor: c.bg }]}>
      <Text style={[s.t, { color: c.text }]}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  c: { paddingHorizontal: Sp.sm, paddingVertical: 3, borderRadius: Sp.r.full, alignSelf: 'flex-start' },
  t: { fontSize: Sp.f.xs, fontWeight: Sp.w.semi, textTransform: 'uppercase', letterSpacing: 0.5 },
});
