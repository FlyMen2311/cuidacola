import Check from 'lucide-react-native/icons/check';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { FadeInUp, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDesktop } from '../hooks/use-desktop';
import { useThemeColor } from '../hooks/use-theme-color';
import { Text } from './ui/text';

/** How long the notice stays: long enough to read one word, short enough not to be in the way. */
const STAYS = 2000;

const Saved = createContext<() => void>(() => {});

/** Says «Guardado» for a moment (spec 027). Call it once the API has said yes. */
export function useSaved(): () => void {
  return useContext(Saved);
}

/**
 * Lives above every screen, so that the notice stays in sight when saving goes back to another one. The
 * region is always there and empty: a screen reader only reads a live region that existed before it changed.
 */
export function SavedProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const top = useSafeAreaInsets().top;
  // Under the bar of a desktop, which is 72 px high.
  const desktop = useDesktop();
  const surface = useThemeColor('surface');
  // A new number for every save, so that saving again shows it again and counts its time again.
  const [shown, setShown] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = useCallback(() => {
    setShown((n) => n + 1);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setShown(0), STAYS);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Saved.Provider value={show}>
      {children}
      <View
        pointerEvents="none"
        className="absolute inset-x-0 items-center"
        style={{ top: desktop ? 84 : top + 12 }}
      >
        <View role="status" aria-live="polite" accessibilityLiveRegion="polite">
          {shown ? (
            <Animated.View
              entering={reduced ? undefined : FadeInUp.springify()}
              exiting={reduced ? undefined : FadeOut.duration(200)}
              className="flex-row items-center gap-2 rounded-full bg-forest px-5 py-3 shadow-card"
            >
              <Check size={18} color={surface} aria-hidden />
              <Text className="font-semibold text-surface">{t('common.saved')}</Text>
            </Animated.View>
          ) : null}
        </View>
      </View>
    </Saved.Provider>
  );
}
