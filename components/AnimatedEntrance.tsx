import React, { useEffect, useRef } from 'react';
import { Animated, ViewStyle } from 'react-native';

interface Props {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  style?: ViewStyle;
  direction?: 'up' | 'down' | 'left' | 'right';
}

export function AnimatedEntrance({ children, delay = 0, duration = 500, style, direction = 'up' }: Props) {
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(direction === 'up' || direction === 'down' ? (direction === 'up' ? 30 : -30) : (direction === 'left' ? -30 : 30))).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration, delay, useNativeDriver: true }),
      Animated.spring(slide, { toValue: 0, delay, useNativeDriver: true, speed: 50, bounciness: 4 }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[style, { opacity: fade, transform: [{ translateX: (direction === 'left' || direction === 'right') ? slide : 0 }, { translateY: (direction === 'up' || direction === 'down') ? slide : 0 }] }]}>
      {children}
    </Animated.View>
  );
}
