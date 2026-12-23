import { Link, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../components/motion';
import { EmptyState } from '../components/states';
import { Button } from '../components/ui/button';
import { SafeArea } from '../components/ui/safe-area';
import { Text } from '../components/ui/text';
import { noindex } from '../features/seo/site';

export const generateMetadata = () => noindex('Página no encontrada');

/**
 * An address that does not exist: a page of the app, with a way home, instead of the router's own. A card in the
 * middle, under the bar on a desktop: any address can land here, so it cannot hide the bar as the welcome does.
 */
export default function NotFound() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <SafeArea className="flex-1 bg-cream">
      <View className="w-full max-w-md flex-1 justify-center self-center p-5">
        <EmptyState main title={t('notFound.title')} text={t('notFound.subtitle')}>
          <View className="mt-2 gap-3 self-stretch">
            <Button label={t('notFound.home')} onPress={() => router.replace('/')} />
            <Link href="/search" asChild>
              <PressableScale className="min-h-13 items-center justify-center rounded-full border border-line bg-surface px-6 hover:bg-forest-soft">
                <Text className="font-heading text-base text-ink">{t('notFound.search')}</Text>
              </PressableScale>
            </Link>
          </View>
        </EmptyState>
      </View>
    </SafeArea>
  );
}
