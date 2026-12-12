import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { TabBar } from '../../components/tab-bar';

/** Explore, bookings and account stay one tap away; everything else opens above them. */
export default function TabsLayout() {
  const { t } = useTranslation();
  // The title of the browser tab, which is also what a screen reader says on arriving.
  const title = (name: string) => ({ title: `${t(`tabs.${name}`)} · Cuidacola` });

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="search" options={title('explore')} />
      <Tabs.Screen name="bookings" options={title('bookings')} />
      <Tabs.Screen name="account" options={title('account')} />
    </Tabs>
  );
}
