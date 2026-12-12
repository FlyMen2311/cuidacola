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
      // The `hover:` ones are for the mouse; a finger never hovers.
      primary: { base: 'bg-forest hover:bg-forest-deep', label: 'text-surface' },
      accent: { base: 'bg-sun hover:bg-sun-light', label: 'text-ink' },
      secondary: {
        base: 'border-2 border-forest bg-transparent hover:bg-forest-soft',
        label: 'text-forest',
      },
      soft: { base: 'bg-forest-soft hover:bg-mist', label: 'text-forest' },
      ghost: { base: 'bg-transparent hover:bg-forest-soft', label: 'text-forest' },
      danger: { base: 'bg-danger hover:opacity-90', label: 'text-surface' },
      // For the way out of something that cannot be undone: it asks for care, it does not shout.
      critical: { base: 'bg-transparent hover:bg-coral-soft', label: 'text-danger' },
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
        : variant === 'critical'
          ? 'danger'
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
