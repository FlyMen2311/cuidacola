import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '../../components/ui/text';
import type { useMoney } from '../payments/booking-money';
import { euros } from '../sitter/money';
import { longDay } from './calendar';

/**
 * Nobody has answered yet: until when they can, which is the day it starts, and to the sitter, what they will
 * get, as the API works it out (spec 043).
 */
export function BeforeAnswering({
  role,
  lastDay,
  money,
  totalCents,
}: {
  role: 'owner' | 'sitter';
  lastDay: string;
  money: ReturnType<typeof useMoney>;
  totalCents: number;
}) {
  const { t } = useTranslation();
  const day = longDay(lastDay);
  if (role === 'owner')
    return <Text className="text-ink">{t('bookings.theyAnswerBy', { day })}</Text>;

  return (
    <View className="gap-1">
      {money.state ? (
        <Text className="font-semibold text-ink">
          {t('bookings.youWillGet', { amount: euros(money.state.payoutCents) })}
        </Text>
      ) : money.answered ? null : (
        // Its place, as tall as the sentence will be, so that the buttons under it do not move (spec 042).
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          className="rounded-control bg-mist"
        >
          <Text className="font-semibold opacity-0">
            {t('bookings.youWillGet', { amount: euros(totalCents) })}
          </Text>
        </View>
      )}
      <Text className="text-ink">{t('bookings.youAnswerBy', { day })}</Text>
    </View>
  );
}
