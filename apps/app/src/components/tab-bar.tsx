import type { Tabs } from 'expo-router';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Search from 'lucide-react-native/icons/search';
import UserRound from 'lucide-react-native/icons/user-round';
import { type ComponentProps, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { authClient } from '../features/auth/client';
import { usePending } from '../features/bookings/api';
import { useThemeColor } from '../hooks/use-theme-color';
import { Pop, PressableScale } from './motion';
import { Text } from './ui/text';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const icons = { search: Search, bookings: CalendarDays, account: UserRound } as const;

/** The three places of the app, with a pill that slides to the one you are in. */
export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const forest = useThemeColor('forest');
  const muted = useThemeColor('ink');
  const [width, setWidth] = useState(0);
  const slide = useSharedValue(state.index);
  const signedIn = Boolean(authClient.useSession().data);
  const slot = width / state.routes.length;

  useEffect(() => {
    slide.value = reduced ? state.index : withSpring(state.index, { damping: 18, stiffness: 200 });
  }, [state.index, reduced, slide]);

  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: slide.value * slot }] }));

  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
      className={`rounded-t-[28px] bg-surface px-3 pt-2 shadow-bar ${Platform.OS === 'web' ? 'lg:hidden' : ''}`}
    >
      <View
        accessibilityRole="tablist"
        className="flex-row"
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {width ? (
          <Animated.View
            style={[{ width: slot }, pill]}
            className="absolute inset-y-0 items-center justify-center"
          >
            <View className="h-full w-[88%] rounded-full bg-forest-soft" />
          </Animated.View>
        ) : null}
        {state.routes.map((route, index) => {
          const Icon = icons[route.name as keyof typeof icons];
          const focused = state.index === index;
          const label = t(`tabs.${route.name === 'search' ? 'explore' : route.name}`);
          return (
            <View key={route.key} className="flex-1">
              <PressableScale
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                aria-selected={focused}
                onPress={() => {
                  const event = emitter.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !event.defaultPrevented) navigateToTab(route.key);
                }}
                className="items-center gap-1 py-2"
              >
                <Icon size={22} color={focused ? forest : muted} />
                <Text className={`font-semibold text-xs ${focused ? 'text-forest' : 'text-ink'}`}>
                  {label}
                </Text>
                {/* After the name, so that it is read «Reservas 2». */}
                {route.name === 'bookings' && signedIn ? <Pending /> : null}
              </PressableScale>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Only asked for when there is someone to ask for: it would be a 401 for a visitor. */
function Pending() {
  const pending = usePending();
  if (!pending) return null;
  return (
    <View className="absolute top-1 left-1/2 ml-1.5">
      {/* A new number jumps in: it is what asks to be looked at. */}
      <Pop key={pending}>
        <View className="min-w-4 items-center rounded-full bg-coral px-1">
          <Text className="font-heading text-[10px] text-ink">{pending}</Text>
        </View>
      </Pop>
    </View>
  );
}
