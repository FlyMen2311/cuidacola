import { Text as RNText, type TextProps } from 'react-native';
import { tv, type VariantProps } from 'tailwind-variants';

const text = tv({
  variants: {
    variant: {
      display: 'font-heading text-4xl text-ink',
      headline: 'font-heading text-2xl text-ink',
      title: 'font-heading text-xl text-ink',
      body: 'font-body text-base text-muted',
      label: 'font-semibold text-sm text-forest',
    },
  },
  defaultVariants: { variant: 'body' },
});

type Props = TextProps & VariantProps<typeof text> & { className?: string };

export function Text({ variant, className, ...props }: Props) {
  return <RNText className={text({ variant, className })} {...props} />;
}
