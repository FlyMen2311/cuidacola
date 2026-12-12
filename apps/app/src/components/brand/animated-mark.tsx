import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useThemeColor } from '../../hooks/use-theme-color';
import { Text } from '../ui/text';
import { TAIL_PATH, TIP_PATH } from './mark';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Length of the outline of TAIL_PATH, measured once, so the stroke ends exactly where it starts.
const OUTLINE = 269;

/**
 * The logo coming to life: the tail is drawn in one stroke, fills with colour and then wags.
 * It is the same artwork as `Logo` (shared paths), only moving. With "reduce motion" it is
 * simply there.
 */
export function AnimatedMark({ size = 112 }: { size?: number }) {
  const reduced = useReducedMotion();
  const sun = useThemeColor('sun');
  const coral = useThemeColor('coral');
  const draw = useSharedValue(reduced ? 1 : 0);
  const fill = useSharedValue(reduced ? 1 : 0);
  const tip = useSharedValue(reduced ? 1 : 0);
  const wag = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    draw.value = withTiming(1, { duration: 1000, easing: Easing.out(Easing.cubic) });
    fill.value = withDelay(750, withTiming(1, { duration: 450 }));
    tip.value = withDelay(1050, withTiming(1, { duration: 300 }));
    wag.value = withDelay(
      1700,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 520, easing: Easing.inOut(Easing.sin) }),
          withTiming(-1, { duration: 520, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        true,
      ),
    );
  }, [reduced, draw, fill, tip, wag]);

  const stroke = useAnimatedProps(() => ({ strokeDashoffset: OUTLINE * (1 - draw.value) }));
  const body = useAnimatedProps(() => ({ fillOpacity: fill.value }));
  const point = useAnimatedProps(() => ({ fillOpacity: tip.value }));
  // The tail wags from its base, like a real one.
  const sway = useAnimatedStyle(() => ({
    transformOrigin: '80% 85%',
    transform: [{ rotate: `${wag.value * 5}deg` }],
  }));

  return (
    <Animated.View style={sway} accessible aria-label="Cuidacola" role="img">
      <Svg width={size} height={size} viewBox="14 14 72 72" aria-hidden>
        <AnimatedPath d={TAIL_PATH} fill={sun} animatedProps={body} />
        <AnimatedPath
          d={TAIL_PATH}
          fill="none"
          stroke={sun}
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeDasharray={`${OUTLINE} ${OUTLINE}`}
          animatedProps={stroke}
        />
        <AnimatedPath d={TIP_PATH} fill={coral} animatedProps={point} />
      </Svg>
    </Animated.View>
  );
}

/** Mark and name together, for the dark welcome area. */
export function AnimatedLogo({ size = 44 }: { size?: number }) {
  return (
    <View className="flex-row items-center gap-3">
      <AnimatedMark size={size} />
      <Text className="font-heading text-2xl text-sun-light">Cuidacola</Text>
    </View>
  );
}
