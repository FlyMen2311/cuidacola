import Search from 'lucide-react-native/icons/search';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../../components/motion';
import { Text } from '../../../components/ui/text';
import { useThemeColor } from '../../../hooks/use-theme-color';

/**
 * «Search this area», over the top of the map. It appears once someone has moved the map, because
 * until then the results are already what is in view.
 */
export function AreaButton({
  visible,
  loading,
  onPress,
}: {
  visible: boolean;
  loading: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const surface = useThemeColor('surface');
  if (!visible) return null;

  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 top-12 items-center lg:top-3">
      <PressableScale
        accessibilityRole="button"
        accessibilityState={{ busy: loading, disabled: loading }}
        disabled={loading}
        onPress={onPress}
        className="flex-row items-center gap-2 rounded-full bg-forest px-5 py-3 shadow-card"
      >
        <Search size={18} color={surface} />
        <Text className="font-semibold text-surface">
          {loading ? t('search.searching') : t('search.thisArea')}
        </Text>
      </PressableScale>
    </View>
  );
}
