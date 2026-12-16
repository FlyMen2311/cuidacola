import { useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Pet } from '../../components/illustrations/pet';
import { Float, PressableScale, Rise } from '../../components/motion';
import { MAIN_ID } from '../../components/skip-link';
import { EmptyState, ErrorState, Loading } from '../../components/states';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { Text } from '../../components/ui/text';
import { moment } from '../disputes/api';
import { ReasonPicker } from '../reports/reason-picker';
import { Stars } from '../reviews/stars';
import { AdminTabs } from './admin-tabs';
import {
  decideAboutReply,
  type ReplyFile,
  type ReplyOutcome,
  useReplyFile,
  useReplyQueue,
} from './api';

/**
 * The answers to reviews that someone reported: the queue on the left, the oldest first, with the
 * ones hidden now under it, and the one chosen on the right (spec 016, amendment A).
 */
export function RepliesWorkspace({ selectedId }: { selectedId: string | null }) {
  const { t } = useTranslation();
  const { state, reload } = useReplyQueue();
  const queue = state && 'data' in state ? state.data : null;

  return (
    <View nativeID={MAIN_ID} role="main" tabIndex={-1} className="flex-1 bg-cream outline-none">
      <View className="w-full max-w-page flex-1 flex-row self-center">
        <ScrollView
          className="w-[400px]"
          style={{ flexGrow: 0, flexShrink: 0 }}
          contentContainerClassName="gap-4 px-8 py-6"
        >
          <AdminTabs current="replies" />
          <Text variant="headline" accessibilityRole="header">
            {t('admin.replies.title')}
          </Text>
          {state && 'failure' in state ? (
            <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />
          ) : null}
          {state ? null : <Loading />}
          {queue?.open.length === 0 ? (
            <EmptyState title={t('admin.replies.noneTitle')} text={t('admin.replies.none')} />
          ) : null}
          {queue?.open.map((one, index) => (
            <Rise key={one.id} order={index % 5}>
              <ReplyCard one={one} active={one.id === selectedId}>
                <Text className="text-sm">
                  {`${t('admin.replies.reports', { count: one.reports })} · ${moment(one.since)}`}
                </Text>
                {one.overdue ? (
                  <Text className="self-start rounded-full bg-coral-soft px-3 py-1 font-semibold text-danger text-sm">
                    {t('admin.replies.overdue')}
                  </Text>
                ) : null}
              </ReplyCard>
            </Rise>
          ))}
          {queue && queue.hidden.length > 0 ? (
            <Text variant="title" accessibilityRole="header" className="mt-4">
              {t('admin.replies.hidden')}
            </Text>
          ) : null}
          {queue?.hidden.map((one) => (
            <ReplyCard key={one.id} one={one} active={one.id === selectedId}>
              <Text className="text-sm">
                {t('admin.replies.hiddenOn', { date: moment(one.hiddenAt) })}
              </Text>
            </ReplyCard>
          ))}
        </ScrollView>
        <ScrollView className="flex-1" contentContainerClassName="max-w-2xl gap-4 py-6 pr-8 pl-2">
          {selectedId ? (
            <Selected key={selectedId} id={selectedId} onDecided={reload} />
          ) : (
            <View className="items-center gap-4 rounded-card bg-mist p-12">
              <Float>
                <Pet kind="dog" size={120} />
              </Float>
              <Text className="text-center text-base">{t('admin.replies.pick')}</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

function ReplyCard({
  one,
  active,
  children,
}: {
  one: { id: string; body: string; authorName: string };
  active: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={() => router.navigate({ pathname: '/admin/replies/[id]', params: { id: one.id } })}
      className={`gap-1 rounded-card bg-surface p-4 shadow-card ${active ? 'border-2 border-forest' : ''}`}
    >
      <Text className="font-semibold text-ink">{one.authorName}</Text>
      <Text numberOfLines={2} className="text-ink">
        {one.body}
      </Text>
      {children}
    </PressableScale>
  );
}

function Selected({ id, onDecided }: { id: string; onDecided: () => void }) {
  const { t } = useTranslation();
  const { state, reload } = useReplyFile(id);
  if (state && 'data' in state) {
    const file = state.data;
    return (
      <>
        <Facts file={file} />
        <Decide
          // A new decision starts from an empty form.
          key={file.decisions.length}
          file={file}
          onDecided={async () => {
            await reload();
            onDecided();
          }}
        />
      </>
    );
  }
  if (state) return <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />;
  return <Loading />;
}

/** What was written, what it answers, what people say about it, and what was decided before. */
function Facts({ file }: { file: ReplyFile }) {
  const { t } = useTranslation();
  const { reply, review, reports, decisions } = file;
  return (
    <>
      <View className="gap-2 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title" accessibilityRole="header">
          {t('admin.replies.by', { name: reply.authorName })}
        </Text>
        <Text className="text-ink">{reply.body}</Text>
        <Text className="text-sm">
          {`${moment(reply.writtenAt)} · ${t(reply.hidden ? 'admin.replies.isHidden' : 'admin.replies.isShown')}`}
        </Text>
      </View>

      <View className="gap-2 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title" accessibilityRole="header">
          {t('admin.replies.review', { name: review.authorName })}
        </Text>
        <Stars value={review.rating} />
        <Text className={review.comment ? 'text-ink' : 'text-sm'}>
          {review.comment ?? t('admin.replies.noComment')}
        </Text>
      </View>

      <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title" accessibilityRole="header">
          {t('admin.replies.reports', { count: reports.length })}
        </Text>
        {reports.map((one) => (
          <View key={`${one.createdAt}${one.reason}`} className="gap-1 rounded-control bg-mist p-3">
            <Text className="font-semibold text-ink">{t(`replyReport.reason.${one.reason}`)}</Text>
            {one.details ? <Text className="text-ink">{one.details}</Text> : null}
            <Text className="text-sm">
              {[
                moment(one.createdAt),
                t(one.withAccount ? 'admin.replies.withAccount' : 'admin.replies.noAccount'),
                t(one.open ? 'admin.replies.open' : 'admin.replies.closed'),
              ].join(' · ')}
            </Text>
          </View>
        ))}
      </View>

      {decisions.length > 0 ? (
        <View className="gap-3 rounded-card bg-forest-soft p-4">
          <Text variant="title" accessibilityRole="header">
            {t('admin.replies.decisions')}
          </Text>
          {decisions.map((one) => (
            <View key={one.decidedAt} className="gap-1">
              <Text className="font-semibold text-ink">
                {t(`admin.replies.outcome.${one.outcome}`)}
              </Text>
              <Text className="text-ink">{one.reason}</Text>
              <Text className="text-sm">
                {`${moment(one.decidedAt)} · ${t(one.byMe ? 'admin.replies.byMe' : 'admin.replies.byOther')}`}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </>
  );
}

function Decide({ file, onDecided }: { file: ReplyFile; onDecided: () => Promise<void> }) {
  const { t } = useTranslation();
  const { hidden, id } = file.reply;
  // Hidden, all that is left is showing it again; shown, what was reported is hidden or kept.
  const outcomes: ReplyOutcome[] = hidden ? ['restored'] : ['hidden', 'kept'];
  const [outcome, setOutcome] = useState<ReplyOutcome | null>(hidden ? 'restored' : null);
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!hidden && !file.reports.some((one) => one.open)) {
    return <Text>{t('admin.replies.nothing')}</Text>;
  }
  if (file.conflict) {
    return (
      <Text accessibilityRole="alert" className="rounded-control bg-coral-soft p-3 text-ink">
        {t(hidden ? 'admin.replies.conflictHidden' : 'admin.replies.conflict')}
      </Text>
    );
  }

  const begin = () => {
    if (!outcome) return setFailure('replyOutcome');
    if (reason.trim().length < 20) return setFailure('decisionReason');
    setFailure(null);
    setConfirming(true);
  };
  const send = async () => {
    if (!outcome) return;
    setBusy(true);
    const failed = await decideAboutReply(id, outcome, reason.trim());
    setBusy(false);
    setFailure(failed);
    setConfirming(false);
    if (!failed || failed === 'replyDecided') await onDecided();
  };

  return (
    <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
      <Text variant="title" accessibilityRole="header">
        {t('admin.replies.decision')}
      </Text>
      <ReasonPicker
        label={t('admin.replies.decision')}
        options={outcomes.map((one) => ({ value: one, label: t(`admin.replies.choose.${one}`) }))}
        value={outcome}
        onChange={(one) => {
          setOutcome(one);
          setConfirming(false);
        }}
      />
      <Field
        box="short"
        accessibilityLabel={t('admin.replies.reasonLabel')}
        placeholder={t('admin.replies.reasonLabel')}
        value={reason}
        onChangeText={(text) => {
          setReason(text);
          setConfirming(false);
        }}
        multiline
        maxLength={2000}
      />
      <Text className="text-sm">
        {t(outcome === 'kept' ? 'admin.replies.reasonKept' : 'admin.replies.reasonHint')}
      </Text>
      <Text className="font-semibold text-ink text-sm">{t('admin.replies.noNames')}</Text>
      {failure ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      {confirming ? (
        <View className="gap-2 rounded-control bg-coral-soft p-3">
          <Text accessibilityRole="alert" className="text-ink">
            {t('admin.replies.confirm', { outcome: t(`admin.replies.outcome.${outcome}`) })}
          </Text>
          <Button label={t('admin.replies.confirmYes')} loading={busy} onPress={send} />
          <Button
            variant="ghost"
            label={t('admin.replies.confirmNo')}
            onPress={() => setConfirming(false)}
          />
        </View>
      ) : (
        <Button label={t('admin.replies.now')} onPress={begin} />
      )}
    </View>
  );
}
