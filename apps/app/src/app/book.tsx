import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { z } from 'zod';

import { Page } from '../components/page';
import { Loading } from '../components/states';
import { Button } from '../components/ui/button';
import { ChipGroup } from '../components/ui/chip-group';
import { Text } from '../components/ui/text';
import { TextField } from '../components/ui/text-field';
import { askFor } from '../features/bookings/api';
import { chosen, countOf, period, type Range, today } from '../features/bookings/calendar';
import { CancellationPolicy } from '../features/bookings/cancellation-policy';
import { DatePicker } from '../features/bookings/date-picker';
import { type Pet, usePets } from '../features/pets/api';
import { SignedIn } from '../features/profile/signed-in';
import { findSitter, type PublicSitter } from '../features/search/api';
import { noindex } from '../features/seo/site';
import { euros } from '../features/sitter/money';

const services = ['boarding', 'visits', 'walks'] as const;

/** Asking a sitter for care: what, when and for whom. */
export const generateMetadata = () => noindex('Pedir reserva');

export default function Book() {
  const { sitter } = useLocalSearchParams<{ sitter: string }>();
  return (
    <SignedIn>
      {(me) => (me.profile ? <Load id={sitter} /> : <Redirect href="/profile" />)}
    </SignedIn>
  );
}

function Load({ id }: { id: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { state: pets } = usePets();
  const [sitter, setSitter] = useState<Awaited<ReturnType<typeof findSitter>> | null>(null);
  useEffect(() => {
    findSitter(id).then(setSitter);
  }, [id]);
  const back = { pathname: '/sitters/[id]', params: { id } } as const;

  if (sitter && 'data' in sitter && pets && 'data' in pets) {
    const welcome = pets.data.pets.filter((pet) => takes(sitter.data, pet));
    if (welcome.length > 0) return <Form sitter={sitter.data} pets={welcome} />;
    return (
      <Page back={back} title={t('bookings.ask')}>
        <Text className="text-base">{t('bookings.noPets')}</Text>
        <Button label={t('pets.mine')} onPress={() => router.push('/pets')} />
      </Page>
    );
  }
  const failure = [sitter, pets].find((one) => one && 'failure' in one);
  return (
    <Page
      back={back}
      title={t('bookings.ask')}
      error={failure && 'failure' in failure ? t(`errors.${failure.failure}`) : null}
    >
      {failure ? null : <Loading />}
    </Page>
  );
}

const takes = (sitter: PublicSitter, pet: Pet) =>
  sitter.pets.includes(pet.species) &&
  (pet.species !== 'dog' || (pet.size !== null && sitter.dogSizes.includes(pet.size)));

const schema = z.object({
  service: z.enum(services),
  petIds: z.array(z.string()).min(1, 'bookingNoPet'),
  message: z.string().max(500, 'tooLong'),
});

function Form({ sitter, pets }: { sitter: PublicSitter; pets: Pet[] }) {
  const { t } = useTranslation();
  const router = useRouter();
  const offered = services.filter((service) => sitter.prices[service] !== null);
  const [range, setRange] = useState<Range>({ from: null, to: null });
  const [failure, setFailure] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      service: offered[0],
      petIds: pets.length === 1 ? pets.map((pet) => pet.id) : [],
      message: '',
    },
  });
  const [service, petIds] = useWatch({ control, name: ['service', 'petIds'] });
  const nights = service === 'boarding';
  const stay = chosen(range, nights);
  const count = stay ? countOf(stay, nights) : 0;
  const unit = (service && sitter.prices[service]) || 0;

  // A stay picked for one service need not make sense for another.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the service changes.
  useEffect(() => {
    setRange({ from: null, to: null });
  }, [nights]);

  const send = handleSubmit(async ({ message, ...values }) => {
    if (!stay) return setFailure('bookingNoDates');
    const result = await askFor({
      ...values,
      ...stay,
      sitterId: sitter.id,
      message: message.trim() || null,
    });
    if ('failure' in result) return setFailure(result.failure);
    router.replace({ pathname: '/bookings/[id]', params: { id: result.data.id, sent: '1' } });
  });

  const ready = Boolean(stay) && petIds.length > 0;
  // At the bottom of a phone, next to the form on a desktop.
  const summary = (
    <View className="gap-3">
      {stay && ready ? (
        <View className="flex-row items-end justify-between gap-3">
          <View className="flex-1">
            <Text className="text-sm" numberOfLines={1}>
              {`${period(stay.from, stay.to)} · ${t(nights ? 'bookings.nights' : 'bookings.days', { count })} · ${t('bookings.animals', { count: petIds.length })}`}
            </Text>
            <Text variant="headline">
              {t('bookings.total', { amount: euros(unit * count * petIds.length) })}
            </Text>
          </View>
        </View>
      ) : null}
      <Button label={t('bookings.send')} onPress={send} loading={formState.isSubmitting} />
      <Text className="text-center text-sm">{t('bookings.noCharge')}</Text>
    </View>
  );

  return (
    <Page
      back={{ pathname: '/sitters/[id]', params: { id: sitter.id } }}
      title={t('bookings.askTo', { name: sitter.firstName })}
      error={failure && t(`errors.${failure}`)}
      footer={summary}
      aside={
        <>
          {summary}
          <CancellationPolicy />
        </>
      }
    >
      <ChipGroup
        single
        control={control}
        name="service"
        label={t('search.serviceLabel')}
        options={offered.map((value) => ({ value, label: t(`sitter.${value}`) }))}
      />
      <View className="gap-2">
        <Text variant="label">{t(nights ? 'bookings.pickNights' : 'bookings.pickDays')}</Text>
        <DatePicker
          value={range}
          rules={{ nights, weekdays: sitter.weekdays, today: today() }}
          onChange={(next) => {
            setFailure(null);
            setRange(next);
          }}
        />
      </View>
      <ChipGroup
        control={control}
        name="petIds"
        label={t('bookings.forWhom')}
        options={pets.map((pet) => ({ value: pet.id, label: pet.name }))}
      />
      <TextField
        control={control}
        name="message"
        label={t('bookings.message')}
        hint={t('bookings.messageHint')}
        multiline
        maxLength={500}
      />
      <CancellationPolicy className="lg:hidden" />
    </Page>
  );
}
