import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import type { Me } from './api';

const EDIT = { name: '/profile', description: '/sitter' } as const;

/** What the team asks a sitter to change, with the reason. It goes away when they do (spec 018). */
export function MeasureNotice({ measure }: { measure: NonNullable<Me['measure']> }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { hidden, photo, reasons } = measure;

  return (
    <View className="gap-3 rounded-card border border-danger bg-surface p-4">
      <Text variant="title" accessibilityRole="header">
        {t(hidden.length > 0 ? 'measure.hiddenTitle' : 'measure.photoTitle')}
      </Text>
      {hidden.length > 0 ? <Text className="text-ink">{t('measure.hidden')}</Text> : null}
      {photo ? <Text className="text-ink">{t('measure.photo')}</Text> : null}
      <View className="gap-1">
        <Text variant="label">{t('measure.reason')}</Text>
        {reasons.map((reason) => (
          <Text key={reason} className="text-ink">
            {reason}
          </Text>
        ))}
      </View>
      {hidden.map((part) => (
        <Button
          key={part}
          label={t(`measure.change.${part}`)}
          onPress={() => router.push(EDIT[part])}
        />
      ))}
      <Text className="text-sm">{t('measure.appeal')}</Text>
    </View>
  );
}
