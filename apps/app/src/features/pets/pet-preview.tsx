import Eye from 'lucide-react-native/icons/eye';
import HeartPulse from 'lucide-react-native/icons/heart-pulse';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PetBadge } from '../../components/illustrations/pet-badge';
import { Avatar } from '../../components/ui/avatar';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import { photoUrl } from '../media/photo';
import type { Pet } from './api';

/** The age a year of birth gives today, or nothing when it is empty or impossible. */
export function ageOf(year: string): number | null {
  if (!/^\d{4}$/.test(year)) return null;
  const age = new Date().getFullYear() - Number(year);
  return age >= 0 && age <= 40 ? age : null;
}

type Values = {
  name: string;
  species: Pet['species'] | '';
  size: Pet['size'] | '';
  birthYear: string;
  notes: string;
};

/**
 * The card a sitter will see of this pet, made from what the form holds right now (spec 024, D5). Only to look
 * at: hidden from screen readers, which read the form itself.
 */
export function PetPreview({ values, photo }: { values: Values; photo: string | null }) {
  const { t } = useTranslation();
  const muted = useThemeColor('muted');
  const coral = useThemeColor('coral');
  const age = ageOf(values.birthYear);
  const tags = [
    values.species ? t(`pets.species.${values.species}`) : null,
    values.species === 'dog' && values.size ? t(`pets.size.${values.size}`) : null,
    age === null ? null : t('pets.age', { count: age }),
  ].filter(Boolean);
  const name = values.name.trim();
  const care = values.notes.trim();

  return (
    <View className="gap-2">
      <View className="min-h-6 flex-row items-center gap-2">
        <Eye size={16} color={muted} />
        <Text className="font-semibold text-sm">{t('pets.previewLabel')}</Text>
      </View>
      <View
        testID="pet-preview"
        aria-hidden
        className="overflow-hidden rounded-card bg-surface shadow-card"
      >
        {/* The brand's band, with its circles. */}
        <View className="h-24 overflow-hidden bg-forest">
          <View className="absolute -top-10 -right-6 h-32 w-32 rounded-full bg-forest-deep opacity-60" />
          <View className="absolute top-10 left-1/3 h-20 w-20 rounded-full bg-sun opacity-25" />
        </View>
        <View className="-mt-12 gap-3 px-5 pb-5">
          <View className="self-start rounded-full border-4 border-surface bg-surface">
            {photo ? (
              <Avatar uri={photoUrl(photo)} name={name || '?'} />
            ) : values.species === 'dog' || values.species === 'cat' ? (
              <PetBadge kind={values.species} size={88} />
            ) : (
              <View className="h-22 w-22 items-center justify-center rounded-full bg-sun-soft">
                <Text variant="headline">{(name[0] ?? '?').toUpperCase()}</Text>
              </View>
            )}
          </View>
          <Text variant="headline" numberOfLines={1} className={name ? '' : 'text-muted'}>
            {name || t('pets.previewName')}
          </Text>
          {tags.length ? (
            <View className="flex-row flex-wrap gap-2">
              {tags.map((tag) => (
                <View key={tag} className="rounded-full bg-forest-soft px-3 py-1">
                  <Text className="font-semibold text-forest-deep text-sm">{tag}</Text>
                </View>
              ))}
            </View>
          ) : null}
          <View className="flex-row gap-3 rounded-control bg-cream p-3">
            <HeartPulse size={18} color={coral} />
            <View className="flex-1 gap-0.5">
              <Text className="font-semibold text-xs">{t('pets.careLabel')}</Text>
              <Text className={`text-sm ${care ? 'text-ink' : ''}`}>
                {care || t('pets.noCare')}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
