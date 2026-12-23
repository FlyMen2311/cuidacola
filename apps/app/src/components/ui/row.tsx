import { type Href, Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Children, type ComponentType, type ReactNode } from 'react';
import { View } from 'react-native';

import { useThemeColor } from '../../hooks/use-theme-color';
import { PressableScale } from '../motion';
import { Text } from './text';

type Props = {
  icon: ComponentType<{ size: number; color: string }>;
  label: string;
  /** A line under it, for what the label alone does not say. */
  hint?: string;
  /** What there is inside, so that nobody has to open it to know: «3 de 8». */
  value?: string;
  /** The place being shown beside the menu, on a desktop (spec 023, D4). */
  current?: boolean;
} & (
  | { href: Href; onPress?: never; danger?: never }
  /** Something that happens here, as signing out: it leads nowhere, so it has no arrow. */
  | { href?: never; onPress: () => void; danger?: boolean }
);

/** One line of a list of places to go (spec 020, D9). In a browser it is a real link. */
export function Row({
  icon: Icon,
  label,
  hint,
  value,
  href,
  onPress,
  danger = false,
  current = false,
}: Props) {
  const forest = useThemeColor('forest');
  const red = useThemeColor('danger');
  const muted = useThemeColor('muted');
  const look = `min-h-14 flex-row items-center gap-3 rounded-control px-2 py-3 ${
    current ? 'bg-forest-soft' : 'hover:bg-forest-soft'
  }`;
  const content = (
    <>
      <View className="shrink-0">
        <Icon size={22} color={danger ? red : forest} />
      </View>
      {/* The value is at the right, or under the label when there is no room for both and in the menu of a desktop,
          which is a narrow column: the label keeps one line. */}
      <View className="flex-1 flex-row flex-wrap items-center justify-between gap-x-3 lg:flex-col lg:items-start">
        <View className="shrink">
          <Text
            className={`font-semibold ${danger ? 'text-danger' : current ? 'text-forest' : 'text-ink'}`}
          >
            {label}
          </Text>
          {hint ? <Text className="text-ink text-sm">{hint}</Text> : null}
        </View>
        {value ? <Text className="text-sm">{value}</Text> : null}
      </View>
      {href ? (
        <View className="shrink-0">
          <ChevronRight size={20} color={muted} />
        </View>
      ) : null}
    </>
  );

  if (!href) {
    return (
      <PressableScale accessibilityRole="button" onPress={onPress} className={look}>
        {content}
      </PressableScale>
    );
  }
  return (
    // The part already shown is not stacked a second time under the same address.
    <Link href={href} replace={current} asChild>
      <PressableScale aria-current={current ? 'page' : undefined} className={look}>
        {content}
      </PressableScale>
    </Link>
  );
}

/** The rows that go together, in one card with a fine line between them. */
export function Rows({
  tone = 'plain',
  children,
}: {
  tone?: 'plain' | 'sun';
  children: ReactNode;
}) {
  return (
    <View
      className={`rounded-card px-3 py-1 shadow-card ${tone === 'sun' ? 'bg-sun-soft' : 'bg-surface'}`}
    >
      {Children.toArray(children).map((row, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the place of the line, which has no other name.
        <View key={index} className={index ? 'border-mist border-t' : ''}>
          {row}
        </View>
      ))}
    </View>
  );
}
