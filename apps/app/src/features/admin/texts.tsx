import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';
import { moment } from '../disputes/api';
import { Stars } from '../reviews/stars';
import { useTextQueue } from './api';
import { QueueWorkspace, Waiting } from './queue-workspace';
import { SelectedReply } from './replies';
import { SelectedReview } from './reviews';
import type { MeasuredText, QueuedText } from './text-queue';

export type ChosenText = { kind: 'reply' | 'review'; id: string };

/**
 * The reviews and the answers to them that someone reported: one queue on the left, the oldest first,
 * with what is hidden or withdrawn now under it, and the one chosen on the right (spec 017, D7).
 */
export function TextsWorkspace({ selected }: { selected: ChosenText | null }) {
  const { t } = useTranslation();
  const { state, reload } = useTextQueue();
  const queue = state && 'data' in state ? state.data : null;
  const isActive = (one: ChosenText) => one.kind === selected?.kind && one.id === selected.id;

  return (
    <QueueWorkspace
      tab="texts"
      title={t('admin.texts.title')}
      none={t('admin.texts.none')}
      pick={t('admin.texts.pick')}
      state={state}
      reload={reload}
      open={queue?.open.map((one) => (
        <TextCard key={one.id} one={one} active={isActive(one)}>
          <Waiting reports={one.reports} since={one.since} overdue={one.overdue} />
        </TextCard>
      ))}
      measuredTitle={t('admin.texts.measured')}
      measured={queue?.measured.map((one) => (
        <TextCard key={one.id} one={one} active={isActive(one)}>
          <Measure one={one} />
        </TextCard>
      ))}
    >
      {selected?.kind === 'reply' ? (
        <SelectedReply key={selected.id} id={selected.id} onDecided={reload} />
      ) : null}
      {selected?.kind === 'review' ? (
        <SelectedReview key={selected.id} id={selected.id} onDecided={reload} />
      ) : null}
    </QueueWorkspace>
  );
}

function TextCard({
  one,
  active,
  children,
}: {
  one: QueuedText | MeasuredText;
  active: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const review = one.kind === 'review';
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={() =>
        router.navigate({
          pathname: review ? '/admin/reviews/[id]' : '/admin/replies/[id]',
          params: { id: one.id },
        })
      }
      className={`gap-1 rounded-card bg-surface p-4 shadow-card ${active ? 'border-2 border-forest' : ''}`}
    >
      <Text className="font-semibold text-ink">
        {review
          ? t('admin.reviews.by', { author: one.authorName, subject: one.subjectName })
          : t('admin.replies.by', { name: one.authorName })}
      </Text>
      {review ? <Stars value={one.rating} /> : null}
      <Text numberOfLines={2} className="text-ink">
        {review ? (one.comment ?? t('admin.texts.noComment')) : one.body}
      </Text>
      {children}
    </PressableScale>
  );
}

function Measure({ one }: { one: MeasuredText }) {
  const { t } = useTranslation();
  const date = moment(one.at);
  if (one.kind === 'reply') {
    return <Text className="text-sm">{t('admin.replies.hiddenOn', { date })}</Text>;
  }
  return (
    <Text className="text-sm">
      {t(one.withdrawn ? 'admin.reviews.withdrawnOn' : 'admin.reviews.commentHiddenOn', { date })}
    </Text>
  );
}
