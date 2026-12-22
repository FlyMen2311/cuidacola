import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Bounce, useGradual } from '../../components/motion';

import { Text } from '../../components/ui/text';
import type { Booking } from './api';

const tones: Record<Booking['status'], string> = {
  requested: 'bg-sun',
  accepted: 'bg-forest',
  awaiting_payment: 'bg-sun',
  completed: 'bg-mist',
  declined: 'bg-coral-soft',
  cancelled: 'bg-coral-soft',
  expired: 'bg-mist',
};

/** The status of a booking. A new one is seen arriving: the colour goes over and the tag jumps (spec 027). */
export function StatusTag({ status }: { status: Booking['status'] }) {
  const { t } = useTranslation();
  const gradual = useGradual('backgroundColor');
  return (
    <View className="self-start">
      <Bounce value={status}>
        <Animated.View
          testID="status-tag"
          style={gradual}
          className={`rounded-full px-3 py-1 ${tones[status]}`}
        >
          <Text
            className={`text-sm font-semibold ${status === 'accepted' ? 'text-surface' : 'text-ink'}`}
          >
            {t(`bookings.status.${status}`)}
          </Text>
        </Animated.View>
      </Bounce>
    </View>
  );
}
