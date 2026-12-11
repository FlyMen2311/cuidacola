import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PetBadge } from '../../components/illustrations/pet-badge';
import { Text } from '../../components/ui/text';

const services = ['boarding', 'visits', 'walks'] as const;

type Props = {
  title: string;
  body: string;
  /** Names the services, for people who do not offer them yet. */
  showServices?: boolean;
  children: ReactNode;
};

/** Everything about caring for pets looks like this, so it is easy to spot. */
export function SitterCard({ title, body, showServices = true, children }: Props) {
  const { t } = useTranslation();

  return (
    <View className="gap-3 rounded-card bg-sun-soft p-4">
      <View className="flex-row items-center gap-3">
        <PetBadge kind="dog" size={56} tone="sun" />
        <View className="flex-1">
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          <Text className="text-sm text-ink">{body}</Text>
        </View>
      </View>
      {showServices ? (
        <View className="flex-row flex-wrap gap-2">
          {services.map((service) => (
            <View key={service} className="rounded-full bg-surface px-3 py-1">
              <Text className="text-sm font-semibold text-ink">{t(`sitter.${service}`)}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {children}
    </View>
  );
}
