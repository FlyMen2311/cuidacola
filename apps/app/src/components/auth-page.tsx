import type { Href } from 'expo-router';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Star from 'lucide-react-native/icons/star';
import Undo2 from 'lucide-react-native/icons/undo-2';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColor } from '../hooks/use-theme-color';
import { Logo } from './brand/logo';
import { PetBadge } from './illustrations/pet-badge';
import { Float, Pop, Rise } from './motion';
import { BackButton } from './page';
import { MAIN_ID } from './skip-link';
import { LightStatusIcons, StatusGround, useHeaderIcons } from './status-icons';
import { SafeArea } from './ui/safe-area';
import { Text } from './ui/text';

type Props = {
  title: string;
  subtitle?: string;
  error?: string | null;
  /** The picture on the green band of a phone. */
  art: ReactNode;
  back: Href | null;
  children: ReactNode;
};

/**
 * The entry screens (sign in, sign up, recover). A phone gets the welcome band over the form; a
 * desktop gets the brand on one half, with its promise and its pets, and the form centred on the
 * other, as a website does (spec 014). One tree, laid out with `lg:` classes, so that nothing
 * jumps when the browser takes over the pre-rendered page.
 */
export function AuthPage({ title, subtitle, error, art, back, children }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const sun = useThemeColor('sun');
  const icons = useHeaderIcons();

  return (
    <SafeArea className="flex-1 bg-cream" edges={['bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {icons.over ? <LightStatusIcons /> : null}
        <ScrollView
          {...icons.scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="grow"
        >
          <View
            nativeID={MAIN_ID}
            role="main"
            tabIndex={-1}
            className="w-full max-w-md grow self-center outline-none lg:max-w-none lg:flex-row lg:self-stretch"
          >
            <View
              onLayout={icons.measure}
              style={{ paddingTop: insets.top }}
              className="overflow-hidden bg-forest lg:w-1/2 lg:rounded-r-[48px] lg:pt-0"
            >
              <View className="absolute -top-16 -right-10 h-56 w-56 rounded-full bg-forest-deep lg:-top-24 lg:-right-24 lg:h-96 lg:w-96" />
              <View className="absolute -bottom-20 -left-12 h-52 w-52 rounded-full bg-forest-deep lg:-bottom-32 lg:-left-20 lg:h-[28rem] lg:w-[28rem]" />

              <View className="w-full items-center gap-3 px-6 pt-16 pb-14 lg:hidden">
                {art}
                <Text
                  variant="headline"
                  accessibilityRole="header"
                  className="text-center text-cream"
                  aria-level={1}
                >
                  {title}
                </Text>
                {subtitle ? <Text className="text-center text-cream">{subtitle}</Text> : null}
              </View>

              <View
                className="hidden grow justify-between gap-10 px-16 pt-28 pb-16 lg:flex"
                aria-hidden
              >
                <Logo size={34} />
                <View className="items-start gap-8">
                  <View className="flex-row items-end">
                    <Pop>
                      <Float>
                        <PetBadge kind="dog" size={200} />
                      </Float>
                    </Pop>
                    <View className="-ml-9">
                      <Pop order={3}>
                        <Float delay={600}>
                          <PetBadge kind="cat" size={136} tone="coral" />
                        </Float>
                      </Pop>
                    </View>
                  </View>
                  <Rise order={2}>
                    <Text variant="display" className="max-w-lg text-cream">
                      {t('home.title')}
                    </Text>
                  </Rise>
                </View>
                <View className="gap-3">
                  {(
                    [
                      ['held', ShieldCheck],
                      ['reviews', Star],
                      ['refund', Undo2],
                    ] as const
                  ).map(([key, Icon], index) => (
                    <Rise key={key} order={3 + index}>
                      <View className="flex-row items-center gap-3">
                        <View className="h-7 w-7 items-center justify-center rounded-full bg-forest-deep">
                          <Icon size={16} color={sun} />
                        </View>
                        <Text className="flex-1 text-base text-cream">
                          {t(`home.trust.${key}`)}
                        </Text>
                      </View>
                    </Rise>
                  ))}
                </View>
              </View>
            </View>

            <View className="grow -mt-7 gap-4 rounded-t-[28px] bg-cream px-5 pt-6 pb-8 lg:mt-0 lg:w-1/2 lg:grow-0 lg:items-center lg:justify-center lg:rounded-none lg:px-12 lg:py-12">
              <View className="w-full gap-4 lg:max-w-[28rem] lg:gap-6">
                <View className="hidden gap-2 lg:flex">
                  <Text variant="display" accessibilityRole="header" aria-level={1}>
                    {title}
                  </Text>
                  {subtitle ? <Text className="text-base">{subtitle}</Text> : null}
                </View>
                {error ? (
                  <Rise>
                    <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
                      <Text className="text-ink">{error}</Text>
                    </View>
                  </Rise>
                ) : null}
                <Rise>
                  <View className="gap-4">{children}</View>
                </Rise>
              </View>
            </View>
          </View>
        </ScrollView>
        {icons.over ? null : <StatusGround />}
        <View
          pointerEvents="box-none"
          style={{ top: insets.top + 12 }}
          className="absolute inset-x-0 z-10 items-center"
        >
          <View
            pointerEvents="box-none"
            className="w-full max-w-md items-start px-5 lg:max-w-none lg:px-8"
          >
            <BackButton back={back} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeArea>
  );
}
