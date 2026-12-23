import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, useRouter } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useSaved } from '../components/saved-notice';
import { Screen } from '../components/screen';
import { ErrorState, Loading } from '../components/states';
import { Button } from '../components/ui/button';
import { ChipGroup } from '../components/ui/chip-group';
import { FormErrors } from '../components/ui/form-errors';
import { Text } from '../components/ui/text';
import { TextField } from '../components/ui/text-field';
import { GalleryCard } from '../features/gallery/gallery-card';
import { useMyGallery } from '../features/gallery/use-gallery';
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
    <SignedIn back="/account" title={t('offer.title')}>
      {(me) => (me.profile?.sitterEnabled ? <OfferForm me={me} /> : <Redirect href="/account" />)}
    </SignedIn>
  );
}

const service = (cents: number | null | undefined) => ({
  on: Boolean(cents),
  price: cents ? typed(cents) : '',
});
const written = (offer: Offer | null) => ({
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
});

/**
 * One screen from the first moment, with the offer coming into it: a screen for loading and another for the
 * form would make the menu beside them twice, and a click on it in between would be lost.
 */
function OfferForm({ me }: { me: Me }) {
  const desktop = useDesktop();
  const { t } = useTranslation();
  const router = useRouter();
  const said = useSaved();
  const { state, reload } = useMyOffer();
  const loaded = state && 'data' in state ? state.data : null;
  const [failure, setFailure] = useState<string | null>(null);
  const { control, handleSubmit, formState, clearErrors } = useForm({
    resolver: zodResolver(offerSchema),
    defaultValues: written(null),
    values: loaded ? written(loaded.offer) : undefined,
    resetOptions: { keepDirtyValues: true },
  });
  // The values come in after the render that brings them: the fields wait for that one, because Android
  // draws a text that changes later with its lines too close.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(Boolean(loaded)), [loaded]);
  // On a phone the photos go over the fields: arriving later, they would push them down (spec 042).
  const { gallery, unread } = useMyGallery();
  const photosKnown = desktop || gallery !== null || unread !== null;
  const values = useWatch({ control });
  const takesDogs = (values.pets ?? []).includes('dog');
  // Without dogs their sizes are not asked for: what was wrong with them is not either.
  useEffect(() => {
    if (!takesDogs) clearErrors('dogSizes');
  }, [takesDogs, clearErrors]);

  const send = handleSubmit(async ({ services, weekdays, dogSizes, ...rest }) => {
    const saved = await storeOffer({
      ...rest,
      prices: services,
      dogSizes: rest.pets.includes('dog') ? dogSizes : [],
      weekdays: weekdays.map(Number),
    });
    if ('failure' in saved) return setFailure(saved.failure);
    said();
    router.dismissTo('/account');
  });

  return (
    <Screen
      account
      back="/account"
      title={t('offer.title')}
      subtitle={t('offer.subtitle')}
      side={
        desktop && ready ? (
          <OfferPreview
            me={me}
            gallery={gallery}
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
      {ready && photosKnown ? (
        <>
          {/* On a desktop the photos have their own line in the menu beside it (spec 024, D10). */}
          {desktop ? null : <GalleryCard gallery={gallery} />}
          <Part title={t('offer.partAbout')}>
            <TextField
              control={control}
              name="description"
              label={t('offer.description')}
              hint={t('offer.descriptionHint')}
              multiline
              maxLength={1000}
            />
          </Part>
          <Part title={t('offer.partServices')}>
            <ServicePrices
              control={control}
              error={formState.errors.services?.boarding?.on?.message}
              clearErrors={clearErrors}
            />
          </Part>
          <Part title={t('offer.partPets')}>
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
          <Part title={t('offer.partDays')}>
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
          <FormErrors errors={formState.errors} failure={failure} />
          <Button label={t('offer.save')} onPress={send} loading={formState.isSubmitting} />
        </>
      ) : state && 'failure' in state ? (
        <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />
      ) : (
        <Loading />
      )}
    </Screen>
  );
}

/** A part of the offer: a card with its title, on a phone and on a desktop (spec 026). */
function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-4 rounded-card bg-surface p-6 shadow-card">
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}
