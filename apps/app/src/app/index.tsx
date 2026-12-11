import { type Href, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { Logo } from '../components/brand/logo';
import { PetBadge } from '../components/illustrations/pet-badge';
import { Float, Pop, Rise } from '../components/motion';
import { Button } from '../components/ui/button';
import { SafeArea } from '../components/ui/safe-area';
import { Text } from '../components/ui/text';
import { authClient } from '../features/auth/client';
import { SitterCard } from '../features/profile/sitter-card';

/** Welcome: one picture, one promise; look around, join or sign in. */
export default function Home() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data } = authClient.useSession();
  const start = (query = '') => router.push(`${data ? '/account' : '/sign-up'}${query}` as Href);

  return (
    <SafeArea className="flex-1 bg-forest md:bg-cream" edges={['top']} testID="screen">
      <ScrollView className="flex-1 bg-cream" contentContainerClassName="grow md:flex-row">
        <View className="grow items-center justify-center gap-5 rounded-b-[40px] bg-forest px-6 py-8 md:flex-1 md:rounded-b-none md:rounded-r-[40px]">
          <View className="flex-row items-end">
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
          <Logo />
        </View>
        <View className="w-full max-w-md self-center gap-3 px-6 py-8 md:flex-1">
          <Rise order={2}>
            <Text variant="display" accessibilityRole="header">
              {t('home.title')}
            </Text>
          </Rise>
          <Rise order={3}>
            <Text className="mb-2">{t('home.subtitle')}</Text>
          </Rise>
          <Rise order={4}>
            <View className="gap-2">
              <Button label={t('home.owner')} onPress={() => router.push('/search')} />
              <Button
                variant="ghost"
                label={t(data ? 'home.account' : 'home.enter')}
                onPress={() => start()}
              />
            </View>
          </Rise>
          <Rise order={5}>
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
