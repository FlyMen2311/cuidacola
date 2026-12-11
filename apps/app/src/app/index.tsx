import { useRouter } from 'expo-router';
import House from 'lucide-react-native/icons/house';
import PawPrint from 'lucide-react-native/icons/paw-print';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';

import { OptionCard } from '../components/option-card';
import { Text } from '../components/ui/text';
import { authClient } from '../features/auth/client';

export default function Home() {
  const forest = useCSSVariable('--color-forest');
  const { t } = useTranslation();
  const router = useRouter();
  const { data } = authClient.useSession();
  const start = () => router.push(data ? '/account' : '/sign-up');

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <ScrollView contentContainerClassName="w-full max-w-xl self-center gap-4 p-6">
        <Text variant="label" className="mt-8">
          {t('brand')}
        </Text>
        <Text variant="display" accessibilityRole="header">
          {t('home.title')}
        </Text>
        <Text className="mb-4">{t('home.subtitle')}</Text>
        <OptionCard
          icon={PawPrint}
          tone="forest"
          title={t('home.owner.title')}
          description={t('home.owner.description')}
          onPress={start}
          delay={100}
        />
        <OptionCard
          icon={House}
          tone="coral"
          title={t('home.sitter.title')}
          description={t('home.sitter.description')}
          onPress={start}
          delay={220}
        />
        <View className="flex-row items-center justify-center gap-2 py-4">
          <ShieldCheck size={18} color={String(forest)} />
          <Text variant="label">{t('home.trust')}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
