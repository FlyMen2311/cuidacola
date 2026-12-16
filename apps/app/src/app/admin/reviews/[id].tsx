import { Redirect, useLocalSearchParams } from 'expo-router';
import { Platform } from 'react-native';

import { AdminGate } from '../../../features/admin/admin-gate';
import { TextsWorkspace } from '../../../features/admin/texts';
import { SignedIn } from '../../../features/profile/signed-in';
import { noindex } from '../../../features/seo/site';

export const generateMetadata = () => noindex('Valoración denunciada');

export default function AdminReview() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  return (
    <SignedIn back="/admin/reviews">
      {(me) => (
        <AdminGate email={me.account.email}>
          <TextsWorkspace selected={{ kind: 'review', id }} />
        </AdminGate>
      )}
    </SignedIn>
  );
}
