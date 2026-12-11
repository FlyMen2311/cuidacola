import { ActivityIndicator } from 'react-native';
import { tv, type VariantProps } from 'tailwind-variants';

import { useThemeColor } from '../../hooks/use-theme-color';
import { PressableScale } from '../motion';
import { Text } from './text';

const button = tv({
  slots: {
    base: 'min-h-13 flex-row items-center justify-center rounded-full px-6',
    label: 'font-heading text-base',
  },
  variants: {
    variant: {
      primary: { base: 'bg-forest', label: 'text-surface' },
      accent: { base: 'bg-sun', label: 'text-ink' },
      secondary: { base: 'border-2 border-forest bg-transparent', label: 'text-forest' },
      soft: { base: 'bg-forest-soft', label: 'text-forest' },
      ghost: { base: 'bg-transparent', label: 'text-forest' },
      danger: { base: 'bg-danger', label: 'text-surface' },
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
  const spinner = useThemeColor(
    variant === 'ghost' || variant === 'secondary' || variant === 'soft'
      ? 'forest'
      : variant === 'accent'
        ? 'ink'
        : 'surface',
  );

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled: loading }}
      disabled={loading}
      onPress={onPress}
      className={styles.base()}
    >
      {loading ? (
        <ActivityIndicator color={spinner} />
      ) : (
        <Text className={styles.label()}>{label}</Text>
      )}
    </PressableScale>
  );
}
