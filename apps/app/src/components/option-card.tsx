import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useCSSVariable } from 'uniwind';

import { Text } from './ui/text';

type Props = {
  icon: LucideIcon;
  tone: 'forest' | 'coral';
  title: string;
  description: string;
  delay: number;
};

const tones = {
  forest: { background: 'bg-forest-soft', color: '--color-forest' },
  coral: { background: 'bg-coral-soft', color: '--color-coral' },
};

export function OptionCard({ icon: Icon, tone, title, description, delay }: Props) {
  const color = useCSSVariable(tones[tone].color);

  return (
    <Animated.View entering={FadeInDown.delay(delay).springify()}>
      <View className="gap-3 rounded-card bg-surface p-6 shadow-sm">
        <View
          className={`h-14 w-14 items-center justify-center rounded-control ${tones[tone].background}`}
        >
          <Icon size={28} color={String(color)} />
        </View>
        <Text variant="title">{title}</Text>
        <Text>{description}</Text>
      </View>
    </Animated.View>
  );
}
