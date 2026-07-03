import React from 'react';
import { Pressable, Animated, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';

interface Props {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  haptic?: boolean;
  scale?: number;
  disabled?: boolean;
}

export function PressableScale({ children, onPress, style, haptic = true, scale = 0.97, disabled }: Props) {
  const anim = React.useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(anim, { toValue: scale, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
    if (haptic) Haptics.selectionAsync();
  };

  const onPressOut = () => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 50, bounciness: 4 }).start();
  };

  return (
    <Pressable onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut} disabled={disabled}>
      <Animated.View style={[style, { transform: [{ scale: anim }] }, disabled && { opacity: 0.5 }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
