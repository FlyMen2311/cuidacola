import CalendarCheck from 'lucide-react-native/icons/calendar-check';
import Heart from 'lucide-react-native/icons/heart';
import Search from 'lucide-react-native/icons/search';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useThemeColor } from '../hooks/use-theme-color';
import { Text } from './ui/text';

/**
 * The three steps from looking for a sitter to the end of the care. Each with its own sign on a warm circle, apart
 * from the green promises beside them, and without numbers (spec 025, D4).
 */
export function HowItWorks() {
  const { t } = useTranslation();
  const ink = useThemeColor('ink');
  return (
    <>
      <Text variant="title" accessibilityRole="header">
        {t('home.how.title')}
      </Text>
      {(
        [
          ['search', Search],
          ['book', CalendarCheck],
          ['care', Heart],
        ] as const
      ).map(([key, Icon]) => (
        <View key={key} testID="step" className="flex-row items-center gap-3">
          <View className="h-9 w-9 items-center justify-center rounded-full bg-sun-soft">
            <Icon size={18} color={ink} />
          </View>
          <Text className="flex-1 text-ink">{t(`home.how.${key}`)}</Text>
        </View>
      ))}
    </>
  );
}
