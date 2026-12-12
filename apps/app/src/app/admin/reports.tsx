import { Redirect } from 'expo-router';
import { Platform } from 'react-native';

import { AdminGate } from '../../features/admin/admin-gate';
import { ReportsWorkspace } from '../../features/admin/reports';
import { SignedIn } from '../../features/profile/signed-in';
import { noindex } from '../../features/seo/site';

export const generateMetadata = () => noindex('Denuncias');

export default function AdminReports() {
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  return (
    <SignedIn back="/account">
      {(me) => (
        <AdminGate email={me.account.email}>
          <ReportsWorkspace selectedId={null} />
        </AdminGate>
      )}
    </SignedIn>
  );
}
