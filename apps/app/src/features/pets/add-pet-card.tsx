import { Link } from 'expo-router';
import Plus from 'lucide-react-native/icons/plus';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';

/**
 * The last card of the pets (spec 024, D7): a dashed outline with a «+», as wide as a column and as tall as
 * its row on a desktop, instead of a green bar that weighs more than the pets.
 */
export function AddPetCard() {
  const { t } = useTranslation();
  const forest = useThemeColor('forest');
  return (
    <Link href="/pet" asChild>
      <PressableScale
        wrapperClassName="lg:flex-1"
        className="min-h-20 flex-row items-center justify-center gap-3 rounded-card border-2 border-line border-dashed p-5 hover:bg-forest-soft lg:flex-1"
      >
        <View className="h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest-soft">
          <Plus size={26} color={forest} />
        </View>
        <Text numberOfLines={1} className="font-semibold text-base text-forest">
          {t('pets.add')}
        </Text>
      </PressableScale>
    </Link>
  );
}
