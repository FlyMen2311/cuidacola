import * as Haptics from 'expo-haptics';
import { type ReactNode, type Ref, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Platform, Pressable, type PressableProps, View, type ViewInstance } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { endEarlyPresses } from '../hooks/early-presses';
import { onSpace } from './ui/space-key';

/**
 * The spring of what moves on its own: in place within 400 ms (spec 027). The mass is said because Reanimated's own went
 * from 1 to 4, which turns the same numbers into a long wobble.
 */
export const SPRING = { mass: 1, stiffness: 400, damping: 30 };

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
  endEarlyPresses();
}
/** `entering` for an element that is mounting now: nothing while the first paint is still going. */
export function entrance<T>(animation: T): T | undefined {
  return firstPaint ? undefined : animation;
}

const never = () => () => {};

/**
 * `entrance`, decided once, when the element mounts. What came with the page from the server is left
 * where it is: a part of the page can be hydrated after `endFirstPaint`, and only React knows, by
 * rendering it first as the server did. Asked again later, it would be taken away and brought back.
 */
function useEntrance<T>(animation: T): T | undefined {
  const inBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const [entering] = useState(() => (inBrowser ? entrance(animation) : undefined));
  return entering;
}

/** Content rises into place; `order` staggers siblings. */
export function Rise({
  order = 0,
  className,
  children,
}: {
  order?: number;
  /** For the box that rises, such as `lg:flex-1` to fill a cell of a grid. */
  className?: string;
  children: ReactNode;
}) {
  const entering = useEntrance(FadeInDown.delay(order * 80).springify());
  return (
    <Animated.View entering={entering} className={className}>
      {children}
    </Animated.View>
  );
}

/** Pictures arrive with a small bounce. */
export function Pop({ order = 0, children }: { order?: number; children: ReactNode }) {
  const entering = useEntrance(ZoomIn.delay(order * 80).springify());
  return <Animated.View entering={entering}>{children}</Animated.View>;
}

/**
 * A small jump of what has just been chosen (spec 027): when `value` changes, never when it first appears
 * and not when it is switched off.
 */
export function Bounce({ value, children }: { value: unknown; children: ReactNode }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const was = useRef(value);
  useEffect(() => {
    if (was.current === value) return;
    was.current = value;
    if (reduced || value === false) return;
    scale.value = withSequence(
      withTiming(1.2, { duration: 140 }),
      withTiming(1, { duration: 220, easing: Easing.out(Easing.back(2)) }),
    );
  }, [value, reduced, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/**
 * A figure that replaces another comes in from below (spec 027). What is shown is always the final figure:
 * nothing counts up through amounts that were never true.
 */
export function Arrive({ value, children }: { value: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View key={value} entering={reduced ? undefined : entrance(FadeInDown.duration(250))}>
      {children}
    </Animated.View>
  );
}

/** What is no longer needed fades out instead of vanishing. */
export function FadeAway({ className, children }: { className?: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View exiting={reduced ? undefined : FadeOut.duration(200)} className={className}>
      {children}
    </Animated.View>
  );
}

/** How long a change takes: enough to see what became of it, not enough to wait for it. */
export const CHANGE = 220;

/** A style that goes from one value to the next instead of jumping. */
export function useGradual(property: 'transform' | 'backgroundColor') {
  const reduced = useReducedMotion();
  return {
    transitionProperty: property,
    transitionDuration: reduced ? 0 : CHANGE,
    transitionTimingFunction: 'ease-out',
  } as const;
}

/**
 * What a switch or a line opens grows into its place, and what is under it goes down with it. What
 * is open from the start is simply there.
 *
 * The content is out of the flow, so that a phone measures its whole height while the box is closed.
 */
/**
 * How the box cuts what does not fit yet. In a browser `hidden` can still be scrolled: pressing a button
 * that the box hides gives it the focus, the browser scrolls the box to show it, and the release lands
 * on something else, so the press is lost. `clip` cuts the same and cannot be scrolled.
 */
const CUT = (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden';

export function Unfold({ open, children }: { open: boolean; children: ReactNode }) {
  const [was, setWas] = useState(open);
  const [moving, setMoving] = useState(false);
  // Until it is first used it is an ordinary box, which needs no measuring.
  const [used, setUsed] = useState(false);
  const height = useSharedValue(0);
  const full = useRef(0);
  if (open !== was) {
    setWas(open);
    setMoving(true);
    setUsed(true);
  }

  useEffect(() => {
    if (!moving) return;
    height.value = withTiming(open ? full.current : 0, { duration: CHANGE });
    const done = setTimeout(() => {
      setMoving(false);
      if (!open) full.current = 0;
    }, CHANGE + 40);
    return () => clearTimeout(done);
  }, [moving, open, height]);

  const box = useAnimatedStyle(() => ({ height: height.value }));
  if (!open && !moving) return null;
  return (
    <Animated.View
      // On its way out it is no longer there for anyone who cannot see it.
      aria-hidden={!open}
      pointerEvents={open ? 'auto' : 'none'}
      // Once open nothing is cut: the ring of the focus goes a little outside.
      style={used ? [box, { overflow: moving ? CUT : 'visible' }] : undefined}
    >
      <View
        className={used ? 'absolute inset-x-0 top-0' : ''}
        onLayout={({ nativeEvent }) => {
          full.current = nativeEvent.layout.height;
          if (!open) return;
          height.value = used ? withTiming(full.current, { duration: CHANGE }) : full.current;
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
}

/** One of a list that can change its order: it goes to its new place in sight of everybody. */
export function Movable({ className, children }: { className?: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View
      layout={reduced ? undefined : LinearTransition.duration(CHANGE)}
      className={className}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Comes up from below, as a drawer does. By hand: in a browser, `entering` shows it in its place for a
 * moment before it starts, which is seen as a blink.
 */
export function SlideUp({
  from,
  className,
  children,
}: {
  /** How far below it starts. */
  from: number;
  className?: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const below = useSharedValue(reduced ? 0 : from);
  useEffect(() => {
    below.value = withTiming(0, { duration: CHANGE + 40, easing: Easing.out(Easing.cubic) });
  }, [below]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: below.value }] }));
  return (
    <Animated.View pointerEvents="box-none" style={style} className={className}>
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
  'cursor-pointer transition-colors duration-150 motion-reduce:transition-none outline-offset-2 focus-visible:outline-2 focus-visible:outline-forest';

/** What is chosen rather than done: on the web the space bar works it too. */
const CHOICES = new Set(['radio', 'checkbox', 'switch', 'tab']);

/** Pressable that gives way under the finger, with a light tap you can feel on a phone. */
export function PressableScale({
  children,
  className,
  wrapperClassName,
  ...props
}: PressableProps & {
  ref?: Ref<ViewInstance>;
  className?: string;
  /** For the box that scales around it, such as `lg:flex-1` to fill a cell of a grid. */
  wrapperClassName?: string;
}) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View
      style={style}
      className={wrapperClassName}
      onKeyDown={
        CHOICES.has(String(props.accessibilityRole ?? props.role)) && !props.disabled
          ? onSpace(() => props.onPress?.(undefined as never))
          : undefined
      }
    >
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
