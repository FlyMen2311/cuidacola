import { useTranslation } from 'react-i18next';

import { ErrorState, Loading } from '../../components/states';
import { Text } from '../../components/ui/text';
import { moment } from '../disputes/api';
import { Stars } from '../reviews/stars';
import { decideAboutReply, type ReplyFile, type ReplyOutcome, useReplyFile } from './api';
import { Card, DecisionForm, Decisions, LeaveIt, Reports } from './text-file';

/** A reported answer: what it says, what it answers, and what to do with it (spec 016). */
export function SelectedReply({ id, onDecided }: { id: string; onDecided: () => void }) {
  const { t } = useTranslation();
  const { state, reload } = useReplyFile(id);
  if (!state) return <Loading />;
  if ('failure' in state) {
    return <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />;
  }
  const { reply, review, reports, decisions } = state.data;
  return (
    <>
      <Card title={t('admin.replies.by', { name: reply.authorName })}>
        <Text className="text-ink">{reply.body}</Text>
        <Text className="text-sm">
          {`${moment(reply.writtenAt)} · ${t(reply.hidden ? 'admin.replies.isHidden' : 'admin.replies.isShown')}`}
        </Text>
      </Card>
      <Card title={t('admin.replies.review', { name: review.authorName })}>
        <Stars value={review.rating} />
        <Text className={review.comment ? 'text-ink' : 'text-sm'}>
          {review.comment ?? t('admin.texts.noComment')}
        </Text>
      </Card>
      <Reports reports={reports} />
      <Decisions
        decisions={decisions.map((one) => ({
          ...one,
          title: t(`admin.replies.outcome.${one.outcome}`),
        }))}
      />
      <Decide
        // A new decision starts from an empty form.
        key={decisions.length}
        file={state.data}
        onDecided={async () => {
          await reload();
          onDecided();
        }}
      />
    </>
  );
}

function Decide({ file, onDecided }: { file: ReplyFile; onDecided: () => Promise<void> }) {
  const { t } = useTranslation();
  const { hidden, id } = file.reply;
  if (!hidden && !file.reports.some((one) => one.open)) {
    return <Text>{t('admin.texts.nothing')}</Text>;
  }
  if (file.conflict) {
    return <LeaveIt text={t(hidden ? 'admin.replies.conflictHidden' : 'admin.replies.conflict')} />;
  }
  // Hidden, all that is left is showing it again; shown, what was reported is hidden or kept.
  const outcomes: ReplyOutcome[] = hidden ? ['restored'] : ['hidden', 'kept'];
  return (
    <DecisionForm
      options={outcomes.map((one) => ({
        value: one,
        label: t(`admin.replies.choose.${one}`),
        recorded: t(`admin.replies.outcome.${one}`),
        hint: t(one === 'kept' ? 'admin.replies.reasonKept' : 'admin.replies.reasonHint'),
      }))}
      send={(outcome, reason) => decideAboutReply(id, outcome, reason)}
      onDecided={onDecided}
    />
  );
}
