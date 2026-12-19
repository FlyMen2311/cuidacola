import { Children, type ReactElement, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Pet } from '../../components/illustrations/pet';
import { Float, Rise } from '../../components/motion';
import { MAIN_ID } from '../../components/skip-link';
import { EmptyState, ErrorState, Loading } from '../../components/states';
import { Text } from '../../components/ui/text';
import { moment } from '../disputes/api';
import { AdminTabs } from './admin-tabs';
import { FilePane } from './file-pane';

/**
 * What people reported: on the left what waits, the oldest first, with what has a measure now under
 * it, and on the right the one chosen, which is the children.
 */
export function QueueWorkspace({
  tab,
  title,
  none,
  pick,
  state,
  reload,
  open = [],
  measuredTitle,
  measured = [],
  children,
}: {
  tab: Parameters<typeof AdminTabs>[0]['current'];
  title: string;
  none: string;
  /** What the right column says until one is chosen, in the words of the tab. */
  pick: string;
  state: { data: unknown } | { failure: string } | null;
  reload: () => void;
  open?: ReactElement[];
  measuredTitle: string;
  measured?: ReactElement[];
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const loaded = state && 'data' in state;
  return (
    <View nativeID={MAIN_ID} role="main" tabIndex={-1} className="flex-1 bg-cream outline-none">
      <View className="w-full max-w-page flex-1 flex-row self-center">
        <ScrollView
          className="w-[400px]"
          style={{ flexGrow: 0, flexShrink: 0 }}
          contentContainerClassName="gap-4 px-8 py-6"
        >
          <AdminTabs current={tab} />
          <Text variant="headline" accessibilityRole="header">
            {title}
          </Text>
          {state && 'failure' in state ? (
            <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />
          ) : null}
          {state ? null : <Loading />}
          {loaded && open.length === 0 ? (
            <EmptyState title={t('admin.texts.noneTitle')} text={none} />
          ) : null}
          {open.map((card, index) => (
            <Rise key={card.key} order={index % 5}>
              {card}
            </Rise>
          ))}
          {measured.length > 0 ? (
            <Text variant="title" accessibilityRole="header" className="mt-4">
              {measuredTitle}
            </Text>
          ) : null}
          {measured}
        </ScrollView>
        <FilePane>
          {Children.toArray(children).length > 0 ? (
            children
          ) : (
            <View className="items-center gap-4 rounded-card bg-mist p-12">
              <Float>
                <Pet kind="dog" size={120} />
              </Float>
              <Text className="text-center text-base">{pick}</Text>
            </View>
          )}
        </FilePane>
      </View>
    </View>
  );
}

/** How many reports it has, since when, and whether it waits longer than we promise. */
export function Waiting({
  reports,
  since,
  overdue,
}: {
  reports: number;
  since: string;
  overdue: boolean;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Text className="text-sm">
        {`${t('admin.texts.reports', { count: reports })} · ${moment(since)}`}
      </Text>
      {overdue ? (
        <Text className="self-start rounded-full bg-coral-soft px-3 py-1 font-semibold text-danger text-sm">
          {t('admin.texts.overdue')}
        </Text>
      ) : null}
    </>
  );
}
