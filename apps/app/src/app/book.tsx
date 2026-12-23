import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Briefcase from 'lucide-react-native/icons/briefcase';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Euro from 'lucide-react-native/icons/euro';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { z } from 'zod';

import { Arrive } from '../components/motion';
import { Page } from '../components/page';
import { EmptyState, ErrorState, Loading } from '../components/states';
import { Actions } from '../components/ui/actions';
import { Avatar } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { ChipGroup } from '../components/ui/chip-group';
import { FormErrors } from '../components/ui/form-errors';
import { Text } from '../components/ui/text';
import { TextField } from '../components/ui/text-field';
import { authClient } from '../features/auth/client';
import { askFor } from '../features/bookings/api';
import { chosen, countOf, period, type Range, today } from '../features/bookings/calendar';
import { CancellationPolicy } from '../features/bookings/cancellation-policy';
import { DatePicker } from '../features/bookings/date-picker';
import { DetailRow } from '../features/bookings/detail-row';
import { type Prefill, prefillFrom } from '../features/bookings/prefill';
import { photoUrl } from '../features/media/photo';
import { type Pet, usePets } from '../features/pets/api';
import { PetPicture } from '../features/pets/pet-picture';
import { SignedIn } from '../features/profile/signed-in';
import { findSitter, type PublicSitter } from '../features/search/api';
import { noindex } from '../features/seo/site';
import { euros } from '../features/sitter/money';
import { useDesktop } from '../hooks/use-desktop';

const services = ['boarding', 'visits', 'walks'] as const;

/** Asking a sitter for care: what, when and for whom. */
export const generateMetadata = () => noindex('Pedir reserva');

export default function Book() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    sitter: string;
    service?: string;
    from?: string;
    to?: string;
    pets?: string;
  }>();
  // A substitute for a cancelled booking arrives with the stay already filled in (spec 016).
  const prefill = prefillFrom(params);
  // Whoever has something to fill in first comes back here afterwards.
  const next = `/book?${Object.entries(params)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&')}`;
  const session = authClient.useSession();
  return (
    <SignedIn
      back={{ pathname: '/sitters/[id]', params: { id: params.sitter } }}
      title={t('bookings.ask')}
    >
      {(me) =>
        session.data?.user.id === params.sitter ? (
          // Nobody books themselves: they were signed out when they pressed it (spec 036).
          <Redirect href={{ pathname: '/sitters/[id]', params: { id: params.sitter } }} />
        ) : me.profile ? (
          <Load id={params.sitter} prefill={prefill} next={next} />
        ) : (
          <Redirect href={{ pathname: '/profile', params: { next } }} />
        )
      }
    </SignedIn>
  );
}

function Load({ id, prefill, next }: { id: string; prefill: Prefill; next: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { state: pets, reload } = usePets();
  const [sitter, setSitter] = useState<Awaited<ReturnType<typeof findSitter>> | null>(null);
  const find = useCallback(() => findSitter(id).then(setSitter), [id]);
  useEffect(() => {
    find();
  }, [find]);
  const back = { pathname: '/sitters/[id]', params: { id } } as const;

  if (sitter && 'data' in sitter && pets && 'data' in pets) {
    const welcome = pets.data.pets.filter((pet) => takes(sitter.data, pet));
    if (welcome.length > 0) return <Form sitter={sitter.data} pets={welcome} prefill={prefill} />;
    return (
      <Page back={back} title={t('bookings.ask')}>
        <Text className="text-base">{t('bookings.noPets')}</Text>
        <Actions
          primary={
            pets.data.pets.length > 0 ? (
              <Button label={t('pets.mine')} onPress={() => router.push('/pets')} />
            ) : (
              <Button
                label={t('pets.add')}
                onPress={() => router.push({ pathname: '/pet', params: { next } })}
              />
            )
          }
        />
      </Page>
    );
  }
  // They were there a moment ago, or the link is old: trying again would not bring them back.
  if (sitter && 'failure' in sitter && sitter.failure === 'notFound') {
    return (
      <Page back={back} title={t('bookings.ask')}>
        <EmptyState
          title={t('errors.bookingSitterGone')}
          action={{ label: t('bookings.findAnother'), onPress: () => router.push('/search') }}
        />
      </Page>
    );
  }
  const failure = [sitter, pets].find((one) => one && 'failure' in one);
  return (
    <Page back={back} title={t('bookings.ask')}>
      {failure && 'failure' in failure ? (
        <ErrorState
          message={t(`errors.${failure.failure}`)}
          retry={() => {
            find();
            reload();
          }}
        />
      ) : (
        <Loading />
      )}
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

function Form({ sitter, pets, prefill }: { sitter: PublicSitter; pets: Pet[]; prefill: Prefill }) {
  const { t } = useTranslation();
  const router = useRouter();
  const offered = services.filter((service) => sitter.prices[service] !== null);
  const [range, setRange] = useState<Range>(prefill.range ?? { from: null, to: null });
  const prefilled = pets.filter((pet) => prefill.petIds.includes(pet.id)).map((pet) => pet.id);
  const [failure, setFailure] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      service: offered.find((one) => one === prefill.service) ?? offered[0],
      petIds: prefilled.length > 0 ? prefilled : pets.length === 1 ? pets.map((pet) => pet.id) : [],
      message: '',
    },
  });
  const [service, petIds] = useWatch({ control, name: ['service', 'petIds'] });
  const nights = service === 'boarding';
  const stay = chosen(range, nights);
  const count = stay ? countOf(stay, nights) : 0;
  const unit = (service && sitter.prices[service]) || 0;

  // A stay picked for one service need not make sense for another. Not when the form opens: it may
  // come with the stay of a cancelled booking already in it.
  const opened = useRef(true);
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the service changes.
  useEffect(() => {
    if (opened.current) {
      opened.current = false;
      return;
    }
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

  const desktop = useDesktop();
  const ready = Boolean(stay) && petIds.length > 0;
  const total = euros(unit * count * petIds.length);
  // The phone's and the desktop's are both on the page, one of them hidden: only the other says it.
  const action = (disabled: boolean, beside: boolean) => (
    <>
      {beside === desktop ? <FormErrors failure={failure} /> : null}
      <Actions
        wide
        primary={
          <Button
            label={t('bookings.send')}
            onPress={send}
            loading={formState.isSubmitting}
            disabled={disabled}
          />
        }
      />
      <Text className="text-center text-sm">{t('bookings.noCharge')}</Text>
    </>
  );
  // At the bottom of a phone, as before.
  const summary = (
    <View className="gap-3">
      {stay && ready ? (
        <View className="flex-row items-end justify-between gap-3">
          <View className="flex-1">
            <Text className="text-sm" numberOfLines={1}>
              {`${period(stay.from, stay.to)} · ${t(nights ? 'bookings.nights' : 'bookings.days', { count })} · ${t('bookings.animals', { count: petIds.length })}`}
            </Text>
            <Arrive value={total}>
              <Text variant="headline">{t('bookings.total', { amount: total })}</Text>
            </Arrive>
          </View>
        </View>
      ) : null}
      {action(false, false)}
    </View>
  );
  // Next to the form on a desktop.
  const sideSummary = (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <Avatar size="md" uri={sitter.photo && photoUrl(sitter.photo)} name={sitter.firstName} />
        <View className="flex-1">
          <Text variant="title" numberOfLines={1}>
            {`${sitter.firstName} ${sitter.lastInitial}.`}
          </Text>
          <Text className="text-sm">{sitter.city}</Text>
        </View>
      </View>
      <DetailRow
        icon={Briefcase}
        label={t('bookings.detail.service')}
        value={service ? t(`sitter.${service}`) : undefined}
      />
      <DetailRow
        icon={CalendarDays}
        label={t('bookings.detail.dates')}
        value={stay ? period(stay.from, stay.to) : t('bookings.chooseDays')}
      >
        {stay ? (
          <Text className="text-sm">
            {t(nights ? 'bookings.nights' : 'bookings.days', { count })}
          </Text>
        ) : null}
      </DetailRow>
      {pets
        .filter((pet) => petIds.includes(pet.id))
        .map((pet) => (
          <DetailRow
            key={pet.id}
            picture={<PetPicture size="sm" pet={pet} />}
            label={t('bookings.detail.pet')}
            value={pet.name}
          />
        ))}
      {ready ? (
        <View className="border-mist border-t pt-3">
          <DetailRow icon={Euro} label={t('bookings.detail.total')}>
            <Arrive value={total}>
              <Text variant="headline">{total}</Text>
            </Arrive>
            {count * petIds.length > 1 ? (
              <Text className="text-sm">
                {[
                  t(nights ? 'bookings.nights' : 'bookings.days', { count }),
                  ...(petIds.length > 1 ? [t('bookings.animals', { count: petIds.length })] : []),
                  euros(unit),
                ].join(' × ')}
              </Text>
            ) : null}
          </DetailRow>
        </View>
      ) : null}
      {action(!ready, true)}
    </View>
  );

  return (
    <Page
      back={{ pathname: '/sitters/[id]', params: { id: sitter.id } }}
      title={t('bookings.askTo', { name: sitter.firstName })}
      footer={summary}
      aside={
        <>
          {sideSummary}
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
        options={pets.map((pet) => ({
          value: pet.id,
          label: pet.name,
          picture: <PetPicture size="sm" pet={pet} />,
        }))}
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
