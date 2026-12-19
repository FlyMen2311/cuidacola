import { removePetPhoto } from '@cuidacola/api-client';
import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '../components/screen';
import { Loading } from '../components/states';
import { Button } from '../components/ui/button';
import { ChipGroup } from '../components/ui/chip-group';
import { TextField } from '../components/ui/text-field';
import { choosePhoto, deletePhoto, type PhotoFailure } from '../features/media/photo';
import { erasePet, type Pet, storePet, usePets } from '../features/pets/api';
import { PetPicture } from '../features/pets/pet-picture';
import { petSchema } from '../features/pets/schema';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';

const species = ['dog', 'cat', 'other'] as const;
const sizes = ['small', 'medium', 'large'] as const;

/** Adds a pet, and edits it afterwards. */
export const generateMetadata = () => noindex('Mascota');

export default function PetScreen() {
  return <SignedIn>{() => <Load />}</SignedIn>;
}

function Load() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, reload } = usePets();

  if (!state || 'failure' in state) {
    return (
      <Screen
        account
        back="/pets"
        title={t('pets.title')}
        error={state && t(`errors.${state.failure}`)}
      >
        {state ? null : <Loading />}
      </Screen>
    );
  }
  const pet = state.data.pets.find((one) => one.id === id);
  if (id && !pet) return <Redirect href="/pets" />;
  return <PetForm key={id ?? 'new'} pet={pet} reload={reload} />;
}

function PetForm({ pet, reload }: { pet?: Pet; reload: () => Promise<void> }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(petSchema),
    defaultValues: {
      name: pet?.name ?? '',
      // Nothing is chosen for them: validation asks.
      species: (pet?.species ?? '') as Pet['species'],
      size: pet?.size ?? ('' as const),
      birthYear: pet?.birthYear?.toString() ?? '',
      notes: pet?.notes ?? '',
    },
  });
  const isDog = useWatch({ control, name: 'species' }) === 'dog';

  const send = handleSubmit(async ({ size, notes, ...values }) => {
    const saved = await storePet(pet?.id, {
      ...values,
      size: isDog && size ? size : null,
      notes: notes.trim() || null,
    });
    if ('failure' in saved) return setFailure(saved.failure);
    // A new pet stays on screen, so that its photo can be added.
    if (pet) router.dismissTo('/pets');
    else router.replace({ pathname: '/pet', params: { id: saved.data.id } });
  });

  const changePhoto = async (change: () => Promise<PhotoFailure | null>) => {
    setUploading(true);
    setFailure(await change());
    await reload();
    setUploading(false);
  };

  const erase = async (id: string) => {
    const result = await erasePet(id);
    if (result === 'done') router.dismissTo('/pets');
    else setFailure(result);
  };

  return (
    <Screen
      account
      back="/pets"
      title={pet ? pet.name : t('pets.add')}
      error={failure && t(`errors.${failure}`)}
    >
      {pet ? (
        <View className="items-center gap-1">
          <PetPicture pet={pet} />
          <View className="flex-row flex-wrap justify-center">
            <Button
              variant="ghost"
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
        </View>
      ) : null}
      <TextField control={control} name="name" label={t('pets.name')} />
      <ChipGroup
        single
        control={control}
        name="species"
        label={t('pets.kind')}
        options={species.map((value) => ({ value, label: t(`pets.species.${value}`) }))}
      />
      {isDog ? (
        <ChipGroup
          single
          control={control}
          name="size"
          label={t('pets.sizeLabel')}
          options={sizes.map((value) => ({ value, label: t(`pets.size.${value}`) }))}
        />
      ) : null}
      <TextField
        control={control}
        name="birthYear"
        label={t('pets.birthYear')}
        keyboardType="number-pad"
        maxLength={4}
      />
      <TextField
        control={control}
        name="notes"
        label={t('pets.notes')}
        hint={t('pets.notesHint')}
        multiline
        maxLength={1000}
      />
      <Button label={t('pets.save')} onPress={send} loading={formState.isSubmitting} />
      {pet && !confirming ? (
        <Button variant="critical" label={t('pets.delete')} onPress={() => setConfirming(true)} />
      ) : null}
      {pet && confirming ? (
        <View className="gap-2">
          <Button variant="danger" label={t('pets.confirmDelete')} onPress={() => erase(pet.id)} />
          <Button variant="ghost" label={t('data.cancel')} onPress={() => setConfirming(false)} />
        </View>
      ) : null}
    </Screen>
  );
}
