import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { HowItWorks } from '../../components/how-it-works';
import { Rise } from '../../components/motion';
import { EmptyState } from '../../components/states';
import { Text } from '../../components/ui/text';
import type { Booking } from './api';
import { BookingCard } from './booking-card';
import { grouped } from './groups';

/** The bookings under the three headings that say what to do about them (spec 020, D6). */
export function BookingGroups({
  bookings,
  shown,
}: {
  bookings: Booking[];
  /** On a desktop, the one open next to the list. There its button is in sight, so the list has none. */
  shown?: string | null;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  return grouped(bookings).map((group) => (
    <View key={group.key} className="gap-3">
      <Text variant="title" accessibilityRole="header" aria-level={2}>
        {t(`bookings.group.${group.key}`)}
      </Text>
      {group.bookings.map((one, index) => (
        <Rise key={one.id} order={index % 5}>
          <BookingCard
            booking={one}
            active={one.id === shown}
            // Only the first: the others are dealt with by opening them.
            withAction={shown === undefined && group.key === 'mine' && index === 0}
            onPress={() => router.navigate({ pathname: '/bookings/[id]', params: { id: one.id } })}
          />
        </Rise>
      ))}
    </View>
  ));
}

/** Without bookings: how it works and where to start (spec 020, D14). */
export function NoBookings() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <EmptyState
      title={t('bookings.emptyTitle')}
      text={t('bookings.empty')}
      action={{ label: t('bookings.explore'), onPress: () => router.push('/search') }}
    >
      <View className="gap-3 self-stretch rounded-control bg-mist p-4">
        <HowItWorks />
      </View>
    </EmptyState>
  );
}
