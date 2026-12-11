import { type Href, useRouter } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColor } from '../hooks/use-theme-color';
import { PressableScale, Rise } from './motion';
import { SafeArea } from './ui/safe-area';
import { Text } from './ui/text';

type Props = {
  /** A short title next to the back button; the page says the rest itself. */
  title?: string;
  /** Where the back button leads; the welcome screen by default. */
  back?: Href | null;
  /** Picture or colour at the top, edge to edge. */
  hero?: ReactNode;
  /** Fixed to the bottom, always in reach: the one thing to do on this page. */
  footer?: ReactNode;
  error?: string | null;
  children: ReactNode;
};

/**
 * A page of the redesigned app (spec 013): a compact header instead of a giant title, content that
 * scrolls, and an optional bar at the bottom with the main action.
 */
export function Page({ title, back = '/', hero, footer, error, children }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const ink = useThemeColor('ink');
  const insets = useSafeAreaInsets();

  const backButton =
    back === null ? null : (
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t(back === '/' ? 'common.home' : 'common.back')}
        onPress={() => back && router.dismissTo(back)}
        className="h-12 w-12 items-center justify-center rounded-full bg-surface shadow-card"
      >
        <ChevronLeft size={22} color={ink} />
      </PressableScale>
    );

  return (
    <SafeArea
      className="flex-1 bg-cream"
      edges={hero ? ['bottom'] : back === null ? ['top'] : undefined}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="w-full max-w-md grow self-center pb-6"
        >
          {hero ? (
            <View style={{ paddingTop: insets.top }} className="overflow-hidden bg-forest">
              {hero}
            </View>
          ) : null}
          <View className={`gap-4 px-5 ${hero ? '-mt-7 rounded-t-[28px] bg-cream pt-6' : 'pt-3'}`}>
            {hero ? null : (
              <View className="min-h-12 flex-row items-center gap-3">
                {backButton}
                {title ? (
                  <Text
                    variant="title"
                    accessibilityRole="header"
                    className="flex-1"
                    numberOfLines={1}
                  >
                    {title}
                  </Text>
                ) : null}
              </View>
            )}
            {error ? (
              <Rise>
                <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
                  <Text className="text-ink">{error}</Text>
                </View>
              </Rise>
            ) : null}
            {children}
          </View>
        </ScrollView>
        {hero ? (
          <View style={{ top: insets.top + 12 }} className="absolute left-5 z-10">
            {backButton}
          </View>
        ) : null}
        {footer ? (
          <View className="rounded-t-[28px] bg-surface px-5 pt-4 pb-4 shadow-bar">
            <View className="w-full max-w-md self-center">{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeArea>
  );
}
