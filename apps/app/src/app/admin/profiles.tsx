import { Redirect } from 'expo-router';
import { Platform } from 'react-native';

import { AdminGate } from '../../features/admin/admin-gate';
import { ProfilesWorkspace } from '../../features/admin/profiles';
import { SignedIn } from '../../features/profile/signed-in';
import { noindex } from '../../features/seo/site';

export const generateMetadata = () => noindex('Fichas denunciadas');

export default function AdminProfiles() {
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  return (
    <SignedIn back="/account">
      {(me) => (
        <AdminGate email={me.account.email}>
          <ProfilesWorkspace selected={null} />
        </AdminGate>
      )}
    </SignedIn>
  );
}
