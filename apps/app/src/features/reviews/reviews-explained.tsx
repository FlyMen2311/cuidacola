import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Text } from '../../components/ui/text';
import { REVIEW_DAYS } from './review-days';

const PARTS = ['who', 'when', 'rating', 'reply', 'measures'] as const;

/**
 * Where reviews come from and what the team does with them, next to any list of them. Spanish consumer
 * law asks for it (RDL 1/2007, art. 20.4), so each sentence has to match what the API does (spec 017).
 */
export function ReviewsExplained() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <View className="gap-3">
      <Pressable
        accessibilityRole="button"
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        className="min-h-11 justify-center self-start"
      >
        <Text className="text-sm underline">{t('reviewsExplained.open')}</Text>
      </Pressable>
      {open
        ? PARTS.map((part) => (
            <View key={part} className="gap-1">
              <Text variant="label">{t(`reviewsExplained.${part}.title`)}</Text>
              <Text className="text-sm text-ink">
                {t(`reviewsExplained.${part}.text`, { days: REVIEW_DAYS })}
              </Text>
            </View>
          ))
        : null}
    </View>
  );
}
