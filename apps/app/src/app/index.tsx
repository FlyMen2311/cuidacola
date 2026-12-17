import { type Href, useRouter } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { AnimatedLogo } from '../components/brand/animated-mark';
import { PetBadge } from '../components/illustrations/pet-badge';
import { Float, Pop, Rise } from '../components/motion';
import { LightStatusIcons } from '../components/status-icons';
import { Button } from '../components/ui/button';
import { SafeArea } from '../components/ui/safe-area';
import { Text } from '../components/ui/text';
import { authClient } from '../features/auth/client';
import { SitterCard } from '../features/profile/sitter-card';
import { useThemeColor } from '../hooks/use-theme-color';

/** Welcome: one picture, one promise; look around, join or sign in. */
export const generateMetadata = () => ({
  title: 'Cuidacola · Cuidadores de mascotas cerca de ti',
  description:
    'Encuentra cuidadores de confianza cerca de ti para alojar, pasear o visitar a tu perro, gato u otra mascota. Pagas seguro y el cuidador cobra al terminar.',
});

export default function Home() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data } = authClient.useSession();
  const { width } = useWindowDimensions();
  const forest = useThemeColor('forest');
  const start = (query = '') => router.push(`${data ? '/account' : '/sign-up'}${query}` as Href);

  return (
    <SafeArea className="flex-1 bg-forest md:bg-cream" edges={['top']} testID="screen">
      {/* The top stays green while the page scrolls, except on a tablet (`md:`), where it is cream. */}
      {width < 768 ? <LightStatusIcons /> : null}
      <ScrollView className="flex-1 bg-cream" contentContainerClassName="grow md:flex-row">
        <View className="grow items-center justify-center gap-5 overflow-hidden rounded-b-[40px] bg-forest px-6 py-8 md:flex-1 md:rounded-b-none md:rounded-r-[40px] lg:gap-12">
          <View className="absolute -top-24 -right-20 hidden h-96 w-96 rounded-full bg-forest-deep lg:flex" />
          <View className="absolute -bottom-32 -left-24 hidden h-[28rem] w-[28rem] rounded-full bg-forest-deep lg:flex" />
          <View className="flex-row items-end lg:scale-150">
            <Pop>
              <Float>
                <PetBadge kind="dog" size={170} />
              </Float>
            </Pop>
            <View className="-ml-8">
              <Pop order={3}>
                <Float delay={600}>
                  <PetBadge kind="cat" size={118} tone="coral" />
                </Float>
              </Pop>
            </View>
          </View>
          <View className="lg:scale-125">
            <AnimatedLogo />
          </View>
        </View>
        <View className="w-full max-w-md self-center gap-3 px-6 py-8 md:flex-1 lg:max-w-lg lg:justify-center lg:gap-4 lg:px-12">
          <Rise order={2}>
            <Text variant="display" accessibilityRole="header">
              {t('home.title')}
            </Text>
          </Rise>
          <Rise order={3}>
            <Text className="mb-1">{t('home.subtitle')}</Text>
          </Rise>
          <Rise order={3}>
            <View className="mb-2 gap-2">
              {(['held', 'reviews', 'near'] as const).map((key) => (
                <View key={key} className="flex-row items-center gap-2">
                  <Check size={18} color={forest} />
                  <Text className="flex-1 text-sm text-ink">{t(`home.trust.${key}`)}</Text>
                </View>
              ))}
            </View>
          </Rise>
          <Rise order={4}>
            <View className="gap-2">
              <Button label={t('home.owner')} onPress={() => router.push('/search')} />
              <Button
                variant="secondary"
                label={t(data ? 'home.account' : 'home.enter')}
                onPress={() => start()}
              />
            </View>
          </Rise>
          <Rise order={5}>
            <View className="hidden gap-3 pt-2 lg:flex">
              <Text variant="title">{t('home.how.title')}</Text>
              {(['search', 'book', 'care'] as const).map((key) => (
                <View key={key} className="flex-row items-center gap-2">
                  <Check size={18} color={forest} />
                  <Text className="flex-1 text-sm text-ink">{t(`home.how.${key}`)}</Text>
                </View>
              ))}
            </View>
          </Rise>
          <Rise order={6}>
            <SitterCard title={t('sitter.title')} body={t('sitter.body')}>
              <Button
                variant="accent"
                label={t('sitter.join')}
                onPress={() => start('?intent=sitter')}
              />
            </SitterCard>
          </Rise>
        </View>
      </ScrollView>
    </SafeArea>
  );
}
