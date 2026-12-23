import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useThemeColor } from '../../hooks/use-theme-color';
import { PressableScale, Unfold, useGradual } from '../motion';
import { Text } from './text';

type Props = {
  label: string;
  /** What there is inside, so that nobody has to open it to know. */
  value?: ReactNode;
  /** Inside another card it is only a line of it, with its value next to the label. */
  bare?: boolean;
  children: ReactNode;
};

/** A line that opens what is under it (spec 020). */
export function Fold({ label, value, bare = false, children }: Props) {
  const muted = useThemeColor('muted');
  const [open, setOpen] = useState(false);
  const gradual = useGradual('transform');
  return (
    // Bare, the room over the text (part of the 44 px to tap) overlaps the label above, so that the line sits as close as
    // plain text. It is a padding, so that it is still there when the value goes to a second line.
    <View className={bare ? '-mt-2.5' : 'rounded-card bg-surface px-4 py-1 shadow-card'}>
      <PressableScale
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        className={`flex-row items-center gap-3 ${bare ? 'min-h-11 py-2' : 'min-h-14'}`}
      >
        {bare ? (
          <View className="flex-1 flex-row flex-wrap items-center gap-x-2">
            <Text className="font-semibold text-ink">{label}</Text>
            {value}
          </View>
        ) : (
          <>
            <Text className="flex-1 font-semibold text-ink">{label}</Text>
            {typeof value === 'string' ? (
              <Text className="max-w-[50%] text-right text-sm">{value}</Text>
            ) : (
              value
            )}
          </>
        )}
        <Animated.View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }], ...gradual }}>
          <ChevronDown size={20} color={muted} />
        </Animated.View>
      </PressableScale>
      <Unfold open={open}>
        <View className={bare ? 'gap-2 pb-1' : 'gap-3 pb-3'}>{children}</View>
      </Unfold>
    </View>
  );
}
