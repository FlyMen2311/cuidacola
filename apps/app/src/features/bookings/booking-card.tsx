import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Avatar } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { photoUrl } from '../media/photo';
import type { Booking } from './api';
import { period } from './calendar';
import { myTurn } from './groups';
import { StatusTag } from './status';

type Props = {
  booking: Booking;
  onPress: () => void;
  /** The booking shown next to the list (desktop). */
  active?: boolean;
  /** With the button of what it waits for, which opens it where that is done. */
  withAction?: boolean;
};

export function BookingCard({ booking, onPress, active = false, withAction = false }: Props) {
  const { t } = useTranslation();
  const turn = myTurn(booking);
  const name = `${booking.other.firstName} ${booking.other.lastInitial}.`;

  return (
    <View
      // The border only exists on a desktop, and the padding gives up what it takes.
      className={`rounded-card bg-surface shadow-card hover:shadow-lift lg:border-2 ${
        active ? 'lg:border-forest' : 'lg:border-transparent'
      }`}
    >
      <PressableScale
        accessibilityRole="button"
        aria-current={active ? 'true' : undefined}
        onPress={onPress}
        className="flex-row gap-4 rounded-card p-4 lg:p-3.5"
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
            {/* A finished care with a dispute: what matters is the dispute. */}
            {turn === 'dispute' ? (
              <Badge tone="coral" label={t('bookings.disputeToAnswer')} />
            ) : (
              <StatusTag status={booking.status} />
            )}
            {booking.unread ? (
              <Badge tone="coral" label={t('chat.unread', { count: booking.unread })} />
            ) : null}
          </View>
        </View>
      </PressableScale>
      {withAction && turn ? (
        <View className="px-4 pb-4">
          <Button label={t(`bookings.todo.${turn}`)} onPress={onPress} />
        </View>
      ) : null}
    </View>
  );
}
