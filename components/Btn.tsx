import React, { useRef } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, ViewStyle, Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { C, Sp } from '@/constants/theme';

interface Props {
  title: string;
  onPress: () => void;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  fullWidth?: boolean;
}

export function Btn({ title, onPress, size = 'md', loading, disabled, icon, style, fullWidth }: Props) {
  const scale = useRef(new Animated.Value(1)).current;

  const pad = size === 'sm'
    ? { paddingVertical: Sp.sm, paddingHorizontal: Sp.md }
    : size === 'lg'
    ? { paddingVertical: 18, paddingHorizontal: Sp.xl }
    : { paddingVertical: Sp.md, paddingHorizontal: Sp.lg };
  const fontSize = size === 'sm' ? Sp.f.sm : size === 'lg' ? Sp.f.lg : Sp.f.base;

  const onPressIn = () => {
    Haptics.selectionAsync();
    Animated.spring(scale, { toValue: 0.95, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
  };

  return (
    <TouchableOpacity onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut} disabled={disabled || loading} activeOpacity={0.8} style={[fullWidth && { width: '100%' }, style]}>
      <Animated.View style={[s.container, pad, disabled && { opacity: 0.5 }, { transform: [{ scale }] }]}>
        {loading ? <ActivityIndicator color="#fff" /> : <>{icon}<Text style={[s.text, { fontSize }]}>{title}</Text></>}
      </Animated.View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: Sp.r.md, backgroundColor: C.primary.main, gap: Sp.sm },
  text: { fontWeight: Sp.w.semi, color: '#fff' },
});
