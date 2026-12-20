import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { block } from './api';

/**
 * Not wanting to deal with this person again. It asks first, says what changes and that the other
 * person is not told, and where to undo it (spec 011).
 */
export function BlockSection({ bookingId, name }: { bookingId: string; name: string }) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  if (done) return <Text className="text-sm">{t('blocks.done', { name })}</Text>;
  if (!asking) {
    return (
      <Button variant="ghost" label={t('blocks.open', { name })} onPress={() => setAsking(true)} />
    );
  }

  const confirm = async () => {
    setBusy(true);
    const result = await block(bookingId);
    if (result === 'done') setDone(true);
    else setFailure(result);
    setBusy(false);
  };

  return (
    <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
      <Text variant="title" accessibilityRole="header">
        {t('blocks.title', { name })}
      </Text>
      <Text className="text-sm text-ink">{t('blocks.explain')}</Text>
      {failure ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      <Actions
        primary={
          <Button variant="critical" label={t('blocks.confirm')} loading={busy} onPress={confirm} />
        }
        secondary={
          <Button variant="ghost" label={t('blocks.cancel')} onPress={() => setAsking(false)} />
        }
      />
    </View>
  );
}
