import { Tabs } from 'expo-router';

import { TabBar } from '../../components/tab-bar';

/** Explore, bookings and account stay one tap away; everything else opens above them. */
export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="search" />
      <Tabs.Screen name="bookings" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}
