import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Rise } from '../../components/motion';
import { Screen } from '../../components/screen';
import { EmptyState, Loading } from '../../components/states';
import { useBookings } from '../../features/bookings/api';
import { BookingCard, inOrder } from '../../features/bookings/booking-card';
import { Workspace } from '../../features/bookings/workspace';
import { SignedIn } from '../../features/profile/signed-in';
import { noindex } from '../../features/seo/site';
import { useDesktop } from '../../hooks/use-desktop';

export const generateMetadata = () => noindex('Mis reservas');

export default function Bookings() {
  const { t } = useTranslation();
  const desktop = useDesktop();
  return (
    <SignedIn back={null} title={t('bookings.title')}>
      {() => (desktop ? <Workspace selectedId={null} /> : <List />)}
    </SignedIn>
  );
}

function List() {
  const { t } = useTranslation();
  const router = useRouter();
  const { state } = useBookings();
  const all = state && 'data' in state ? state.data.bookings : null;
  const sorted = all && inOrder(all);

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
          <BookingCard
            booking={one}
            onPress={() => router.push({ pathname: '/bookings/[id]', params: { id: one.id } })}
          />
        </Rise>
      ))}
    </Screen>
  );
}
