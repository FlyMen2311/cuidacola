import type { ComponentType, ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';

/** One fact of a booking: its icon, a small label and what it says (spec 025, D2). */
export function DetailRow({
  icon: Icon,
  label,
  value,
  children,
}: {
  icon: ComponentType<{ size: number; color: string }>;
  label: string;
  value?: string;
  children?: ReactNode;
}) {
  const forest = useThemeColor('forest');
  return (
    <View className="flex-row items-start gap-3">
      <View className="mt-0.5 shrink-0">
        <Icon size={20} color={forest} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text variant="label">{label}</Text>
        {value ? <Text className="font-semibold text-ink">{value}</Text> : null}
        {children}
      </View>
    </View>
  );
}
