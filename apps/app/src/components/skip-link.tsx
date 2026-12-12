import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, View } from 'react-native';

import { Text } from './ui/text';

/** Id of the element that holds the content of a page (see `Page`). */
export const MAIN_ID = 'main';

/**
 * The first thing the keyboard reaches on the web: a way past the navigation straight to the
 * content. It stays out of sight until it has focus.
 */
export function SkipLink() {
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);
  if (Platform.OS !== 'web') return null;

  return (
    <View className={`absolute left-4 z-50 ${focused ? 'top-3' : '-top-24'}`}>
      <Pressable
        accessibilityRole="link"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onPress={() => document.getElementById(MAIN_ID)?.focus()}
        className="rounded-full bg-surface px-5 py-3 shadow-lift"
      >
        <Text className="font-semibold text-forest">{t('common.skip')}</Text>
      </Pressable>
    </View>
  );
}
