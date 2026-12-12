import { Redirect } from 'expo-router';
import { Platform } from 'react-native';

import { AdminGate } from '../features/admin/admin-gate';
import { Workspace } from '../features/admin/workspace';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';

export const generateMetadata = () => noindex('Panel de administración');

/** The administration panel is for a desktop browser: there is nothing of it on the phone app. */
export default function Admin() {
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  return (
    <SignedIn back="/account">
      {(me) => (
        <AdminGate email={me.account.email}>
          <Workspace selectedId={null} />
        </AdminGate>
      )}
    </SignedIn>
  );
}
