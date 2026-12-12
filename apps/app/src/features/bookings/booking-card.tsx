import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Avatar } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Text } from '../../components/ui/text';
import { photoUrl } from '../media/photo';
import type { Booking } from './api';
import { period } from './calendar';
import { StatusTag } from './status';

const alive = ['requested', 'accepted'];

/** What is still ahead first; the rest, newest first. */
export const inOrder = (all: Booking[]) => [
  ...all.filter((one) => alive.includes(one.status)),
  ...all.filter((one) => !alive.includes(one.status)).reverse(),
];

type Props = {
  booking: Booking;
  onPress: () => void;
  /** The booking shown next to the list (desktop). */
  active?: boolean;
};

export function BookingCard({ booking, onPress, active = false }: Props) {
  const { t } = useTranslation();
  const name = `${booking.other.firstName} ${booking.other.lastInitial}.`;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={name}
      aria-current={active ? 'true' : undefined}
      onPress={onPress}
      // The border only exists on a desktop, and the padding gives up what it takes.
      className={`flex-row gap-4 rounded-card bg-surface p-4 shadow-card hover:shadow-lift lg:border-2 lg:p-3.5 ${
        active ? 'lg:border-forest' : 'lg:border-transparent'
      }`}
    >
      <Avatar
        size="md"
        uri={booking.other.photo && photoUrl(booking.other.photo)}
        name={booking.other.firstName}
      />
      <View className="flex-1 gap-1">
        <Text variant="title">{name}</Text>
        <Text className="text-sm">
          {`${t(`bookings.as.${booking.role}`)} · ${t(`sitter.${booking.service}`)} · ${period(booking.from, booking.to)}`}
        </Text>
        <View className="flex-row flex-wrap items-center gap-2">
          <StatusTag status={booking.status} />
          {booking.unread ? (
            <Badge tone="coral" label={t('chat.unread', { count: booking.unread })} />
          ) : null}
        </View>
      </View>
    </PressableScale>
  );
}
