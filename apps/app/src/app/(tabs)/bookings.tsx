import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale, Rise } from '../../components/motion';
import { Screen } from '../../components/screen';
import { EmptyState, Loading } from '../../components/states';
import { Avatar } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Text } from '../../components/ui/text';
import { type Booking, useBookings } from '../../features/bookings/api';
import { period } from '../../features/bookings/calendar';
import { StatusTag } from '../../features/bookings/status';
import { photoUrl } from '../../features/media/photo';
import { SignedIn } from '../../features/profile/signed-in';

export default function Bookings() {
  return <SignedIn back={null}>{() => <List />}</SignedIn>;
}

const alive = ['requested', 'accepted'];

function List() {
  const { t } = useTranslation();
  const router = useRouter();
  const { state } = useBookings();
  const all = state && 'data' in state ? state.data.bookings : null;
  // What is still ahead first; the rest, newest first.
  const sorted = all && [
    ...all.filter((one) => alive.includes(one.status)),
    ...all.filter((one) => !alive.includes(one.status)).reverse(),
  ];

  return (
    <Screen
      back={null}
      title={t('bookings.title')}
      error={state && 'failure' in state ? t(`errors.${state.failure}`) : null}
    >
      {state ? null : <Loading />}
      {all?.length === 0 ? (
        <EmptyState
          title={t('bookings.emptyTitle')}
          text={t('bookings.empty')}
          action={{ label: t('bookings.explore'), onPress: () => router.push('/search') }}
        />
      ) : null}
      {sorted?.map((one, index) => (
        <Rise key={one.id} order={index % 5}>
          <Card booking={one} />
        </Rise>
      ))}
    </Screen>
  );
}

function Card({ booking }: { booking: Booking }) {
  const { t } = useTranslation();
  const router = useRouter();
  const name = `${booking.other.firstName} ${booking.other.lastInitial}.`;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={() => router.push({ pathname: '/bookings/[id]', params: { id: booking.id } })}
      className="flex-row gap-4 rounded-card bg-surface p-4 shadow-card"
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
