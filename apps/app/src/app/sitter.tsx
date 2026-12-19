import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '../components/screen';
import { Loading } from '../components/states';
import { Button } from '../components/ui/button';
import { ChipGroup } from '../components/ui/chip-group';
import { Text } from '../components/ui/text';
import { TextField } from '../components/ui/text-field';
import { GalleryCard } from '../features/gallery/gallery-card';
import type { Me } from '../features/profile/api';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';
import { type Offer, storeOffer, useMyOffer } from '../features/sitter/api';
import { typed } from '../features/sitter/money';
import { OfferPreview } from '../features/sitter/offer-preview';
import { offerSchema } from '../features/sitter/schema';
import { ServicePrices } from '../features/sitter/service-prices';
import { useDesktop } from '../hooks/use-desktop';

const pets = ['dog', 'cat', 'other'] as const;
const sizes = ['small', 'medium', 'large'] as const;
const days = ['1', '2', '3', '4', '5', '6', '7'] as const;

/** What a sitter offers: services and prices, which animals and which days. */
export const generateMetadata = () => noindex('Mi oferta de cuidador');

export default function Sitter() {
  const { t } = useTranslation();
  return (
    <SignedIn title={t('offer.title')}>
      {(me) => (me.profile?.sitterEnabled ? <Load me={me} /> : <Redirect href="/account" />)}
    </SignedIn>
  );
}

function Load({ me }: { me: Me }) {
  const { t } = useTranslation();
  const state = useMyOffer();

  if (state && 'data' in state) return <OfferForm me={me} offer={state.data.offer} />;
  return (
    <Screen
      account
      back="/account"
      title={t('offer.title')}
      error={state && t(`errors.${state.failure}`)}
    >
      {state ? null : <Loading />}
    </Screen>
  );
}

function OfferForm({ me, offer }: { me: Me; offer: Offer | null }) {
  const desktop = useDesktop();
  const { t } = useTranslation();
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const service = (cents: number | null | undefined) => ({
    on: Boolean(cents),
    price: cents ? typed(cents) : '',
  });
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(offerSchema),
    defaultValues: {
      description: offer?.description ?? '',
      services: {
        boarding: service(offer?.prices.boarding),
        visits: service(offer?.prices.visits),
        walks: service(offer?.prices.walks),
      },
      pets: offer?.pets ?? [],
      dogSizes: offer?.dogSizes ?? [],
      maxPets: String(offer?.maxPets ?? 1),
      weekdays: offer?.weekdays.map(String) ?? [],
    },
  });
  const values = useWatch({ control });
  const takesDogs = (values.pets ?? []).includes('dog');

  const send = handleSubmit(async ({ services, weekdays, dogSizes, ...rest }) => {
    const saved = await storeOffer({
      ...rest,
      prices: services,
      dogSizes: rest.pets.includes('dog') ? dogSizes : [],
      weekdays: weekdays.map(Number),
    });
    if ('failure' in saved) return setFailure(saved.failure);
    router.dismissTo('/account');
  });

  return (
    <Screen
      account
      back="/account"
      title={t('offer.title')}
      subtitle={t('offer.subtitle')}
      error={failure && t(`errors.${failure}`)}
      side={
        desktop ? (
          <OfferPreview
            me={me}
            values={{
              description: values.description ?? '',
              services: {
                boarding: { on: false, price: '', ...values.services?.boarding },
                visits: { on: false, price: '', ...values.services?.visits },
                walks: { on: false, price: '', ...values.services?.walks },
              },
              pets: (values.pets ?? []).filter(Boolean) as string[],
              weekdays: (values.weekdays ?? []).filter(Boolean) as string[],
            }}
          />
        ) : undefined
      }
    >
      {/* On a desktop the photos have their own line in the menu beside it (spec 024, D10). */}
      {desktop ? null : <GalleryCard />}
      <Part card={desktop} title={t('offer.partAbout')}>
        <TextField
          control={control}
          name="description"
          label={t('offer.description')}
          hint={t('offer.descriptionHint')}
          multiline
          maxLength={1000}
        />
      </Part>
      <Part card={desktop} title={t('offer.partServices')}>
        <ServicePrices control={control} error={formState.errors.services?.message} />
      </Part>
      <Part card={desktop} title={t('offer.partPets')}>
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
      </Part>
      <Part card={desktop} title={t('offer.partDays')}>
        <ChipGroup
          control={control}
          name="weekdays"
          oneLine
          label={t('offer.weekdays')}
          options={days.map((value) => ({
            value,
            label: t(`offer.dayShort.${value}`),
            name: t(`offer.day.${value}`),
          }))}
        />
      </Part>
      <Button label={t('offer.save')} onPress={send} loading={formState.isSubmitting} />
    </Screen>
  );
}

/** One part of the offer: in its own card on a desktop (spec 024, D10); on a phone, as it was. */
function Part({ card, title, children }: { card: boolean; title: string; children: ReactNode }) {
  if (!card) return <>{children}</>;
  return (
    <View className="gap-4 rounded-card bg-surface p-6 shadow-card">
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}
