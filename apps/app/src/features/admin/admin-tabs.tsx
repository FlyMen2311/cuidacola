import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';

const TABS = [
  { key: 'disputes', label: 'tabDisputes', href: '/admin' },
  { key: 'reports', label: 'tabReports', href: '/admin/reports' },
  { key: 'texts', label: 'tabTexts', href: '/admin/reviews' },
  { key: 'profiles', label: 'tabProfiles', href: '/admin/profiles' },
  { key: 'appeals', label: 'tabAppeals', href: '/admin/appeals' },
] as const;

/** What the panel has to look at: the disputes about money, and the reports about people and texts. */
export function AdminTabs({ current }: { current: (typeof TABS)[number]['key'] }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View accessibilityRole="tablist" className="flex-row flex-wrap gap-2">
      {TABS.map((tab) => {
        const on = tab.key === current;
        return (
          <PressableScale
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            onPress={() => router.navigate(tab.href)}
            className={`min-h-10 justify-center rounded-full px-4 ${on ? 'bg-forest' : 'bg-surface'}`}
          >
            <Text className={`font-semibold ${on ? 'text-surface' : 'text-ink'}`}>
              {t(`admin.${tab.label}`)}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
