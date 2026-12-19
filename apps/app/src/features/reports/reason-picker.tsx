import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';

/** One reason out of a few, as big rows that are easy to press. */
export function ReasonPicker<Reason extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: Reason; label: string }[];
  value: Reason | null;
  onChange: (reason: Reason) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} className="gap-2">
      {options.map((one) => (
        <PressableScale
          key={one.value}
          accessibilityRole="radio"
          accessibilityState={{ checked: one.value === value }}
          aria-checked={one.value === value}
          onPress={() => onChange(one.value)}
          className={`min-h-12 justify-center rounded-field border px-4 py-2 ${
            one.value === value ? 'border-forest bg-forest-soft' : 'border-line bg-surface'
          }`}
        >
          <Text className="text-ink">{one.label}</Text>
        </PressableScale>
      ))}
    </View>
  );
}
