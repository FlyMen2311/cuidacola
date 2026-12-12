import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { PetBadge } from '../components/illustrations/pet-badge';
import { Screen } from '../components/screen';
import { Button } from '../components/ui/button';
import { authClient } from '../features/auth/client';
import { noindex } from '../features/seo/site';

export const generateMetadata = () => noindex('Hasta pronto');

export default function Goodbye() {
  const { t } = useTranslation();
  const router = useRouter();

  // The session no longer exists on the server; drop what this device still holds of it.
  useEffect(() => {
    authClient.signOut().catch(() => {});
  }, []);

  return (
    <Screen
      split
      art={<PetBadge kind="cat" size={72} tone="soft" />}
      title={t('goodbye.title')}
      subtitle={t('goodbye.subtitle')}
    >
      <Button label={t('goodbye.home')} onPress={() => router.replace('/')} />
    </Screen>
  );
}
