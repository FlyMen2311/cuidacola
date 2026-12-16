import { Redirect } from 'expo-router';
import { Platform } from 'react-native';

import { AdminGate } from '../../features/admin/admin-gate';
import { RepliesWorkspace } from '../../features/admin/replies';
import { SignedIn } from '../../features/profile/signed-in';
import { noindex } from '../../features/seo/site';

export const generateMetadata = () => noindex('Respuestas denunciadas');

export default function AdminReplies() {
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  return (
    <SignedIn back="/account">
      {(me) => (
        <AdminGate email={me.account.email}>
          <RepliesWorkspace selectedId={null} />
        </AdminGate>
      )}
    </SignedIn>
  );
}
