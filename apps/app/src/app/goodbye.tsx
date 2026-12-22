import { Link, useRouter } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PetBadge } from '../components/illustrations/pet-badge';
import { PressableScale } from '../components/motion';
import { Screen } from '../components/screen';
import { Button } from '../components/ui/button';
import { Text } from '../components/ui/text';
import { authClient } from '../features/auth/client';
import { forgetSearch } from '../features/search/kept';
import { noindex } from '../features/seo/site';
import { useThemeColor } from '../hooks/use-theme-color';

export const generateMetadata = () => noindex('Hasta pronto');

export default function Goodbye() {
  const { t } = useTranslation();
  const router = useRouter();
  const forest = useThemeColor('forest');

  // The session no longer exists on the server; drop what this device still holds of it.
  useEffect(() => {
    authClient.signOut().catch(() => {});
    forgetSearch();
  }, []);

  return (
    <Screen
      split
      // The account is gone: there is nothing to go back to (spec 024, D13).
      back={null}
      art={<PetBadge kind="cat" size={72} tone="soft" />}
      title={t('goodbye.title')}
      subtitle={t('goodbye.subtitle')}
    >
      <View className="items-center">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-forest-soft">
          <Check size={30} color={forest} />
        </View>
      </View>
      <Button label={t('goodbye.home')} onPress={() => router.replace('/')} />
      <Link href="/sign-up" asChild>
        <PressableScale className="min-h-13 items-center justify-center rounded-full border border-line bg-surface px-6 hover:bg-forest-soft">
          <Text className="font-heading text-base text-ink">{t('goodbye.again')}</Text>
        </PressableScale>
      </Link>
    </Screen>
  );
}
