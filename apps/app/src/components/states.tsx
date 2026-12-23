import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PetBadge } from './illustrations/pet-badge';
import { Float, Rise, Skeleton } from './motion';
import { Button } from './ui/button';
import { Text } from './ui/text';

/** Grey placeholders shaped like the cards that are about to arrive, instead of a lone spinner. */
export function Loading({ rows = 2 }: { rows?: number }) {
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      accessibilityState={{ busy: true }}
      className="gap-3"
    >
      {Array.from({ length: rows }, (_, row) => `row-${row}`).map((key) => (
        <Skeleton key={key} className="h-24 rounded-card" />
      ))}
    </View>
  );
}

type EmptyProps = {
  kind?: 'dog' | 'cat';
  /** A drawing of its own instead of the pet, when the pet would say nothing. */
  mark?: ReactNode;
  title: string;
  /** The page has no other title. */
  main?: boolean;
  text?: string;
  /** The one thing to do about it. */
  action?: { label: string; onPress: () => void };
  children?: ReactNode;
};

/** Nothing here yet: a friendly face, what it means and what to do next. */
export function EmptyState({
  kind = 'dog',
  mark,
  title,
  main,
  text,
  action,
  children,
}: EmptyProps) {
  return (
    <Rise>
      <View className="items-center gap-3 rounded-card bg-surface px-6 py-8 shadow-card">
        <Float>
          <View testID="empty-mark">{mark ?? <PetBadge kind={kind} size={96} tone="soft" />}</View>
        </Float>
        <Text
          variant="title"
          accessibilityRole="header"
          aria-level={main ? 1 : 2}
          className="text-center"
        >
          {title}
        </Text>
        {text ? <Text className="text-center">{text}</Text> : null}
        {children}
        {action ? (
          <View className="mt-2 self-stretch">
            <Button label={action.label} onPress={action.onPress} />
          </View>
        ) : null}
      </View>
    </Rise>
  );
}

/** Something failed: say what in plain words and offer to try again. */
export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  const { t } = useTranslation();
  return (
    <View
      accessibilityRole="alert"
      className="items-center gap-3 rounded-card bg-coral-soft px-6 py-6"
    >
      <Text className="text-center text-ink">{message}</Text>
      <View className="self-stretch lg:self-center">
        <Button variant="secondary" label={t('common.retry')} onPress={retry} />
      </View>
    </View>
  );
}
