import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PetBadge } from '../components/illustrations/pet-badge';
import { Screen } from '../components/screen';
import { ErrorState, Loading } from '../components/states';
import { Button } from '../components/ui/button';
import { Field } from '../components/ui/field';
import { Text } from '../components/ui/text';
import { type AppealState, loadAppeal, sendAppeal } from '../features/appeals/api';
import { moment } from '../features/disputes/api';
import { noindex } from '../features/seo/site';

export const generateMetadata = () => noindex('Pedir una revisión');

/**
 * Where the email of a suspension leads. Whoever is suspended cannot sign in, so the link itself is
 * the way in: it shows the reason and lets them tell their side once (spec 011).
 */
export default function Appeal() {
  const { t } = useTranslation();
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [state, setState] = useState<{ data: AppealState } | { failure: string } | null>(null);
  const [statement, setStatement] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setState(token ? await loadAppeal(token) : { failure: 'linkGone' });
  }, [token]);
  useEffect(() => {
    load();
  }, [load]);

  if (!state) {
    return (
      <Screen title={t('appeal.title')}>
        <Loading />
      </Screen>
    );
  }
  if ('failure' in state) {
    return (
      <Screen title={t('appeal.title')}>
        {state.failure === 'offline' ? (
          <ErrorState message={t('errors.offline')} retry={load} />
        ) : (
          <>
            <Text className="rounded-control bg-mist p-3 text-ink">
              {t(`errors.${state.failure}`)}
            </Text>
            <Button variant="soft" label={t('appeal.home')} onPress={() => router.replace('/')} />
          </>
        )}
      </Screen>
    );
  }

  const { data } = state;
  const send = async () => {
    setBusy(true);
    const failed = await sendAppeal(String(token), statement);
    setFailure(failed);
    if (!failed || failed === 'appealClosed') await load();
    setBusy(false);
  };

  return (
    <Screen
      art={<PetBadge kind="cat" size={72} tone="coral" />}
      title={t('appeal.title')}
      subtitle={data.until ? t('appeal.until', { date: moment(data.until) }) : t('appeal.open')}
    >
      <View className="gap-1 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title" accessibilityRole="header">
          {t('appeal.reason')}
        </Text>
        <Text className="text-ink">{data.reason}</Text>
      </View>
      {data.statement ? (
        <View className="gap-1 rounded-card bg-forest-soft p-4">
          <Text variant="title" accessibilityRole="header">
            {t('appeal.yours')}
          </Text>
          <Text className="text-ink">{data.statement}</Text>
          <Text className="text-sm">{data.closed ? t('appeal.decided') : t('appeal.waiting')}</Text>
        </View>
      ) : data.closed ? (
        <Text className="rounded-control bg-mist p-3 text-sm">{t('appeal.closed')}</Text>
      ) : (
        <>
          <Field
            box="short"
            accessibilityLabel={t('appeal.statement')}
            placeholder={t('appeal.statement')}
            value={statement}
            onChangeText={setStatement}
            multiline
            maxLength={2000}
          />
          <Text className="text-sm">{t('appeal.hint')}</Text>
          {failure ? (
            <Text accessibilityRole="alert" className="text-sm text-danger">
              {t(`errors.${failure}`)}
            </Text>
          ) : null}
          <Button label={t('appeal.send')} loading={busy} onPress={send} />
        </>
      )}
    </Screen>
  );
}
