import type { ReactNode } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDesktop } from '../../hooks/use-desktop';
import { PressableScale, SlideUp } from '../motion';
import { placeMenu } from './menu-place';
import { Text } from './text';

export type Box = { x: number; y: number; width: number; height: number };

/**
 * A sheet from the bottom on a phone. On a desktop it goes next to what opened it, or in the middle
 * if there is no `anchor`. The modal keeps the focus inside and gives it back when it goes; Escape
 * and the back button of the phone close it.
 */
export function Sheet({
  label,
  anchor,
  onClose,
  children,
}: {
  label: string;
  anchor?: Box;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const beside = desktop && anchor;

  const close = (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t('common.close')}
      onPress={onClose}
      className="min-h-12 justify-center rounded-control px-3 py-2 hover:bg-forest-soft"
    >
      <Text className="font-semibold">{t('common.close')}</Text>
    </PressableScale>
  );

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={reduced ? 'none' : 'fade'}
      onRequestClose={onClose}
      accessibilityLabel={label}
    >
      {/* Whoever does not see it has the button that closes. */}
      <Pressable
        onPress={onClose}
        tabIndex={-1}
        aria-hidden
        importantForAccessibility="no"
        className={`absolute inset-0 ${beside ? '' : 'bg-ink/40'}`}
      />
      {beside ? (
        <View
          onLayout={({ nativeEvent: { layout } }) =>
            setSize({ width: layout.width, height: layout.height })
          }
          style={placeMenu(anchor, size, screen)}
          className={`absolute w-72 rounded-card bg-surface p-2 shadow-lift ${size.height ? '' : 'opacity-0'}`}
        >
          {children}
          {close}
        </View>
      ) : (
        // The keyboard pushes the sheet up instead of covering what is being written.
        <KeyboardAvoidingView behavior="padding" pointerEvents="box-none" className="flex-1">
          <SlideUp
            from={desktop ? 40 : screen.height / 2}
            className="flex-1 justify-end lg:items-center lg:justify-center"
          >
            <View
              style={{ paddingBottom: Math.max(insets.bottom, 16) }}
              className="max-h-[90%] rounded-t-[28px] bg-surface px-3 pt-4 lg:w-[440px] lg:rounded-card lg:shadow-lift"
            >
              <ScrollView keyboardShouldPersistTaps="handled" className="shrink grow-0">
                {children}
              </ScrollView>
              {close}
            </View>
          </SlideUp>
        </KeyboardAvoidingView>
      )}
    </Modal>
  );
}
