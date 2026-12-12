import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';

import { Screen } from '../../components/screen';
import { Avatar } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { authClient } from '../../features/auth/client';
import { photoUrl } from '../../features/media/photo';
import { useSitterReviews } from '../../features/reviews/api';
import { RatingTag, Stars } from '../../features/reviews/stars';
import { findSitter, type PublicSitter } from '../../features/search/api';
import { euros } from '../../features/sitter/money';

const services = ['boarding', 'visits', 'walks'] as const;

/** A sitter, as anyone sees them. */
export default function SitterPage() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [state, setState] = useState<Awaited<ReturnType<typeof findSitter>> | null>(null);
  const load = useCallback(async () => {
    setState(null);
    setState(await findSitter(id));
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  if (state && 'data' in state) return <Profile sitter={state.data} />;
  return (
    <Screen
      back="/search"
      title={t(state?.failure === 'notFound' ? 'search.gone' : 'common.loading')}
      error={state && state.failure !== 'notFound' ? t(`errors.${state.failure}`) : null}
    >
      {state ? null : <ActivityIndicator size="large" />}
      {state && state.failure !== 'notFound' ? (
        <Button label={t('common.retry')} onPress={load} />
      ) : null}
    </Screen>
  );
}

function Profile({ sitter }: { sitter: PublicSitter }) {
  const { t } = useTranslation();
  const router = useRouter();
  const session = authClient.useSession();
  const list = (items: string[]) => new Intl.ListFormat('es-ES').format(items);
  const days = list(sitter.weekdays.map((day) => t(`offer.day.${day}`)));
  const animals = list(sitter.pets.map((pet) => t(`offer.pet.${pet}`)));
  const sizes = list(sitter.dogSizes.map((size) => t(`offer.size.${size}`)));

  return (
    <Screen back="/search" title={`${sitter.firstName} ${sitter.lastInitial}.`}>
      <View className="flex-row items-center gap-4">
        <Avatar uri={sitter.photo && photoUrl(sitter.photo)} name={sitter.firstName} />
        <Text variant="title" className="flex-1">
          {sitter.city}
        </Text>
      </View>
      <RatingTag rating={sitter.rating} />
      <Text className="text-ink">{sitter.description}</Text>

      <View className="gap-2 rounded-card bg-surface p-4 shadow-sm">
        {services.map((service) => {
          const cents = sitter.prices[service];
          return cents ? (
            <View key={service} className="flex-row justify-between">
              <Text className="text-ink">{t(`offer.price.${service}`)}</Text>
              <Text className="font-semibold text-ink">{euros(cents)}</Text>
            </View>
          ) : null;
        })}
      </View>

      <View className="gap-3 rounded-card bg-surface p-4 shadow-sm">
        <Fact label={t('search.facts.pets')} value={animals} />
        {sizes ? <Fact label={t('search.facts.dogSizes')} value={sizes} /> : null}
        <Fact label={t('search.facts.maxPets')} value={String(sitter.maxPets)} />
        <Fact label={t('search.facts.weekdays')} value={days} />
      </View>

      <Reviews id={sitter.id} />

      {session.data?.user.id === sitter.id ? null : (
        <Button
          label={t('bookings.ask')}
          onPress={() =>
            router.push(
              session.data
                ? { pathname: '/book', params: { sitter: sitter.id } }
                : { pathname: '/sign-in', params: { next: `/sitters/${sitter.id}` } },
            )
          }
        />
      )}
    </Screen>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text variant="label">{label}</Text>
      <Text className="text-ink">{value}</Text>
    </View>
  );
}

function Reviews({ id }: { id: string }) {
  const { t } = useTranslation();
  const state = useSitterReviews(id);
  if (!state || state.reviews.length === 0) return null;

  return (
    <View className="gap-3">
      <Text variant="title">{t('reviews.title')}</Text>
      {state.reviews.map((one) => (
        <View
          key={`${one.author}${one.writtenAt}`}
          className="gap-1 rounded-card bg-surface p-4 shadow-sm"
        >
          <Stars value={one.rating} />
          {one.comment ? <Text className="text-ink">{one.comment}</Text> : null}
          <Text className="text-sm">
            {`${one.author} · ${new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(new Date(one.writtenAt))}`}
          </Text>
        </View>
      ))}
    </View>
  );
}
