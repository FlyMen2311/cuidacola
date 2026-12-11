import { type ReactNode, useEffect } from 'react';
import { Pressable, type PressableProps } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

// Every animation here follows the system "reduce motion" setting.

/** Content rises into place; `order` staggers siblings. */
export function Rise({ order = 0, children }: { order?: number; children: ReactNode }) {
  return (
    <Animated.View entering={FadeInDown.delay(order * 80).springify()}>{children}</Animated.View>
  );
}

/** Pictures arrive with a small bounce. */
export function Pop({ order = 0, children }: { order?: number; children: ReactNode }) {
  return <Animated.View entering={ZoomIn.delay(order * 80).springify()}>{children}</Animated.View>;
}

/** A slow bob that keeps an illustration alive. */
export function Float({ delay = 0, children }: { delay?: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  const y = useSharedValue(0);

  useEffect(() => {
    if (!reduced)
      y.value = withDelay(delay, withRepeat(withTiming(-6, { duration: 2000 }), -1, true));
  }, [reduced, delay, y]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** Pressable that gives way under the finger. */
export function PressableScale({ children, ...props }: PressableProps & { className?: string }) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={style}>
      <Pressable
        {...props}
        onPressIn={() => {
          scale.value = withSpring(0.96);
        }}
        onPressOut={() => {
          scale.value = withSpring(1);
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
