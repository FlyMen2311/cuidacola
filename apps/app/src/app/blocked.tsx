import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '../components/screen';
import { EmptyState, ErrorState, Loading } from '../components/states';
import { Avatar } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { FormErrors } from '../components/ui/form-errors';
import { Text } from '../components/ui/text';
import { fetchBlocked, unblock } from '../features/blocks/api';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';
import { useThemeColor } from '../hooks/use-theme-color';

export const generateMetadata = () => noindex('Personas bloqueadas');

type Blocked = { id: string; name: string; blockedAt: string };

const since = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' });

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
  const [undoing, setUndoing] = useState<string | null>(null);
  const [stuck, setStuck] = useState<{ id: string; why: string } | null>(null);
  const forest = useThemeColor('forest');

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
    setUndoing(id);
    const result = await unblock(id);
    if (result === 'done') await load();
    setStuck(result === 'done' ? null : { id, why: result });
    setUndoing(null);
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
          <EmptyState
            mark={
              <View className="h-24 w-24 items-center justify-center rounded-full bg-forest-soft">
                <ShieldCheck size={44} color={forest} />
              </View>
            }
            title={t('blocks.noneTitle')}
            text={t('blocks.none')}
          />
        </View>
      ) : null}
      {people?.map((one) => (
        // Who and since when (spec 024, D12): the API keeps nothing else, such as the booking.
        <View key={one.id} className="gap-4 rounded-card bg-surface p-5 shadow-card">
          <View className="flex-row items-center gap-4">
            <Avatar uri={null} name={one.name} size="md" />
            <View className="flex-1 gap-0.5">
              <Text variant="title" numberOfLines={1}>
                {one.name}
              </Text>
              <Text className="text-sm">
                {t('blocks.since', { date: since.format(new Date(one.blockedAt)) })}
              </Text>
            </View>
          </View>
          <View className="mt-auto gap-2">
            <FormErrors failure={stuck?.id === one.id ? stuck.why : null} />
            <Button
              variant="neutral"
              label={t('blocks.undo')}
              loading={undoing === one.id}
              onPress={() => undo(one.id)}
            />
          </View>
        </View>
      ))}
    </Screen>
  );
}
