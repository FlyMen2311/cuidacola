import type { ReactNode } from 'react';
import { View } from 'react-native';
import { tv, type VariantProps } from 'tailwind-variants';

import { Text } from './text';

const badge = tv({
  slots: {
    base: 'flex-row items-center gap-1 self-start rounded-full px-3 py-1',
    label: 'font-semibold text-xs',
  },
  variants: {
    tone: {
      forest: { base: 'bg-forest-soft', label: 'text-forest' },
      sun: { base: 'bg-sun-soft', label: 'text-ink' },
      coral: { base: 'bg-coral-soft', label: 'text-ink' },
      neutral: { base: 'bg-mist', label: 'text-ink' },
    },
  },
  defaultVariants: { tone: 'neutral' },
});

type Props = VariantProps<typeof badge> & { label: string; icon?: ReactNode };

/** A small pill that states one fact: a status, a distance, a guarantee. */
export function Badge({ label, icon, tone }: Props) {
  const styles = badge({ tone });
  return (
    <View className={styles.base()}>
      {icon}
      <Text className={styles.label()}>{label}</Text>
    </View>
  );
}
