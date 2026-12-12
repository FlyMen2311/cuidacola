import * as Haptics from 'expo-haptics';
import { type ReactNode, useEffect } from 'react';
import { Platform, Pressable, type PressableProps, View } from 'react-native';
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

/**
 * The web export is rendered on the server, and an element with an entrance animation is sent hidden
 * until JavaScript runs: on a slow phone the headline would not be there for seconds. So whatever is
 * on the page when it first renders is shown at once, and entrances play only for what appears after
 * (a screen you navigate to, a list that finishes loading). Native has no server render: always plays.
 */
let firstPaint = Platform.OS === 'web';
/** Called once the first render has been hydrated. */
export function endFirstPaint(): void {
  firstPaint = false;
}
/** `entering` for an element that is mounting now: nothing while the first paint is still going. */
export function entrance<T>(animation: T): T | undefined {
  return firstPaint ? undefined : animation;
}

/** Content rises into place; `order` staggers siblings. */
export function Rise({ order = 0, children }: { order?: number; children: ReactNode }) {
  return (
    <Animated.View entering={entrance(FadeInDown.delay(order * 80).springify())}>
      {children}
    </Animated.View>
  );
}

/** Pictures arrive with a small bounce. */
export function Pop({ order = 0, children }: { order?: number; children: ReactNode }) {
  return (
    <Animated.View entering={entrance(ZoomIn.delay(order * 80).springify())}>
      {children}
    </Animated.View>
  );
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

/** What the mouse and the keyboard see (spec 014): a hand over it and a ring while it has focus. */
const WEB_STATES =
  'cursor-pointer outline-offset-2 focus-visible:outline-2 focus-visible:outline-forest';

/** Pressable that gives way under the finger, with a light tap you can feel on a phone. */
export function PressableScale({
  children,
  className,
  ...props
}: PressableProps & { className?: string }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={style}>
      <Pressable
        {...props}
        className={Platform.OS === 'web' ? `${className ?? ''} ${WEB_STATES}` : className}
        onPressIn={(event) => {
          if (!reduced) scale.value = withSpring(0.96);
          if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          props.onPressIn?.(event);
        }}
        onPressOut={(event) => {
          scale.value = withSpring(1);
          props.onPressOut?.(event);
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

/** A grey shape that breathes while the real content loads, instead of an empty screen. */
export function Skeleton({ className = '' }: { className?: string }) {
  const reduced = useReducedMotion();
  const level = useSharedValue(reduced ? 0.7 : 0.45);

  useEffect(() => {
    if (!reduced) level.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
  }, [reduced, level]);

  const style = useAnimatedStyle(() => ({ opacity: level.value }));
  return (
    <Animated.View style={style}>
      <View className={`rounded-control bg-mist ${className}`} />
    </Animated.View>
  );
}
