import '../global.css';

import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';
import { Platform, View } from 'react-native';

import { DesktopNav } from '../components/desktop-nav';
import { endFirstPaint } from '../components/motion';
import { SavedProvider } from '../components/saved-notice';
import { SkipLink } from '../components/skip-link';

import { i18n } from '../i18n';

export default function Layout() {
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_800ExtraBold,
  });

  // After the first (hydrated) render, what mounts may animate in; see `entrance`.
  useEffect(endFirstPaint, []);

  // Only native waits for the fonts. The web export is pre-rendered with the content in it,
  // so the browser's first render has to produce that same content or hydration fails.
  if (!loaded && !error && Platform.OS !== 'web') return null;

  return (
    <I18nextProvider i18n={i18n}>
      {/* Before the screens: the last one mounted wins, and a screen with a dark top has its own. */}
      <StatusBar style="dark" />
      <View className="flex-1">
        <SavedProvider>
          <SkipLink />
          <DesktopNav />
          <View className="flex-1">
            <Stack
              screenOptions={{
                headerShown: false,
                animation: 'slide_from_right',
                title: 'Cuidacola',
              }}
            />
          </View>
        </SavedProvider>
      </View>
    </I18nextProvider>
  );
}
