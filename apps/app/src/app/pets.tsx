import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Rise } from '../components/motion';
import { Screen } from '../components/screen';
import { EmptyState, ErrorState, Loading } from '../components/states';
import { AddPetCard } from '../features/pets/add-pet-card';
import { usePets } from '../features/pets/api';
import { PetCard } from '../features/pets/pet-card';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';

export const generateMetadata = () => noindex('Mis mascotas');

export default function Pets() {
  const { t } = useTranslation();
  return (
    <SignedIn back="/account" title={t('pets.title')}>
      {() => <PetList />}
    </SignedIn>
  );
}

function PetList() {
  const { t } = useTranslation();
  const router = useRouter();
  const { state, reload } = usePets();
  const pets = state && 'data' in state ? state.data.pets : null;

  return (
    <Screen account columns back="/account" title={t('pets.title')}>
      {state && 'failure' in state ? (
        <View className="lg:col-span-full">
          <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />
        </View>
      ) : null}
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
        <Rise key={pet.id} order={index} className="lg:flex-1">
          <PetCard pet={pet} />
        </Rise>
      ))}
      {pets?.length ? (
        <Rise order={pets.length} className="lg:flex-1">
          <AddPetCard />
        </Rise>
      ) : null}
    </Screen>
  );
}
