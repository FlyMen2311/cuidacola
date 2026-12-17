import { type Href, useRouter } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesktop } from '../hooks/use-desktop';
import { useThemeColor } from '../hooks/use-theme-color';
import { PressableScale, Rise } from './motion';
import { MAIN_ID } from './skip-link';
import { LightStatusIcons, useHeaderIcons } from './status-icons';
import { SafeArea } from './ui/safe-area';
import { Text } from './ui/text';

type Props = {
  /** A short title next to the back button; the page says the rest itself. */
  title?: string;
  /** Where the back button leads; the welcome screen by default. */
  back?: Href | null;
  /** Picture or colour at the top, edge to edge. */
  hero?: ReactNode;
  /** The hero is a photo: it goes under the clock of the phone, with a veil so that it can be read. */
  photo?: boolean;
  /**
   * The hero is for phones: from a desktop up it gives way to the compact header (back button and
   * title), so that a form does not sit under a band that looks like a phone pasted on the page.
   */
  heroOnPhone?: boolean;
  /** The line under the compact header of a desktop, when the hero (phones) carried it. */
  intro?: string;
  /** Fixed to the bottom, always in reach: the one thing to do on this page. */
  footer?: ReactNode;
  /**
   * On a desktop the footer gives way to this column next to the content, which stays in view
   * while the page scrolls (spec 014). Phones keep the footer.
   */
  aside?: ReactNode;
  /** Room for two columns of cards on a tablet (640 to 1023 px); a phone and a desktop are unaffected. */
  wide?: boolean;
  /** Two columns of cards on a desktop, for a screen that is a set of independent sections. */
  columns?: boolean;
  error?: string | null;
  children: ReactNode;
};

/** The round button that leads back; nothing when there is nowhere to go back to. */
export function BackButton({ back }: { back: Href | null }) {
  const { t } = useTranslation();
  const router = useRouter();
  const ink = useThemeColor('ink');
  if (back === null) return null;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t(back === '/' ? 'common.home' : 'common.back')}
      onPress={() => router.dismissTo(back)}
      className="h-12 w-12 items-center justify-center rounded-full bg-surface shadow-card"
    >
      <ChevronLeft size={22} color={ink} />
    </PressableScale>
  );
}

/**
 * A page of the redesigned app (spec 013): a compact header instead of a giant title, content that
 * scrolls, and an optional bar at the bottom with the main action.
 */
export function Page({
  title,
  back = '/',
  hero,
  photo,
  heroOnPhone,
  intro,
  footer,
  aside,
  wide,
  columns,
  error,
  children,
}: Props) {
  const desktop = useDesktop();
  const insets = useSafeAreaInsets();
  const icons = useHeaderIcons();

  const backButton = <BackButton back={back} />;

  return (
    <SafeArea
      className="flex-1 bg-cream"
      edges={hero ? ['bottom'] : back === null ? ['top'] : undefined}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {hero && icons.over ? <LightStatusIcons /> : null}
        <ScrollView
          {...icons.scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName={`w-full max-w-md grow self-center pb-6 ${aside ? 'lg:max-w-5xl lg:flex-row lg:gap-8 lg:px-8 lg:pt-6' : `${wide ? 'sm:max-w-3xl ' : ''}${columns ? 'lg:max-w-4xl' : 'lg:max-w-xl'}`}`}
        >
          <View
            nativeID={MAIN_ID}
            role="main"
            tabIndex={-1}
            className="w-full outline-none lg:flex-1"
          >
            {hero && !(heroOnPhone && desktop) ? (
              <View
                onLayout={icons.measure}
                style={{ paddingTop: photo ? 0 : insets.top }}
                className={`overflow-hidden ${photo ? 'bg-cream' : 'bg-forest'} ${aside ? 'lg:rounded-card' : ''} ${heroOnPhone ? 'lg:hidden' : ''}`}
              >
                {hero}
                {photo && insets.top > 0 ? (
                  <View
                    pointerEvents="none"
                    style={{ height: insets.top * 2 }}
                    className="absolute inset-x-0 top-0 bg-linear-to-b from-ink/80 to-ink/0"
                  />
                ) : null}
              </View>
            ) : null}
            <View
              className={`gap-4 px-5 ${hero ? `-mt-7 rounded-t-[28px] bg-cream pt-6 ${heroOnPhone ? 'lg:mt-0 lg:rounded-none lg:pt-3' : ''}` : 'pt-3'} ${columns ? 'lg:grid lg:grid-cols-2 lg:items-start lg:px-8' : ''}`}
            >
              {hero && !(heroOnPhone && desktop) ? null : (
                <View
                  className={`min-h-12 flex-row items-center gap-3 lg:col-span-2 ${hero ? 'hidden lg:flex' : ''}`}
                >
                  {backButton}
                  {title ? (
                    <Text
                      variant="title"
                      accessibilityRole="header"
                      className="flex-1"
                      numberOfLines={2}
                    >
                      {title}
                    </Text>
                  ) : null}
                </View>
              )}
              {hero && heroOnPhone && desktop && intro ? (
                <View className="hidden lg:flex">
                  <Text>{intro}</Text>
                </View>
              ) : null}
              {error ? (
                <Rise>
                  <View
                    accessibilityRole="alert"
                    className="rounded-control bg-coral-soft p-4 lg:col-span-2"
                  >
                    <Text className="text-ink">{error}</Text>
                  </View>
                </Rise>
              ) : null}
              {children}
            </View>
          </View>
          {aside ? (
            <View className="hidden w-[340px] lg:flex">
              <View className="sticky top-6 gap-4 rounded-card bg-surface p-5 shadow-card">
                {aside}
              </View>
            </View>
          ) : null}
        </ScrollView>
        {hero ? (
          <View
            pointerEvents="box-none"
            style={{ top: insets.top + 12 }}
            className={`absolute inset-x-0 z-10 items-center ${heroOnPhone ? 'lg:hidden' : ''}`}
          >
            <View
              pointerEvents="box-none"
              className={`w-full max-w-md items-start px-5 ${aside ? 'lg:max-w-5xl lg:px-8' : 'lg:max-w-xl'}`}
            >
              {backButton}
            </View>
          </View>
        ) : null}
        {footer ? (
          <View
            className={`rounded-t-[28px] bg-surface px-5 pt-4 pb-4 shadow-bar ${aside ? 'lg:hidden' : ''}`}
          >
            <View className="w-full max-w-md self-center lg:max-w-xl">{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeArea>
  );
}
