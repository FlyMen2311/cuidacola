import { Children, type ReactElement, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Rise } from '../../components/motion';
import { EmptyState, ErrorState, Loading } from '../../components/states';
import { Text } from '../../components/ui/text';
import { moment } from '../disputes/api';
import { AdminFrame } from './admin-frame';
import type { AdminTabs } from './admin-tabs';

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
    <AdminFrame
      tab={tab}
      title={title}
      pick={pick}
      file={Children.toArray(children).length > 0 ? children : undefined}
      list={
        <>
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
        </>
      }
    />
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
