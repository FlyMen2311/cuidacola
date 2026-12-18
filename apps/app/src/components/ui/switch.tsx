import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';

import { useThemeColor } from '../../hooks/use-theme-color';
import { useGradual } from '../motion';
import { SpaceKey } from './space-key';

/** From one end to the other: the width (56), less the knob (24) and the edges (4 and 4). */
const KNOB_TRAVEL = 24;

type Props = {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

export function Switch({ label, value, onChange, disabled = false }: Props) {
  const [on, off] = [useThemeColor('forest'), useThemeColor('line')];
  const [slide, colour] = [useGradual('transform'), useGradual('backgroundColor')];
  const flip = () => onChange(!value);
  return (
    <SpaceKey onSpace={disabled ? undefined : flip}>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityState={{ checked: value, disabled }}
        aria-checked={value}
        disabled={disabled}
        onPress={flip}
        className="h-12 justify-center"
      >
        <Animated.View
          style={{ backgroundColor: value ? on : off, ...colour }}
          className="h-8 w-14 justify-center rounded-full p-1"
        >
          <Animated.View
            style={{ transform: [{ translateX: value ? KNOB_TRAVEL : 0 }], ...slide }}
            className="h-6 w-6 rounded-full bg-surface"
          />
        </Animated.View>
      </Pressable>
    </SpaceKey>
  );
}
