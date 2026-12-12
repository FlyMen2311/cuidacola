import { usePathname, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import { authClient } from '../features/auth/client';
import { useBookings } from '../features/bookings/api';
import { Logo } from './brand/logo';
import { PressableScale } from './motion';
import { Text } from './ui/text';

const links = [
  { name: 'explore', href: '/search', match: ['/search', '/sitters'] },
  { name: 'bookings', href: '/bookings', match: ['/bookings', '/book', '/chat'] },
  { name: 'account', href: '/account', match: ['/account', '/profile', '/pets', '/pet', '/data'] },
] as const;

/** Where the welcome and sign-in screens, which have their own look, do not show the bar. */
const without = ['/', '/sign-in', '/sign-up', '/forgot-password', '/reset-password', '/goodbye'];

/**
 * The navigation of a desktop browser (spec 014): a bar at the top instead of the one at the
 * bottom of a phone. It only exists on the web and only from the `lg` width up.
 */
export function DesktopNav() {
  // The platform never changes while the app runs, so the hooks below are always called or never.
  return Platform.OS === 'web' ? <Bar /> : null;
}

function Bar() {
  const { t } = useTranslation();
  const router = useRouter();
  const path = usePathname();
  const signedIn = Boolean(authClient.useSession().data);
  if (without.includes(path)) return null;

  return (
    <View
      accessibilityRole="navigation"
      aria-label={t('tabs.label')}
      className="z-20 hidden bg-forest lg:flex"
    >
      <View className="w-full max-w-page flex-row items-center gap-8 self-center px-8 py-3">
        <PressableScale
          accessibilityRole="link"
          accessibilityLabel="Cuidacola"
          onPress={() => router.navigate('/search')}
        >
          <Logo />
        </PressableScale>
        <View className="flex-row gap-2">
          {links.map((link) => {
            const on = link.match.some((one) => path === one || path.startsWith(`${one}/`));
            return (
              <PressableScale
                key={link.name}
                accessibilityRole="link"
                aria-current={on ? 'page' : undefined}
                onPress={() => router.navigate(link.href)}
                className={`min-h-12 flex-row items-center gap-2 rounded-full px-5 ${
                  on ? 'bg-forest-deep' : 'hover:bg-forest-deep'
                }`}
              >
                <Text className="font-semibold text-cream">{t(`tabs.${link.name}`)}</Text>
                {link.name === 'bookings' && signedIn ? <Unread /> : null}
              </PressableScale>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/** Only asked for when there is someone to ask for: it would be a 401 for a visitor. */
function Unread() {
  const { state } = useBookings();
  const unread =
    state && 'data' in state
      ? state.data.bookings.reduce((sum, one) => sum + (one.unread ?? 0), 0)
      : 0;
  if (!unread) return null;
  return (
    <View className="min-w-5 items-center rounded-full bg-coral px-1.5">
      <Text className="font-heading text-xs text-surface">{unread}</Text>
    </View>
  );
}
