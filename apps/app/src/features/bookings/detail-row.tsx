import type { ComponentType, ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';

/**
 * One fact of a booking: a round mark, a small label and what it says (spec 025, D2). The mark is an
 * icon, or the thing itself when it has a face, like a pet with its photo.
 */
export function DetailRow({
  icon: Icon,
  picture,
  label,
  value,
  children,
}: {
  icon?: ComponentType<{ size: number; color: string }>;
  picture?: ReactNode;
  label: string;
  value?: string;
  children?: ReactNode;
}) {
  const forest = useThemeColor('forest');
  return (
    <View testID="detail-row" className="flex-row items-start gap-3">
      <View
        testID="detail-mark"
        className="h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-forest-soft"
      >
        {picture ?? (Icon ? <Icon size={20} color={forest} /> : null)}
      </View>
      <View className="min-h-10 flex-1 justify-center gap-0.5">
        <Text variant="label">{label}</Text>
        {value ? <Text className="font-semibold text-ink">{value}</Text> : null}
        {children}
      </View>
    </View>
  );
}
