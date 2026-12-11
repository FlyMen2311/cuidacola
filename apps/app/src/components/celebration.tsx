import * as Haptics from 'expo-haptics';
import Check from 'lucide-react-native/icons/check';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useThemeColor } from '../hooks/use-theme-color';
import { Text } from './ui/text';

const colors = ['bg-sun', 'bg-coral', 'bg-forest', 'bg-sun-light'] as const;
const PIECES = 14;
const pieces = Array.from({ length: PIECES }, (_, index) => ({ key: `piece-${index}`, index }));

/** One piece of confetti flies out from the centre, turns and fades. */
function Piece({ index }: { index: number }) {
  const progress = useSharedValue(0);
  const angle = (index / PIECES) * Math.PI * 2 + (index % 2) * 0.3;
  const reach = 70 + (index % 3) * 22;

  useEffect(() => {
    progress.value = withDelay(index * 14, withTiming(1, { duration: 900 }));
  }, [index, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [
      { translateX: Math.cos(angle) * reach * progress.value },
      { translateY: Math.sin(angle) * reach * progress.value + 18 * progress.value ** 2 },
      { rotate: `${progress.value * 240}deg` },
      { scale: 1 - progress.value * 0.4 },
    ],
  }));

  return (
    <Animated.View
      style={style}
      className={`absolute h-2.5 w-2.5 rounded-sm ${colors[index % colors.length]}`}
    />
  );
}

/**
 * A short celebration for something that went well (spec 013): a check that springs in, a puff of
 * confetti and a soft vibration. With "reduce motion" it is just the message, standing still.
 */
export function Celebration({ title, body }: { title: string; body?: string }) {
  const reduced = useReducedMotion();
  const surface = useThemeColor('surface');
  const scale = useSharedValue(reduced ? 1 : 0.4);

  useEffect(() => {
    if (reduced) return;
    scale.value = withSequence(withSpring(1.15, { damping: 8 }), withSpring(1));
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [reduced, scale]);

  const badge = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View
      entering={reduced ? undefined : ZoomIn.springify()}
      accessibilityRole="alert"
      className="flex-row items-center gap-4 overflow-hidden rounded-card bg-forest-soft p-4"
    >
      <View className="h-14 w-14 items-center justify-center">
        {reduced ? null : pieces.map((piece) => <Piece key={piece.key} index={piece.index} />)}
        <Animated.View
          style={badge}
          className="h-14 w-14 items-center justify-center rounded-full bg-forest"
        >
          <Check size={28} color={surface} />
        </Animated.View>
      </View>
      <View className="flex-1 gap-1">
        <Text variant="title">{title}</Text>
        {body ? <Text className="text-sm text-ink">{body}</Text> : null}
      </View>
    </Animated.View>
  );
}
