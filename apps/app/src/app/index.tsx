import { zodResolver } from '@hookform/resolvers/zod';
import { type Href, Link, useRouter } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Star from 'lucide-react-native/icons/star';
import Undo2 from 'lucide-react-native/icons/undo-2';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { AnimatedLogo } from '../components/brand/animated-mark';
import { HowItWorks } from '../components/how-it-works';
import { PetBadge } from '../components/illustrations/pet-badge';
import { Float, Pop, PressableScale, Rise } from '../components/motion';
import { MAIN_ID } from '../components/skip-link';
import { LightStatusIcons } from '../components/status-icons';
import { Actions } from '../components/ui/actions';
import { Button } from '../components/ui/button';
import { ChipGroup } from '../components/ui/chip-group';
import { SafeArea } from '../components/ui/safe-area';
import { Text } from '../components/ui/text';
import { TextField } from '../components/ui/text-field';
import { authClient } from '../features/auth/client';
import { myPostalCode } from '../features/profile/api';
import { homeSchema } from '../features/search/schema';
import { leaveWish } from '../features/search/wish';
import { isWriting } from '../hooks/is-writing';
import { useThemeColor } from '../hooks/use-theme-color';

const services = ['boarding', 'visits', 'walks'] as const;

/** Welcome: one promise and the search itself (spec 020, D1). */
export const generateMetadata = () => ({
  title: 'Cuidacola · Cuidadores de mascotas cerca de ti',
  description:
    'Encuentra cuidadores de confianza cerca de ti para alojar, pasear o visitar a tu perro, gato u otra mascota. Pagas seguro y el cuidador cobra al terminar.',
});

function Pets({ dog, cat }: { dog: number; cat: number }) {
  return (
    <View className="flex-row items-end">
      <Pop>
        <Float>
          <PetBadge kind="dog" size={dog} />
        </Float>
      </Pop>
      <View className="-ml-6">
        <Pop order={3}>
          <Float delay={600}>
            <PetBadge kind="cat" size={cat} tone="coral" />
          </Float>
        </Pop>
      </View>
    </View>
  );
}

/** The two questions that start a search; the rest of the filters are in the search itself. */
function HomeSearch({ signedIn }: { signedIn: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { control, handleSubmit, setValue, getValues } = useForm({
    resolver: zodResolver(homeSchema),
    defaultValues: { postalCode: '', service: 'boarding' as (typeof services)[number] },
  });

  // Someone with a profile finds their postal code written.
  useEffect(() => {
    if (!signedIn) return;
    myPostalCode().then((postalCode) => {
      if (postalCode && !getValues('postalCode') && !isWriting())
        setValue('postalCode', postalCode);
    });
  }, [signedIn, getValues, setValue]);

  const search = handleSubmit((wish) => {
    leaveWish(wish);
    router.push({ pathname: '/search', params: { service: wish.service } });
  });

  return (
    <View className="gap-4 rounded-card bg-surface p-4 shadow-card sm:p-5">
      <ChipGroup
        single
        control={control}
        name="service"
        label={t('search.serviceLabel')}
        options={services.map((value) => ({ value, label: t(`search.service.${value}`) }))}
      />
      <TextField
        control={control}
        name="postalCode"
        autoComplete="postal-code"
        label={t('search.postalCode')}
        keyboardType="number-pad"
        maxLength={5}
        returnKeyType="search"
        onSubmitEditing={() => search()}
      />
      <Actions primary={<Button label={t('home.go')} onPress={() => search()} />} />
    </View>
  );
}

export default function Home() {
  const { t } = useTranslation();
  const { data } = authClient.useSession();
  const forest = useThemeColor('forest');
  const ink = useThemeColor('ink');

  return (
    <SafeArea className="flex-1 bg-forest" edges={['top']} testID="screen">
      <LightStatusIcons />
      <ScrollView
        className="flex-1 bg-cream"
        contentContainerClassName="grow"
        keyboardShouldPersistTaps="handled"
      >
        <View nativeID={MAIN_ID} role="main" tabIndex={-1} className="w-full outline-none">
          <View>
            {/* On a phone the search hangs over the edge of the green; on a desktop it is all on it. */}
            <View className="absolute inset-x-0 top-0 bottom-36 overflow-hidden rounded-b-[40px] bg-forest lg:bottom-0">
              <View className="absolute -top-24 -right-20 hidden h-96 w-96 rounded-full bg-forest-deep lg:flex" />
              <View className="absolute -bottom-32 -left-24 hidden h-[28rem] w-[28rem] rounded-full bg-forest-deep lg:flex" />
            </View>
            <View className="w-full max-w-md self-center px-5 pt-4 sm:max-w-xl lg:max-w-page lg:px-8 lg:pb-16">
              <View className="min-h-12 flex-row items-center justify-between">
                <AnimatedLogo size={30} />
                <Link href={data ? '/account' : '/sign-in'} asChild>
                  <PressableScale className="min-h-12 justify-center rounded-full px-4 hover:bg-forest-deep">
                    <Text className="font-semibold text-cream">
                      {t(data ? 'home.account' : 'home.enter')}
                    </Text>
                  </PressableScale>
                </Link>
              </View>
              <View className="lg:flex-row lg:items-center lg:justify-center lg:gap-20 lg:pt-10">
                <View className="gap-5 pt-4 lg:w-[480px]">
                  <View className="flex-row items-end justify-between gap-2">
                    <View className="flex-1">
                      <Text
                        variant="display"
                        accessibilityRole="header"
                        className="text-3xl text-cream sm:text-4xl lg:text-5xl"
                        aria-level={1}
                      >
                        {t('home.title')}
                      </Text>
                    </View>
                    <View className="lg:hidden">
                      <Pets dog={84} cat={60} />
                    </View>
                  </View>
                  <Text className="hidden text-cream lg:flex">{t('home.subtitle')}</Text>
                  <HomeSearch signedIn={Boolean(data)} />
                </View>
                <View className="hidden lg:flex">
                  <Pets dog={300} cat={204} />
                </View>
              </View>
            </View>
          </View>

          <View className="w-full max-w-md gap-6 self-center px-5 py-6 sm:max-w-xl lg:max-w-page lg:flex-row lg:items-start lg:justify-center lg:gap-20 lg:px-8 lg:py-12">
            <View className="gap-6 lg:w-[480px]">
              <Rise order={2}>
                <View className="gap-3">
                  {/* Each promise with its own sign, apart from the steps below (spec 025, D4). */}
                  {(
                    [
                      ['held', ShieldCheck],
                      ['reviews', Star],
                      ['refund', Undo2],
                    ] as const
                  ).map(([key, Icon]) => (
                    <View key={key} testID="guarantee" className="flex-row items-center gap-3">
                      <View className="h-9 w-9 items-center justify-center rounded-full bg-forest-soft">
                        <Icon size={18} color={forest} />
                      </View>
                      <Text className="flex-1 text-ink">{t(`home.trust.${key}`)}</Text>
                    </View>
                  ))}
                </View>
              </Rise>
              <Rise order={3}>
                <Link href={`${data ? '/account' : '/sign-up'}?intent=sitter` as Href} asChild>
                  <PressableScale className="flex-row items-center gap-3 rounded-card bg-sun-soft p-5 hover:bg-sun-light">
                    <View className="flex-1">
                      <Text className="font-heading text-ink text-lg">{t('home.sitter')}</Text>
                      <Text className="text-ink text-sm">{t('home.sitterBody')}</Text>
                    </View>
                    <View className="shrink-0">
                      <ChevronRight size={22} color={ink} />
                    </View>
                  </PressableScale>
                </Link>
              </Rise>
            </View>
            <View className="hidden w-[480px] gap-3 lg:flex">
              <HowItWorks />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeArea>
  );
}
