import { Redirect, useLocalSearchParams } from 'expo-router';
import { Platform } from 'react-native';

import { AdminGate } from '../../../features/admin/admin-gate';
import { ReportsWorkspace } from '../../../features/admin/reports';
import { SignedIn } from '../../../features/profile/signed-in';
import { noindex } from '../../../features/seo/site';

export const generateMetadata = () => noindex('Denuncia');

export default function AdminReport() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  return (
    <SignedIn back="/admin/reports">
      {(me) => (
        <AdminGate email={me.account.email}>
          <ReportsWorkspace selectedId={id} />
        </AdminGate>
      )}
    </SignedIn>
  );
}
