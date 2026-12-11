import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useCSSVariable } from 'uniwind';

import { Text } from './ui/text';

type Props = {
  icon: LucideIcon;
  tone: 'forest' | 'coral';
  title: string;
  description: string;
  delay: number;
  onPress: () => void;
};

const tones = {
  forest: { background: 'bg-forest-soft', color: '--color-forest' },
  coral: { background: 'bg-coral-soft', color: '--color-coral' },
};

export function OptionCard({ icon: Icon, tone, title, description, delay, onPress }: Props) {
  const color = useCSSVariable(tones[tone].color);

  return (
    <Animated.View entering={FadeInDown.delay(delay).springify()}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        className="gap-3 rounded-card bg-surface p-6 shadow-sm active:opacity-80"
      >
        <View
          className={`h-14 w-14 items-center justify-center rounded-control ${tones[tone].background}`}
        >
          <Icon size={28} color={String(color)} />
        </View>
        <Text variant="title">{title}</Text>
        <Text>{description}</Text>
      </Pressable>
    </Animated.View>
  );
}
