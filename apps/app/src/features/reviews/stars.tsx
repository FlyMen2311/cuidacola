import Star from 'lucide-react-native/icons/star';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';

const oneDecimal = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const FIVE = [1, 2, 3, 4, 5] as const;

/** "★ 4,8 (12)"; nothing at all until somebody has been rated. */
export function RatingTag({ rating }: { rating: { average: number; count: number } | null }) {
  const { t } = useTranslation();
  const sun = useThemeColor('sun');
  if (!rating) return <Text className="text-sm">{t('reviews.none')}</Text>;
  return (
    <View
      className="flex-row items-center gap-1"
      accessible
      accessibilityLabel={t('reviews.summary', {
        average: oneDecimal.format(rating.average),
        count: rating.count,
      })}
    >
      <Star size={16} color={sun} fill={sun} />
      <Text className="text-sm font-semibold text-ink">
        {`${oneDecimal.format(rating.average)} (${rating.count})`}
      </Text>
    </View>
  );
}

/** Five stars to look at, or to tap when `onChange` is given. */
export function Stars({ value, onChange }: { value: number; onChange?: (value: number) => void }) {
  const { t } = useTranslation();
  const sun = useThemeColor('sun');
  const line = useThemeColor('line');

  return (
    <View className="flex-row gap-1">
      {FIVE.map((star) => {
        const on = star <= value;
        const icon = (
          <Star
            key={star}
            size={onChange ? 36 : 16}
            color={on ? sun : line}
            fill={on ? sun : 'none'}
          />
        );
        return onChange ? (
          <PressableScale
            key={star}
            accessibilityRole="radio"
            accessibilityLabel={t('reviews.stars', { count: star })}
            accessibilityState={{ checked: star === value }}
            aria-checked={star === value}
            onPress={() => onChange(star)}
            className="h-12 w-12 items-center justify-center"
          >
            {icon}
          </PressableScale>
        ) : (
          <View key={star}>{icon}</View>
        );
      })}
    </View>
  );
}
