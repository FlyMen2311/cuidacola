import { type Href, useRouter } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import { type ComponentRef, type ReactNode, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccountNotices, AccountSide } from '../features/account/frame';
import { useDesktop } from '../hooks/use-desktop';
import { useThemeColor } from '../hooks/use-theme-color';
import { PressableScale, Rise } from './motion';
import { ScrollToProvider } from './scroll-to';
import { MAIN_ID } from './skip-link';
import { LightStatusIcons, TopBar, useHeaderIcons } from './status-icons';
import { SafeArea } from './ui/safe-area';
import { Text } from './ui/text';

type Props = {
  /** A short title next to the back button; the page says the rest itself. */
  title?: string;
  /** The name the bar of a phone shows once the hero has gone, when there is no `title`. */
  barTitle?: string;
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
  /**
   * The content starts at the foot of the hero, with no rounded sheet over it (spec 025, D3), so
   * that a header can cross the edge with its photo.
   */
  flush?: boolean;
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
  /**
   * Cards side by side on a desktop, for a list of things or a set of independent sections. In the account
   * (spec 024, D2) they fill what is left of the bar: three columns from 1280 px, or always two with `2`.
   */
  columns?: boolean | 2;
  /**
   * In the account on a desktop (spec 024, D3): what goes beside a form, such as how others will see it. From
   * 1280 px it is on the right and stays in view; below, it goes above the form. Phones do not show it here.
   */
  side?: ReactNode;
  /**
   * A part of the account: on a desktop it goes beside the menu of the account, in a frame as wide as the
   * top bar, and needs no back button (spec 023). Phones are unaffected.
   */
  account?: boolean;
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
  barTitle,
  back = '/',
  hero,
  photo,
  heroOnPhone,
  flush,
  intro,
  footer,
  aside,
  wide,
  columns,
  side,
  account,
  error,
  children,
}: Props) {
  const desktop = useDesktop();
  const insets = useSafeAreaInsets();
  const icons = useHeaderIcons();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const backButton = <BackButton back={back} />;

  if (account && desktop) {
    return (
      <AccountPage
        title={title}
        // With something beside it, the words under the title stay with the title, above both.
        intro={(hero && heroOnPhone) || side ? intro : undefined}
        error={error}
        columns={columns}
        side={side}
      >
        {children}
        {footer}
      </AccountPage>
    );
  }

  return (
    <SafeArea
      className="flex-1 bg-cream"
      edges={hero ? ['bottom'] : back === null ? ['top'] : undefined}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {hero && icons.over && !icons.covered ? <LightStatusIcons /> : null}
        <ScrollView
          ref={scroll}
          {...icons.scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName={`w-full max-w-md grow self-center pb-6 ${aside ? 'lg:max-w-page lg:flex-row lg:gap-8 lg:px-8 lg:pt-6' : `${wide ? 'sm:max-w-3xl ' : ''}${columns ? 'lg:max-w-4xl' : 'lg:max-w-xl'}`}`}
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
                className={`overflow-hidden ${photo ? 'bg-cream' : 'bg-forest'} ${aside ? (flush ? 'lg:rounded-t-card' : 'lg:rounded-card') : ''} ${heroOnPhone ? 'lg:hidden' : ''}`}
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
              className={`gap-4 px-5 ${aside ? 'lg:px-0' : ''} ${hero ? `bg-cream ${flush ? '' : '-mt-7 rounded-t-[28px] pt-6'} ${heroOnPhone ? 'lg:mt-0 lg:rounded-none lg:pt-3' : ''}` : 'pt-3'} ${columns ? 'lg:grid lg:grid-cols-2 lg:items-start lg:px-8' : ''}`}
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
                      className="flex-1 lg:text-display"
                      numberOfLines={2}
                      aria-level={1}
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
              <ScrollToProvider scroll={scroll}>{children}</ScrollToProvider>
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
        {hero && icons.covered ? <TopBar title={barTitle ?? title} className="lg:hidden" /> : null}
        {hero ? (
          <View
            pointerEvents="box-none"
            style={{ top: insets.top + 12 }}
            className={`absolute inset-x-0 z-10 items-center ${heroOnPhone ? 'lg:hidden' : ''}`}
          >
            <View
              pointerEvents="box-none"
              className={`w-full max-w-md items-start px-5 ${aside ? 'lg:max-w-page lg:px-8' : 'lg:max-w-xl'}`}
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

/**
 * A part of the account on a desktop (spec 023, D2 and D6): the menu on the left and the part on the right,
 * both inside the width of the top bar so that they start where the logo starts. A list fills what is left
 * of the bar; a form keeps the width it has everywhere else (R3) and may have something beside it (spec 024).
 */
function AccountPage({
  title,
  intro,
  error,
  columns,
  side,
  children,
}: {
  title?: string;
  intro?: string;
  error?: string | null;
  columns?: boolean | 2;
  side?: ReactNode;
  children: ReactNode;
}) {
  const body = side ? (
    <View className="w-full gap-6 xl:flex-row xl:items-start xl:gap-8">
      <View className="w-full max-w-xl gap-4 xl:sticky xl:top-6 xl:order-2 xl:w-auto xl:max-w-none xl:flex-1">
        {side}
      </View>
      <View className="w-full max-w-xl gap-4 xl:order-1 xl:shrink-0">{children}</View>
    </View>
  ) : columns ? (
    <View className={`grid w-full grid-cols-2 gap-4 ${columns === 2 ? '' : 'xl:grid-cols-3'}`}>
      {children}
    </View>
  ) : (
    <View className="w-full max-w-xl gap-4">{children}</View>
  );
  return (
    <SafeArea className="flex-1 bg-cream" edges={['top']}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="w-full max-w-page grow flex-row items-start gap-8 self-center px-8 py-6"
      >
        <View className="sticky top-6 w-[280px] shrink-0 xl:w-80">
          <AccountSide />
        </View>
        <View nativeID={MAIN_ID} role="main" tabIndex={-1} className="flex-1 gap-4 outline-none">
          <View className="w-full max-w-xl gap-4">
            {title ? (
              <View className="min-h-12 justify-center">
                <Text
                  variant="headline"
                  accessibilityRole="header"
                  numberOfLines={2}
                  className="lg:text-display"
                  aria-level={1}
                >
                  {title}
                </Text>
              </View>
            ) : null}
            {intro ? <Text>{intro}</Text> : null}
            {error ? (
              <Rise>
                <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
                  <Text className="text-ink">{error}</Text>
                </View>
              </Rise>
            ) : null}
            <AccountNotices />
          </View>
          {body}
        </View>
      </ScrollView>
    </SafeArea>
  );
}
