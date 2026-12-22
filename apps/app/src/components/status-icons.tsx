import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { type LayoutChangeEvent, Platform, type ScrollViewProps, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { underHeader } from './status-icons-rule';

/**
 * Light clock and battery for a screen with a dark top (spec 020, D12). The screens under this one
 * stay mounted, so only the one in front decides; without any, the root layout puts them dark.
 */
export function LightStatusIcons() {
  return useIsFocused() ? <StatusBar style="light" animated /> : null;
}

/**
 * A ground for the clock and battery once the header has scrolled away: without it the page passes
 * under them and both are unreadable.
 */
export function StatusGround() {
  const height = useSafeAreaInsets().top;
  return height > 0 ? (
    <View pointerEvents="none" style={{ height }} className="absolute inset-x-0 top-0 bg-cream" />
  ) : null;
}

/** For a dark header that scrolls away with the page: light over it, dark once it is gone. */
export function useHeaderIcons() {
  const inset = useSafeAreaInsets().top;
  const header = useRef(0);
  const [over, setOver] = useState(true);
  const onScroll: ScrollViewProps['onScroll'] = ({ nativeEvent }) =>
    setOver(underHeader({ scrolled: nativeEvent.contentOffset.y, header: header.current, inset }));

  return {
    over,
    measure: ({ nativeEvent }: LayoutChangeEvent) => {
      header.current = nativeEvent.layout.height;
    },
    // A browser has no status bar to keep up with.
    scroll: Platform.OS === 'web' ? {} : { onScroll, scrollEventThrottle: 16 },
  };
}
