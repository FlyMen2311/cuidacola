import { ActivityIndicator, Pressable } from 'react-native';
import { tv, type VariantProps } from 'tailwind-variants';
import { useCSSVariable } from 'uniwind';

import { Text } from './text';

const button = tv({
  slots: {
    base: 'min-h-12 flex-row items-center justify-center rounded-full px-6 active:opacity-80',
    label: 'font-semibold text-base',
  },
  variants: {
    variant: {
      primary: { base: 'bg-forest', label: 'text-surface' },
      ghost: { base: 'bg-transparent', label: 'text-forest' },
    },
  },
  defaultVariants: { variant: 'primary' },
});

type Props = VariantProps<typeof button> & {
  label: string;
  onPress: () => void;
  loading?: boolean;
};

export function Button({ label, onPress, loading = false, variant }: Props) {
  const styles = button({ variant });
  const surface = useCSSVariable('--color-surface');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled: loading }}
      disabled={loading}
      onPress={onPress}
      className={styles.base()}
    >
      {loading ? (
        <ActivityIndicator color={String(surface)} />
      ) : (
        <Text className={styles.label()}>{label}</Text>
      )}
    </Pressable>
  );
}
