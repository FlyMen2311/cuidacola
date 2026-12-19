import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale, Rise } from '../components/motion';
import { Screen } from '../components/screen';
import { EmptyState, Loading } from '../components/states';
import { Button } from '../components/ui/button';
import { Text } from '../components/ui/text';
import { type Pet, usePets } from '../features/pets/api';
import { PetPicture } from '../features/pets/pet-picture';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';

export const generateMetadata = () => noindex('Mis mascotas');

export default function Pets() {
  const { t } = useTranslation();
  return <SignedIn title={t('pets.title')}>{() => <PetList />}</SignedIn>;
}

function PetList() {
  const { t } = useTranslation();
  const router = useRouter();
  const { state } = usePets();
  const pets = state && 'data' in state ? state.data.pets : null;

  return (
    <Screen
      account
      columns
      back="/account"
      title={t('pets.title')}
      error={state && 'failure' in state ? t(`errors.${state.failure}`) : null}
    >
      {state ? null : (
        <View className="lg:col-span-full">
          <Loading rows={3} />
        </View>
      )}
      {pets?.length === 0 ? (
        <View className="lg:col-span-full">
          <EmptyState
            title={t('pets.emptyTitle')}
            text={t('pets.empty')}
            action={{ label: t('pets.add'), onPress: () => router.push('/pet') }}
          />
        </View>
      ) : null}
      {pets?.map((pet, index) => (
        <Rise key={pet.id} order={index}>
          <PetCard pet={pet} />
        </Rise>
      ))}
      {pets?.length ? (
        <View className="lg:col-span-full">
          <Button label={t('pets.add')} onPress={() => router.push('/pet')} />
        </View>
      ) : null}
    </Screen>
  );
}

function PetCard({ pet }: { pet: Pet }) {
  const { t } = useTranslation();
  const router = useRouter();
  const age = pet.birthYear === null ? null : new Date().getFullYear() - pet.birthYear;
  const details = [
    t(`pets.species.${pet.species}`),
    pet.size ? t(`pets.size.${pet.size}`) : null,
    age === null ? null : t('pets.age', { count: age }),
  ];

  return (
    <PressableScale
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/pet', params: { id: pet.id } })}
      className="flex-row items-center gap-4 rounded-card bg-surface p-4 shadow-card"
    >
      <PetPicture pet={pet} />
      <View className="flex-1">
        <Text variant="title">{pet.name}</Text>
        <Text className="text-sm">{details.filter(Boolean).join(' · ')}</Text>
      </View>
    </PressableScale>
  );
}
