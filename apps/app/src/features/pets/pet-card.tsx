import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';
import type { Pet } from './api';
import { PetPicture } from './pet-picture';

/** What a pet is: species and size in a line and, if known, its age in another, so that neither breaks. */
function usePetDetails() {
  const { t } = useTranslation();
  return (pet: Pick<Pet, 'species' | 'size' | 'birthYear'>) => {
    const age = pet.birthYear === null ? null : new Date().getFullYear() - pet.birthYear;
    return [
      [t(`pets.species.${pet.species}`), pet.size && t(`pets.size.${pet.size}`)]
        .filter(Boolean)
        .join(' · '),
      age === null || age < 0 ? null : t('pets.age', { count: age }),
    ].filter((line) => line !== null);
  };
}

/**
 * A pet of the account (spec 024, D4): its picture, what it is and the first line of its care, which is
 * what a sitter needs to know first. On a desktop the cards of a row are as tall as the tallest.
 */
export function PetCard({ pet }: { pet: Pet }) {
  const { t } = useTranslation();
  const router = useRouter();
  const details = usePetDetails();
  const care = pet.notes
    ?.split('\n')
    .find((line) => line.trim())
    ?.trim();

  return (
    <PressableScale
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/pet', params: { id: pet.id } })}
      wrapperClassName="lg:flex-1"
      className="gap-3 rounded-card bg-surface p-5 shadow-card lg:flex-1"
    >
      <View className="flex-row items-center gap-4">
        <PetPicture pet={pet} />
        <View className="flex-1 gap-0.5">
          <Text variant="title" numberOfLines={1}>
            {pet.name}
          </Text>
          {details(pet).map((line) => (
            <Text key={line} className="text-sm">
              {line}
            </Text>
          ))}
        </View>
      </View>
      {/* Always there, so that a card without care says so instead of leaving a gap in its row. */}
      <View className="gap-0.5 rounded-control bg-cream px-3 py-2">
        <Text className="font-semibold text-xs">{t('pets.careLabel')}</Text>
        <Text numberOfLines={1} className={`text-sm ${care ? 'text-ink' : ''}`}>
          {care ?? t('pets.noCare')}
        </Text>
      </View>
      <Text className="mt-auto hidden font-semibold text-forest text-sm lg:flex">
        {t('pets.edit')}
      </Text>
    </PressableScale>
  );
}
