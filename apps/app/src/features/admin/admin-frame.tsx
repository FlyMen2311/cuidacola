import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { Pet } from '../../components/illustrations/pet';
import { Float } from '../../components/motion';
import { MAIN_ID } from '../../components/skip-link';
import { Text } from '../../components/ui/text';
import { AdminTabs } from './admin-tabs';
import { FilePane } from './file-pane';

/**
 * The frame of every tab of the panel (spec 030): the tabs in one row, and under them the queue on the left and the one
 * chosen on the right, as far as the top bar goes.
 */
export function AdminFrame({
  tab,
  title,
  list,
  pick,
  pet = 'dog',
  file,
}: {
  tab: Parameters<typeof AdminTabs>[0]['current'];
  title: string;
  list: ReactNode;
  /** What the right column says until one is chosen, in the words of the tab. */
  pick: string;
  pet?: 'dog' | 'cat';
  /** The one chosen; without it, the right column asks to pick one. */
  file?: ReactNode;
}) {
  return (
    <View nativeID={MAIN_ID} role="main" tabIndex={-1} className="flex-1 bg-cream outline-none">
      <View className="w-full max-w-page flex-1 self-center">
        <View className="px-8 pt-6 pb-2">
          <AdminTabs current={tab} />
        </View>
        <View className="flex-1 flex-row">
          <ScrollView
            className="w-[400px]"
            style={{ flexGrow: 0, flexShrink: 0 }}
            contentContainerClassName="gap-4 px-8 pt-4 pb-6"
          >
            <Text variant="headline" accessibilityRole="header" aria-level={1}>
              {title}
            </Text>
            {list}
          </ScrollView>
          <FilePane>
            {file ?? (
              <View className="items-center gap-4 rounded-card bg-mist p-12">
                <Float>
                  <Pet kind={pet} size={120} />
                </Float>
                <Text className="text-center text-base">{pick}</Text>
              </View>
            )}
          </FilePane>
        </View>
      </View>
    </View>
  );
}
