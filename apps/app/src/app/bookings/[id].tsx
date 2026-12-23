import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Page } from '../../components/page';
import { Screen } from '../../components/screen';
import { ErrorState, Loading } from '../../components/states';
import { useBooking } from '../../features/bookings/api';
import { BookingDetail } from '../../features/bookings/booking-detail';
import { Workspace } from '../../features/bookings/workspace';
import { SignedIn } from '../../features/profile/signed-in';
import { noindex } from '../../features/seo/site';
import { useDesktop } from '../../hooks/use-desktop';

export const generateMetadata = () => noindex('Reserva');

export default function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const desktop = useDesktop();
  return (
    <SignedIn back="/bookings" title={t(desktop ? 'bookings.title' : 'bookings.one')}>
      {() => (desktop ? <Workspace selectedId={id} /> : <Load id={id} />)}
    </SignedIn>
  );
}

function Load({ id }: { id: string }) {
  const { t } = useTranslation();
  const { state, reload } = useBooking(id);

  if (state && 'data' in state) {
    return (
      <Page back="/bookings" title={t('bookings.one')}>
        <BookingDetail booking={state.data} reload={reload} />
      </Page>
    );
  }
  return (
    <Screen back="/bookings" title={t('bookings.one')}>
      {state ? <ErrorState message={t(`errors.${state.failure}`)} retry={reload} /> : <Loading />}
    </Screen>
  );
}
