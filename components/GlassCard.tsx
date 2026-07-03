import React, { useRef } from 'react';
import { StyleSheet, ViewStyle, Pressable, Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { C, Sp } from '@/constants/theme';

interface Props {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  haptic?: boolean;
}

export function GlassCard({ children, style, onPress, haptic = true }: Props) {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    if (!onPress) return;
    if (haptic) Haptics.selectionAsync();
    Animated.spring(scale, { toValue: 0.98, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
  };

  const onPressOut = () => {
    if (!onPress) return;
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
  };

  const content = <Animated.View style={[s.c, style, onPress && { transform: [{ scale }] }]}>{children}</Animated.View>;

  if (onPress) {
    return (
      <Pressable onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut}>
        {content}
      </Pressable>
    );
  }

  return content;
}

const s = StyleSheet.create({
  c: {
    backgroundColor: C.glass.bg,
    borderWidth: 1,
    borderColor: C.glass.border,
    borderRadius: Sp.r.lg,
    padding: Sp.cardPad,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
});
