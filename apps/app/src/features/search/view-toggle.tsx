import List from 'lucide-react-native/icons/list';
import MapIcon from 'lucide-react-native/icons/map';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';

export type ResultsView = 'list' | 'map';

/** Two ways to look at the same results. */
export function ViewToggle({
  value,
  onChange,
}: {
  value: ResultsView;
  onChange: (next: ResultsView) => void;
}) {
  const { t } = useTranslation();
  const forest = useThemeColor('forest');
  const surface = useThemeColor('surface');

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('search.viewLabel')}
      className="flex-row gap-1 self-start rounded-full bg-mist p-1"
    >
      {(['list', 'map'] as const).map((option) => {
        const on = value === option;
        const Icon = option === 'list' ? List : MapIcon;
        return (
          <PressableScale
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            accessibilityLabel={t(option === 'list' ? 'search.viewList' : 'search.viewMap')}
            onPress={() => onChange(option)}
            className={`min-h-10 min-w-24 flex-row items-center justify-center gap-2 rounded-full px-4 ${on ? 'bg-forest' : ''}`}
          >
            <Icon size={16} color={on ? surface : forest} />
            <Text className={`font-semibold text-sm ${on ? 'text-surface' : 'text-forest'}`}>
              {t(option === 'list' ? 'search.viewList' : 'search.viewMap')}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
