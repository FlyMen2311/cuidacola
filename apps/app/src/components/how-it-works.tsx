import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useThemeColor } from '../hooks/use-theme-color';
import { Text } from './ui/text';

/** The three steps from looking for a sitter to the end of the care. */
export function HowItWorks() {
  const { t } = useTranslation();
  const forest = useThemeColor('forest');
  return (
    <>
      <Text variant="title">{t('home.how.title')}</Text>
      {(['search', 'book', 'care'] as const).map((key) => (
        <View key={key} className="flex-row items-center gap-3">
          <Check size={18} color={forest} />
          <Text className="flex-1 text-ink">{t(`home.how.${key}`)}</Text>
        </View>
      ))}
    </>
  );
}
