import { Redirect, useLocalSearchParams } from 'expo-router';
import { Platform } from 'react-native';

import { AdminGate } from '../../../features/admin/admin-gate';
import { ProfilesWorkspace } from '../../../features/admin/profiles';
import { SignedIn } from '../../../features/profile/signed-in';
import { noindex } from '../../../features/seo/site';

export const generateMetadata = () => noindex('Ficha denunciada');

export default function AdminProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  return (
    <SignedIn back="/admin/profiles">
      {(me) => (
        <AdminGate email={me.account.email}>
          <ProfilesWorkspace selected={id} />
        </AdminGate>
      )}
    </SignedIn>
  );
}
