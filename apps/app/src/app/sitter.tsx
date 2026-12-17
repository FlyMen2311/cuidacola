import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Screen } from '../components/screen';
import { Loading } from '../components/states';
import { Button } from '../components/ui/button';
import { ChipGroup } from '../components/ui/chip-group';
import { TextField } from '../components/ui/text-field';
import { GalleryCard } from '../features/gallery/gallery-card';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';
import { type Offer, storeOffer, useMyOffer } from '../features/sitter/api';
import { typed } from '../features/sitter/money';
import { offerSchema } from '../features/sitter/schema';

const services = ['boarding', 'visits', 'walks'] as const;
const pets = ['dog', 'cat', 'other'] as const;
const sizes = ['small', 'medium', 'large'] as const;
const days = ['1', '2', '3', '4', '5', '6', '7'] as const;

/** What a sitter offers: services and prices, which animals and which days. */
export const generateMetadata = () => noindex('Mi oferta de cuidador');

export default function Sitter() {
  const { t } = useTranslation();
  return (
    <SignedIn title={t('offer.title')}>
      {(me) => (me.profile?.sitterEnabled ? <Load /> : <Redirect href="/account" />)}
    </SignedIn>
  );
}

function Load() {
  const { t } = useTranslation();
  const state = useMyOffer();

  if (state && 'data' in state) return <OfferForm offer={state.data.offer} />;
  return (
    <Screen back="/account" title={t('offer.title')} error={state && t(`errors.${state.failure}`)}>
      {state ? null : <Loading />}
    </Screen>
  );
}

function OfferForm({ offer }: { offer: Offer | null }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const price = (cents: number | null | undefined) => (cents ? typed(cents) : '');
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(offerSchema),
    defaultValues: {
      description: offer?.description ?? '',
      boarding: price(offer?.prices.boarding),
      visits: price(offer?.prices.visits),
      walks: price(offer?.prices.walks),
      pets: offer?.pets ?? [],
      dogSizes: offer?.dogSizes ?? [],
      maxPets: String(offer?.maxPets ?? 1),
      weekdays: offer?.weekdays.map(String) ?? [],
    },
  });
  const takesDogs = useWatch({ control, name: 'pets' }).includes('dog');

  const send = handleSubmit(async ({ boarding, visits, walks, weekdays, dogSizes, ...rest }) => {
    const saved = await storeOffer({
      ...rest,
      prices: { boarding, visits, walks },
      dogSizes: rest.pets.includes('dog') ? dogSizes : [],
      weekdays: weekdays.map(Number),
    });
    if ('failure' in saved) return setFailure(saved.failure);
    router.dismissTo('/account');
  });

  return (
    <Screen
      back="/account"
      title={t('offer.title')}
      subtitle={t('offer.subtitle')}
      error={failure && t(`errors.${failure}`)}
    >
      <GalleryCard />
      <TextField
        control={control}
        name="description"
        label={t('offer.description')}
        hint={t('offer.descriptionHint')}
        multiline
        maxLength={1000}
      />
      {services.map((service) => (
        <TextField
          key={service}
          control={control}
          name={service}
          label={t(`offer.price.${service}`)}
          hint={t('offer.priceHint')}
          keyboardType="decimal-pad"
          maxLength={6}
        />
      ))}
      <ChipGroup
        control={control}
        name="pets"
        label={t('offer.pets')}
        options={pets.map((value) => ({ value, label: t(`offer.pet.${value}`) }))}
      />
      {takesDogs ? (
        <ChipGroup
          control={control}
          name="dogSizes"
          label={t('offer.dogSizes')}
          options={sizes.map((value) => ({ value, label: t(`offer.size.${value}`) }))}
        />
      ) : null}
      <TextField
        control={control}
        name="maxPets"
        label={t('offer.maxPets')}
        keyboardType="number-pad"
        maxLength={2}
      />
      <ChipGroup
        control={control}
        name="weekdays"
        label={t('offer.weekdays')}
        options={days.map((value) => ({
          value,
          label: t(`offer.dayShort.${value}`),
          name: t(`offer.day.${value}`),
        }))}
      />
      <Button label={t('offer.save')} onPress={send} loading={formState.isSubmitting} />
    </Screen>
  );
}
