import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { Pet } from '../../components/illustrations/pet';
import { Float, Rise } from '../../components/motion';
import { MAIN_ID } from '../../components/skip-link';
import { EmptyState, Loading } from '../../components/states';
import { Text } from '../../components/ui/text';
import { useBooking, useBookings } from './api';
import { BookingCard, inOrder } from './booking-card';
import { BookingDetail } from './booking-detail';

/**
 * The bookings on a desktop (spec 014): the list on the left and the one chosen on the right, so
 * that going from one to the next needs no page change. Each booking keeps its own address.
 */
export function Workspace({ selectedId }: { selectedId: string | null }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { state } = useBookings();
  const all = state && 'data' in state ? state.data.bookings : null;
  // Like a mail client: with nothing picked the newest one is already open, so the right half is never an empty box.
  const shown = selectedId ?? (all?.length ? inOrder(all)[0]?.id : null) ?? null;

  return (
    <View nativeID={MAIN_ID} role="main" tabIndex={-1} className="flex-1 bg-cream outline-none">
      <View className="w-full max-w-page flex-1 flex-row self-center">
        <ScrollView
          className="w-[440px]"
          style={{ flexGrow: 0, flexShrink: 0 }}
          contentContainerClassName="gap-4 px-8 py-6"
        >
          <Text variant="headline" accessibilityRole="header">
            {t('bookings.title')}
          </Text>
          {state && 'failure' in state ? (
            <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
              <Text className="text-ink">{t(`errors.${state.failure}`)}</Text>
            </View>
          ) : null}
          {state ? null : <Loading />}
          {all?.length === 0 ? (
            <EmptyState
              title={t('bookings.emptyTitle')}
              text={t('bookings.empty')}
              action={{ label: t('bookings.explore'), onPress: () => router.push('/search') }}
            />
          ) : null}
          {all
            ? inOrder(all).map((one, index) => (
                <Rise key={one.id} order={index % 5}>
                  <BookingCard
                    booking={one}
                    active={one.id === shown}
                    onPress={() =>
                      router.navigate({ pathname: '/bookings/[id]', params: { id: one.id } })
                    }
                  />
                </Rise>
              ))
            : null}
        </ScrollView>
        <ScrollView
          className="flex-1"
          contentContainerClassName="max-w-2xl grow gap-4 py-6 pr-8 pl-2"
        >
          {shown ? (
            <Selected key={shown} id={shown} />
          ) : (
            <View className="flex-1 items-center justify-center gap-4 rounded-card bg-mist p-12">
              <Float>
                <Pet kind="cat" size={120} />
              </Float>
              <Text className="text-center text-base">{t('bookings.pick')}</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

function Selected({ id }: { id: string }) {
  const { t } = useTranslation();
  const { state, reload } = useBooking(id);
  if (state && 'data' in state) return <BookingDetail booking={state.data} reload={reload} />;
  if (state && 'failure' in state) {
    return (
      <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
        <Text className="text-ink">{t(`errors.${state.failure}`)}</Text>
      </View>
    );
  }
  return <Loading />;
}
