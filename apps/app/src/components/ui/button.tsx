import type { ReactNode, Ref } from 'react';
import { ActivityIndicator, View, type ViewInstance } from 'react-native';
import { tv, type VariantProps } from 'tailwind-variants';

import { useThemeColor } from '../../hooks/use-theme-color';
import { PressableScale } from '../motion';
import { Text } from './text';

const button = tv({
  slots: {
    base: 'min-h-13 flex-row items-center justify-center rounded-full px-6',
    label: 'shrink text-center font-heading text-base',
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
      // For a brand that brings its own mark (Google): white, with a fine edge, and the text in ink.
      neutral: { base: 'border border-line bg-surface hover:bg-forest-soft', label: 'text-ink' },
      ghost: { base: 'bg-transparent hover:bg-forest-soft', label: 'text-forest' },
      danger: { base: 'bg-danger hover:opacity-90', label: 'text-surface' },
      // For the way out of something that cannot be undone: it asks for care, it does not shout.
      critical: { base: 'bg-transparent hover:bg-coral-soft', label: 'text-danger' },
    },
  },
  defaultVariants: { variant: 'primary' },
});

type Props = VariantProps<typeof button> & {
  ref?: Ref<ViewInstance>;
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** A mark before the label; it says nothing the label does not, so it is hidden from screen readers. */
  icon?: ReactNode;
};

export function Button({
  ref,
  label,
  onPress,
  loading = false,
  disabled = false,
  variant,
  icon,
}: Props) {
  const styles = button({ variant });
  const off = loading || disabled;
  const spinner = useThemeColor(
    variant === 'ghost' || variant === 'secondary' || variant === 'soft'
      ? 'forest'
      : variant === 'neutral'
        ? 'ink'
        : variant === 'accent'
          ? 'ink'
          : variant === 'critical'
            ? 'danger'
            : 'surface',
  );

  return (
    <PressableScale
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: loading, disabled: off }}
      // The web does not read the state above (spec 031).
      aria-busy={loading}
      disabled={off}
      onPress={onPress}
      className={`${styles.base()} ${disabled ? 'opacity-40' : ''}`}
    >
      {loading ? (
        <ActivityIndicator color={spinner} />
      ) : (
        <>
          {icon ? <View className="mr-3">{icon}</View> : null}
          <Text className={styles.label()}>{label}</Text>
        </>
      )}
    </PressableScale>
  );
}
