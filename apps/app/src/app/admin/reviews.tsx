import { Redirect } from 'expo-router';
import { Platform } from 'react-native';

import { AdminGate } from '../../features/admin/admin-gate';
import { TextsWorkspace } from '../../features/admin/texts';
import { SignedIn } from '../../features/profile/signed-in';
import { noindex } from '../../features/seo/site';

export const generateMetadata = () => noindex('Valoraciones denunciadas');

export default function AdminReviews() {
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  return (
    <SignedIn back="/account">
      {(me) => (
        <AdminGate email={me.account.email}>
          <TextsWorkspace selected={null} />
        </AdminGate>
      )}
    </SignedIn>
  );
}
