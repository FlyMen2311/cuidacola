import { sawMeasure } from '@cuidacola/api-client';
import { useRouter } from 'expo-router';
import { useState } from 'react';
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
  if (hidden.length === 0 && !photo) return null;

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
      {photo ? (
        <Button label={t('measure.change.photo')} onPress={() => router.push('/profile')} />
      ) : null}
      <Text className="text-sm">{t('measure.appeal')}</Text>
    </View>
  );
}

/**
 * Why photos of their gallery were removed. There is nothing to correct, and the rest is still seen, so
 * they close it themselves (spec 019, D12).
 */
export function GalleryNotice({
  measure: { gallery: reasons, hidden, photo },
  onClosed,
}: {
  measure: NonNullable<Me['measure']>;
  onClosed: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (reasons.length === 0) return null;

  const close = async () => {
    setBusy(true);
    const { response } = await sawMeasure().catch(() => ({ response: undefined }));
    setFailed(!response?.ok);
    if (response?.ok) await onClosed();
    setBusy(false);
  };

  return (
    <View className="gap-3 rounded-card border border-line bg-surface p-4">
      <Text variant="title" accessibilityRole="header">
        {t('measure.galleryTitle')}
      </Text>
      <Text className="text-ink">{t('measure.gallery')}</Text>
      {hidden.length === 0 && !photo ? (
        <Text className="text-ink">{t('measure.galleryStillSeen')}</Text>
      ) : null}
      <View className="gap-1">
        <Text variant="label">{t('measure.reason')}</Text>
        {reasons.map((reason) => (
          <Text key={reason} className="text-ink">
            {reason}
          </Text>
        ))}
      </View>
      <Text className="text-sm">{t('measure.appeal')}</Text>
      {failed ? (
        <Text accessibilityRole="alert" className="text-danger text-sm">
          {t('errors.offline')}
        </Text>
      ) : null}
      <Button variant="soft" label={t('measure.understood')} loading={busy} onPress={close} />
    </View>
  );
}
