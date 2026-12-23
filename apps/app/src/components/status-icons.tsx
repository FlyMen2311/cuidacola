import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { type LayoutChangeEvent, type ScrollViewProps, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pastButton, underHeader } from './status-icons-rule';
import { Text } from './ui/text';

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

/** The same ground, tall enough for the back button, with the name of the screen beside it. */
export function TopBar({ title, className = '' }: { title?: string; className?: string }) {
  const inset = useSafeAreaInsets().top;
  return (
    <View
      testID="top-bar"
      style={{ paddingTop: inset + 12 }}
      className={`absolute inset-x-0 top-0 bg-cream pb-3 shadow-card ${className}`}
    >
      <View className="min-h-12 w-full max-w-md justify-center self-center pr-5 pl-20">
        <Text variant="title" numberOfLines={1}>
          {title}
        </Text>
      </View>
    </View>
  );
}

/** For a dark header that scrolls away with the page: light over it, dark once it is gone. */
export function useHeaderIcons() {
  const inset = useSafeAreaInsets().top;
  const header = useRef(0);
  const [over, setOver] = useState(true);
  const [covered, setCovered] = useState(false);
  const onScroll: ScrollViewProps['onScroll'] = ({ nativeEvent }) => {
    const at = { scrolled: nativeEvent.contentOffset.y, header: header.current, inset };
    setOver(underHeader(at));
    setCovered(pastButton(at));
  };

  return {
    over,
    covered,
    measure: ({ nativeEvent }: LayoutChangeEvent) => {
      header.current = nativeEvent.layout.height;
    },
    scroll: { onScroll, scrollEventThrottle: 16 },
  };
}
