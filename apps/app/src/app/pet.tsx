import { removePetPhoto } from '@cuidacola/api-client';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../components/motion';
import { useSaved } from '../components/saved-notice';
import { Screen } from '../components/screen';
import { ErrorState, Loading } from '../components/states';
import { Actions } from '../components/ui/actions';
import { Button } from '../components/ui/button';
import { FormErrors } from '../components/ui/form-errors';
import { Question, useAsked } from '../components/ui/question';
import { Text } from '../components/ui/text';
import { TextField } from '../components/ui/text-field';
import { nextPath } from '../features/auth/next';
import { choosePhoto, deletePhoto, type PhotoFailure } from '../features/media/photo';
import { erasePet, type Pet, storePet, usePets } from '../features/pets/api';
import { SizePicker, SpeciesPicker } from '../features/pets/pet-pickers';
import { PetPicture } from '../features/pets/pet-picture';
import { ageOf, PetPreview } from '../features/pets/pet-preview';
import { petSchema } from '../features/pets/schema';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';
import { useDesktop } from '../hooks/use-desktop';

/** Adds a pet, and edits it afterwards. */
export const generateMetadata = () => noindex('Mascota');

export default function PetScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  return (
    <SignedIn back="/pets" title={t(id ? 'pets.title' : 'pets.add')}>
      {() => <Load />}
    </SignedIn>
  );
}

function Load() {
  const { id, next } = useLocalSearchParams<{ id?: string; next?: string }>();
  return <PetForm key={id ?? 'new'} id={id} next={next} />;
}

const written = (pet?: Pet) => ({
  name: pet?.name ?? '',
  // Nothing is chosen for them: validation asks.
  species: (pet?.species ?? '') as Pet['species'],
  size: pet?.size ?? ('' as const),
  birthYear: pet?.birthYear?.toString() ?? '',
  notes: pet?.notes ?? '',
});

/**
 * One screen from the first moment, with the pet coming into it: a screen for loading and another for the
 * form would make the menu beside them twice, and a click on it in between would be lost. A new pet waits
 * for nothing.
 */
function PetForm({ id, next }: { id?: string; next?: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  // Someone who was asking for a booking adds their pet on the way (spec 036).
  const goingTo = next ? nextPath(next, '/pets') : null;
  const said = useSaved();
  const { state, reload } = usePets();
  const pet =
    id && state && 'data' in state ? state.data.pets.find((one) => one.id === id) : undefined;
  // Each is said next to what was pressed: the photo is at the top, and the buttons are far from it.
  const [failure, setFailure] = useState<{ of: 'photo' | 'save' | 'delete'; why: string } | null>(
    null,
  );
  const failed = (of: 'photo' | 'save' | 'delete') => (failure?.of === of ? failure.why : null);
  const [uploading, setUploading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [erasing, setErasing] = useState(false);
  const { question, back } = useAsked(confirming);
  const { control, handleSubmit, formState, clearErrors } = useForm({
    resolver: zodResolver(petSchema),
    defaultValues: written(),
    values: pet ? written(pet) : undefined,
    resetOptions: { keepDirtyValues: true },
  });
  // The values come in after the render that brings them: the fields wait for that one, because Android
  // draws a text that changes later with its lines too close.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(Boolean(pet)), [pet]);
  const values = useWatch({ control });
  const isDog = values.species === 'dog';
  // Only a dog has a size: what was wrong with it goes with it.
  useEffect(() => {
    if (!isDog) clearErrors('size');
  }, [isDog, clearErrors]);
  const desktop = useDesktop();

  const send = handleSubmit(async ({ size, notes, ...values }) => {
    const saved = await storePet(pet?.id, {
      ...values,
      size: isDog && size ? size : null,
      notes: notes.trim() || null,
    });
    if ('failure' in saved) return setFailure({ of: 'save', why: saved.failure });
    said();
    // A new pet stays on screen, so that its photo can be added.
    if (pet) goingTo ? router.replace(goingTo) : router.dismissTo('/pets');
    else
      router.replace({
        pathname: '/pet',
        params: { id: saved.data.id, ...(next && { next }) },
      });
  });

  const changePhoto = async (change: () => Promise<PhotoFailure | null>) => {
    setUploading(true);
    const why = await change();
    setFailure(why && { of: 'photo', why });
    await reload();
    setUploading(false);
  };

  const erase = async (id: string) => {
    setErasing(true);
    const result = await erasePet(id);
    setErasing(false);
    if (result === 'done') router.dismissTo('/pets');
    else setFailure({ of: 'delete', why: result });
  };

  const photoButtons = pet ? (
    <View className="flex-row flex-wrap justify-center gap-2">
      <Button
        variant={desktop ? 'soft' : 'ghost'}
        label={t(pet.photo ? 'account.changePhoto' : 'account.addPhoto')}
        loading={uploading}
        onPress={() => changePhoto(() => choosePhoto(`/v1/me/pets/${pet.id}/photo`))}
      />
      {pet.photo ? (
        <Button
          variant="ghost"
          label={t('account.removePhoto')}
          onPress={() =>
            changePhoto(() => deletePhoto(() => removePetPhoto({ path: { id: pet.id } })))
          }
        />
      ) : null}
    </View>
  ) : null;

  // First of all, because saving leaves them at the top of the page.
  const goOn =
    pet && goingTo ? (
      <View className="gap-4 rounded-card bg-forest-soft p-6">
        <Text className="text-ink">{t('pets.goOnHint')}</Text>
        <Actions
          primary={<Button label={t('pets.goOn')} onPress={() => router.replace(goingTo)} />}
        />
      </View>
    ) : null;

  const deleting =
    pet && confirming ? (
      <Question ref={question} label={t('pets.delete')}>
        <FormErrors failure={failed('delete')} />
        <View className="flex-row flex-wrap gap-2">
          <Button
            variant="danger"
            label={t('pets.confirmDelete')}
            loading={erasing}
            onPress={() => erase(pet.id)}
          />
          <Button
            variant="ghost"
            label={t('data.cancel')}
            onPress={() => {
              setFailure(null);
              setConfirming(false);
            }}
          />
        </View>
      </Question>
    ) : pet ? (
      <Button
        ref={back}
        variant="critical"
        label={t('pets.delete')}
        onPress={() => setConfirming(true)}
      />
    ) : null;

  // The same card in two parts on a phone and on a desktop (spec 026); a desktop adds beside it the card a sitter
  // will see (spec 024, D5), a phone puts the photo above it.
  const form = (
    <View className="gap-6 rounded-card bg-surface p-6 shadow-card">
      <View className="gap-4">
        <Text variant="title" accessibilityRole="header">
          {t('pets.who')}
        </Text>
        <TextField control={control} name="name" label={t('pets.name')} />
        <SpeciesPicker control={control} name="species" label={t('pets.kind')} />
        {isDog ? <SizePicker control={control} name="size" label={t('pets.sizeLabel')} /> : null}
        <View className="flex-row items-start gap-3">
          <View className="flex-1">
            <TextField
              control={control}
              name="birthYear"
              label={t('pets.birthYear')}
              keyboardType="number-pad"
              maxLength={4}
            />
          </View>
          {ageOf(values.birthYear ?? '') === null ? null : (
            <View className="mt-9 rounded-full bg-sun-soft px-3 py-2">
              <Text className="font-semibold text-ink text-sm">
                {t('pets.age', { count: ageOf(values.birthYear ?? '') ?? 0 })}
              </Text>
            </View>
          )}
        </View>
      </View>
      <View className="h-px bg-mist" />
      <View className="gap-4">
        <Text variant="title" accessibilityRole="header">
          {t('pets.whatToKnow')}
        </Text>
        <TextField
          control={control}
          name="notes"
          label={t('pets.notes')}
          hint={t('pets.notesHintLong')}
          multiline
          maxLength={1000}
        />
      </View>
      <FormErrors errors={formState.errors} failure={failed('save')} />
      <View className="flex-row flex-wrap items-center justify-end gap-3">
        <Link href="/pets" asChild>
          <PressableScale className="min-h-13 flex-row items-center justify-center rounded-full px-6 hover:bg-forest-soft">
            <Text className="font-heading text-base text-forest">{t('pets.cancel')}</Text>
          </PressableScale>
        </Link>
        <Button label={t('pets.save')} onPress={send} loading={formState.isSubmitting} />
      </View>
    </View>
  );

  if (id && state && 'data' in state && !pet) return <Redirect href="/pets" />;
  const photoFailure = failed('photo');
  const title = pet ? pet.name : t(id ? 'pets.title' : 'pets.add');
  const waiting =
    !id || ready ? null : state && 'failure' in state ? (
      <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />
    ) : (
      <Loading />
    );

  if (desktop) {
    return (
      <Screen
        account
        back="/pets"
        title={title}
        error={photoFailure && t(`errors.${photoFailure}`)}
        side={
          waiting ? undefined : (
            <View className="gap-2">
              <PetPreview
                values={{
                  name: values.name ?? '',
                  species: values.species ?? '',
                  size: values.size ?? '',
                  birthYear: values.birthYear ?? '',
                  notes: values.notes ?? '',
                }}
                photo={pet?.photo ?? null}
              />
              {photoButtons}
            </View>
          )
        }
      >
        {goOn}
        {waiting ?? form}
        {deleting ? <View className="items-start">{deleting}</View> : null}
      </Screen>
    );
  }

  return (
    <Screen account back="/pets" title={title} error={photoFailure && t(`errors.${photoFailure}`)}>
      {goOn}
      {pet ? (
        <View className="items-center gap-1">
          <PetPicture pet={pet} />
          {photoButtons}
        </View>
      ) : null}
      {waiting ?? form}
      {deleting}
    </Screen>
  );
}
