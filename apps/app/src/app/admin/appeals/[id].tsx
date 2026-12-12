import { Redirect, useLocalSearchParams } from 'expo-router';
import { Platform } from 'react-native';

import { AdminGate } from '../../../features/admin/admin-gate';
import { AppealsWorkspace } from '../../../features/admin/appeals';
import { SignedIn } from '../../../features/profile/signed-in';
import { noindex } from '../../../features/seo/site';

export const generateMetadata = () => noindex('Revisión');

export default function AdminAppeal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  return (
    <SignedIn back="/admin/appeals">
      {(me) => (
        <AdminGate email={me.account.email}>
          <AppealsWorkspace selectedId={id} />
        </AdminGate>
      )}
    </SignedIn>
  );
}
