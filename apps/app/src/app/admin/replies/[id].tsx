import { Redirect, useLocalSearchParams } from 'expo-router';
import { Platform } from 'react-native';

import { AdminGate } from '../../../features/admin/admin-gate';
import { RepliesWorkspace } from '../../../features/admin/replies';
import { SignedIn } from '../../../features/profile/signed-in';
import { noindex } from '../../../features/seo/site';

export const generateMetadata = () => noindex('Respuesta denunciada');

export default function AdminReply() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  return (
    <SignedIn back="/admin/replies">
      {(me) => (
        <AdminGate email={me.account.email}>
          <RepliesWorkspace selectedId={id} />
        </AdminGate>
      )}
    </SignedIn>
  );
}
