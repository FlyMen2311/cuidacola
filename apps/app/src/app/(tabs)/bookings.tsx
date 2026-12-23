import { useTranslation } from 'react-i18next';

import { Screen } from '../../components/screen';
import { ErrorState, Loading } from '../../components/states';
import { useBookings } from '../../features/bookings/api';
import { BookingGroups, NoBookings } from '../../features/bookings/booking-groups';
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
  const { state, reload } = useBookings();
  const all = state && 'data' in state ? state.data.bookings : null;

  return (
    <Screen back={null} title={t('bookings.title')}>
      {state && 'failure' in state ? (
        <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />
      ) : null}
      {state ? null : <Loading />}
      {all?.length === 0 ? <NoBookings /> : null}
      {all ? <BookingGroups bookings={all} /> : null}
    </Screen>
  );
}
