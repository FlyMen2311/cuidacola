import '../global.css';

import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { I18nextProvider } from 'react-i18next';
import { Platform } from 'react-native';

import { i18n } from '../i18n';

export default function Layout() {
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_800ExtraBold,
  });

  // Only native waits for the fonts. The web export is pre-rendered with the content in it,
  // so the browser's first render has to produce that same content or hydration fails.
  if (!loaded && !error && Platform.OS !== 'web') return null;

  return (
    <I18nextProvider i18n={i18n}>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
      <StatusBar style="dark" />
    </I18nextProvider>
  );
}
