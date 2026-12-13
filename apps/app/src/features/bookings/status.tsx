import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '../../components/ui/text';
import type { Booking } from './api';

const tones: Record<Booking['status'], string> = {
  requested: 'bg-sun',
  accepted: 'bg-forest',
  awaiting_payment: 'bg-sun',
  completed: 'bg-cream',
  declined: 'bg-coral-soft',
  cancelled: 'bg-coral-soft',
  expired: 'bg-cream',
};

export function StatusTag({ status }: { status: Booking['status'] }) {
  const { t } = useTranslation();
  return (
    <View className={`self-start rounded-full px-3 py-1 ${tones[status]}`}>
      <Text
        className={`text-sm font-semibold ${status === 'accepted' ? 'text-surface' : 'text-ink'}`}
      >
        {t(`bookings.status.${status}`)}
      </Text>
    </View>
  );
}
