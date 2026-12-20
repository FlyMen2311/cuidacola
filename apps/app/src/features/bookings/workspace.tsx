import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { MAIN_ID } from '../../components/skip-link';
import { Loading } from '../../components/states';
import { Text } from '../../components/ui/text';
import { useBooking, useBookings } from './api';
import { BookingDetail } from './booking-detail';
import { BookingGroups, NoBookings } from './booking-groups';
import { grouped } from './groups';

/**
 * The bookings on a desktop (spec 014): the list on the left and the one chosen on the right, so
 * that going from one to the next needs no page change. Each booking keeps its own address. Without
 * bookings there is a single column (spec 020, D14).
 */
export function Workspace({ selectedId }: { selectedId: string | null }) {
  const { t } = useTranslation();
  const { state } = useBookings();
  const all = state && 'data' in state ? state.data.bookings : null;
  // Like a mail client: with nothing picked the first one is already open. It stays open when dealing with
  // it moves it to another group, so that what just happened can be read.
  const [opened, setOpened] = useState<string | null>(null);
  const first = all && grouped(all)[0]?.bookings[0]?.id;
  if (!opened && first) setOpened(first);
  const shown = selectedId ?? opened;
  const none = all?.length === 0 && !selectedId;

  const title = (
    <Text variant="headline" accessibilityRole="header" className="lg:text-display">
      {t('bookings.title')}
    </Text>
  );

  return (
    <View nativeID={MAIN_ID} role="main" tabIndex={-1} className="flex-1 bg-cream outline-none">
      {none ? (
        // One column, but starting where the logo starts, like every other screen (spec 023).
        <ScrollView contentContainerClassName="w-full max-w-page self-center px-8 py-10">
          <View className="w-full max-w-xl gap-4">
            {title}
            <NoBookings />
          </View>
        </ScrollView>
      ) : (
        <View className="w-full max-w-page flex-1 flex-row self-center">
          <ScrollView
            className="w-[440px]"
            style={{ flexGrow: 0, flexShrink: 0 }}
            contentContainerClassName="gap-5 px-8 py-6"
          >
            {title}
            {state && 'failure' in state ? (
              <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
                <Text className="text-ink">{t(`errors.${state.failure}`)}</Text>
              </View>
            ) : null}
            {state ? null : <Loading />}
            {all ? <BookingGroups bookings={all} shown={shown} /> : null}
          </ScrollView>
          <ScrollView
            className="flex-1"
            // As wide as leaves the same margin on both sides of the page: no strip left empty on the right.
            contentContainerClassName="max-w-3xl grow gap-4 py-6 pr-8 pl-2"
          >
            {shown ? <Selected key={shown} id={shown} /> : null}
          </ScrollView>
        </View>
      )}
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
