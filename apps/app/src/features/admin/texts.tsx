import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Pet } from '../../components/illustrations/pet';
import { Float, PressableScale, Rise } from '../../components/motion';
import { MAIN_ID } from '../../components/skip-link';
import { EmptyState, ErrorState, Loading } from '../../components/states';
import { Text } from '../../components/ui/text';
import { moment } from '../disputes/api';
import { Stars } from '../reviews/stars';
import { AdminTabs } from './admin-tabs';
import { useTextQueue } from './api';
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
    <View nativeID={MAIN_ID} role="main" tabIndex={-1} className="flex-1 bg-cream outline-none">
      <View className="w-full max-w-page flex-1 flex-row self-center">
        <ScrollView
          className="w-[400px]"
          style={{ flexGrow: 0, flexShrink: 0 }}
          contentContainerClassName="gap-4 px-8 py-6"
        >
          <AdminTabs current="texts" />
          <Text variant="headline" accessibilityRole="header">
            {t('admin.texts.title')}
          </Text>
          {state && 'failure' in state ? (
            <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />
          ) : null}
          {state ? null : <Loading />}
          {queue?.open.length === 0 ? (
            <EmptyState title={t('admin.texts.noneTitle')} text={t('admin.texts.none')} />
          ) : null}
          {queue?.open.map((one, index) => (
            <Rise key={one.id} order={index % 5}>
              <TextCard one={one} active={isActive(one)}>
                <Text className="text-sm">
                  {`${t('admin.texts.reports', { count: one.reports })} · ${moment(one.since)}`}
                </Text>
                {one.overdue ? (
                  <Text className="self-start rounded-full bg-coral-soft px-3 py-1 font-semibold text-danger text-sm">
                    {t('admin.texts.overdue')}
                  </Text>
                ) : null}
              </TextCard>
            </Rise>
          ))}
          {queue && queue.measured.length > 0 ? (
            <Text variant="title" accessibilityRole="header" className="mt-4">
              {t('admin.texts.measured')}
            </Text>
          ) : null}
          {queue?.measured.map((one) => (
            <TextCard key={one.id} one={one} active={isActive(one)}>
              <Measure one={one} />
            </TextCard>
          ))}
        </ScrollView>
        <ScrollView className="flex-1" contentContainerClassName="max-w-2xl gap-4 py-6 pr-8 pl-2">
          {selected?.kind === 'reply' ? (
            <SelectedReply key={selected.id} id={selected.id} onDecided={reload} />
          ) : null}
          {selected?.kind === 'review' ? (
            <SelectedReview key={selected.id} id={selected.id} onDecided={reload} />
          ) : null}
          {selected ? null : (
            <View className="items-center gap-4 rounded-card bg-mist p-12">
              <Float>
                <Pet kind="dog" size={120} />
              </Float>
              <Text className="text-center text-base">{t('admin.texts.pick')}</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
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
