import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '../components/screen';
import { EmptyState, ErrorState, Loading } from '../components/states';
import { Button } from '../components/ui/button';
import { Text } from '../components/ui/text';
import { fetchBlocked, unblock } from '../features/blocks/api';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';

export const generateMetadata = () => noindex('Personas bloqueadas');

type Blocked = { id: string; name: string };

export default function BlockedPeople() {
  const { t } = useTranslation();
  return (
    <SignedIn back="/account" title={t('blocks.listTitle')}>
      {() => <List />}
    </SignedIn>
  );
}

function List() {
  const { t } = useTranslation();
  const [people, setPeople] = useState<Blocked[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await fetchBlocked();
    if ('failure' in result) return setFailure(result.failure);
    setFailure(null);
    setPeople(result.data.blocked);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const undo = async (id: string) => {
    const result = await unblock(id);
    if (result === 'done') await load();
    else setFailure(result);
  };

  return (
    <Screen
      account
      columns
      title={t('blocks.listTitle')}
      subtitle={t('blocks.listSubtitle')}
      back="/account"
    >
      {failure ? (
        <View className="lg:col-span-full">
          <ErrorState message={t(`errors.${failure}`)} retry={load} />
        </View>
      ) : null}
      {!people && !failure ? (
        <View className="lg:col-span-full">
          <Loading />
        </View>
      ) : null}
      {people?.length === 0 ? (
        <View className="lg:col-span-full">
          <EmptyState title={t('blocks.noneTitle')} text={t('blocks.none')} />
        </View>
      ) : null}
      {people?.map((one) => (
        <View
          key={one.id}
          className="flex-row items-center justify-between gap-3 rounded-card bg-surface p-4 shadow-card"
        >
          <Text className="flex-1 font-semibold text-ink">{one.name}</Text>
          <Button variant="soft" label={t('blocks.undo')} onPress={() => undo(one.id)} />
        </View>
      ))}
    </Screen>
  );
}
