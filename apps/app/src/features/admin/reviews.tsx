import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ErrorState, Loading } from '../../components/states';
import { Text } from '../../components/ui/text';
import { shortPeriod } from '../bookings/calendar';
import { moment } from '../disputes/api';
import { ReasonPicker } from '../reports/reason-picker';
import { Stars } from '../reviews/stars';
import { decideAboutReview, type ReviewFile, useReviewFile, type WithdrawalCause } from './api';
import { Card, DecisionForm, Decisions, LeaveIt, Reports } from './text-file';

const CAUSES: WithdrawalCause[] = ['not_this_care', 'fake', 'pressured'];

/** A reported review, with what helps to tell a hard opinion from one that is not real (spec 017). */
export function SelectedReview({ id, onDecided }: { id: string; onDecided: () => void }) {
  const { t } = useTranslation();
  const { state, reload } = useReviewFile(id);
  const average = useAverage();
  if (!state) return <Loading />;
  if ('failure' in state) {
    return <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />;
  }
  const { review, reply, booking, rating, reports, decisions } = state.data;
  const status = review.withdrawn
    ? 'isWithdrawn'
    : review.commentHidden
      ? 'isCommentHidden'
      : 'isShown';
  const dispute = booking.dispute;
  return (
    <>
      <Card
        title={t('admin.reviews.by', { author: review.authorName, subject: review.subjectName })}
      >
        <Stars value={review.rating} />
        <Text className={review.comment ? 'text-ink' : 'text-sm'}>
          {review.comment ?? t('admin.texts.noComment')}
        </Text>
        <Text className="text-sm">
          {`${moment(review.writtenAt)} · ${t(`admin.reviews.${status}`)}`}
        </Text>
        {reply ? (
          <View className="gap-1 rounded-control bg-mist p-3">
            <Text variant="label">{t('admin.reviews.reply', { name: review.subjectName })}</Text>
            <Text className="text-ink">{reply.body}</Text>
            {reply.hidden ? (
              <Text className="text-sm">{t('admin.reviews.replyHidden')}</Text>
            ) : null}
          </View>
        ) : null}
      </Card>
      <Card title={t('admin.reviews.booking')}>
        <Text className="text-ink">
          {`${t(`search.service.${booking.service}`)} · ${shortPeriod(booking.from, booking.to)}`}
        </Text>
        <Text className="text-ink">
          {booking.payment
            ? t('admin.reviews.payment', {
                status: t(`admin.paymentStatus.${booking.payment}`, booking.payment),
              })
            : t('admin.reviews.noPayment')}
        </Text>
        <Text className="text-ink">
          {dispute
            ? t('admin.reviews.dispute.author', {
                name: dispute.byAuthor ? review.authorName : review.subjectName,
                reason: t(`disputes.reason.${dispute.reason}`, dispute.reason),
                status: t(`admin.reviews.dispute.status.${dispute.status}`, dispute.status),
              })
            : t('admin.reviews.dispute.none')}
        </Text>
      </Card>
      <Card title={t('admin.reviews.rating', { name: review.subjectName })}>
        <Text className="text-ink">
          {t('admin.reviews.with', { rating: average(rating.with) })}
        </Text>
        <Text className="text-ink">
          {t('admin.reviews.without', { rating: average(rating.without) })}
        </Text>
      </Card>
      <Reports reports={reports} />
      <Decisions
        decisions={decisions.map((one) => ({
          ...one,
          title: [
            t(`admin.reviews.outcome.${one.outcome}`),
            ...(one.cause ? [t(`admin.reviews.cause.${one.cause}`)] : []),
          ].join(' · '),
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

function Decide({ file, onDecided }: { file: ReviewFile; onDecided: () => Promise<void> }) {
  const { t } = useTranslation();
  const average = useAverage();
  const [cause, setCause] = useState<WithdrawalCause | null>(null);
  const { review, rating, options } = file;
  if (file.conflict) {
    const waiting = !review.withdrawn && file.reports.some((one) => one.open);
    return <LeaveIt text={t(waiting ? 'admin.reviews.conflict' : 'admin.reviews.conflictUndo')} />;
  }
  if (options.length === 0) return <Text>{t('admin.texts.nothing')}</Text>;

  const change = (before: ReviewFile['rating']['with'], after: ReviewFile['rating']['with']) => (
    <Text className="rounded-control bg-mist p-3 text-ink">
      {t('admin.reviews.change', {
        name: review.subjectName,
        before: average(before),
        after: average(after),
      })}
    </Text>
  );
  const more = {
    kept: null,
    comment_hidden: null,
    withdrawn: (
      <>
        <Text variant="label">{t('admin.reviews.causeLabel')}</Text>
        <ReasonPicker
          label={t('admin.reviews.causeLabel')}
          options={CAUSES.map((one) => ({ value: one, label: t(`admin.reviews.cause.${one}`) }))}
          value={cause}
          onChange={setCause}
        />
        <Text className="text-sm">{t('admin.reviews.causeHint')}</Text>
        {change(rating.with, rating.without)}
      </>
    ),
    // Undoing a hidden comment leaves the rating as it was.
    restored: review.withdrawn ? change(rating.without, rating.with) : null,
  };

  return (
    <DecisionForm
      options={options.map((one) => ({
        value: one,
        label: t(`admin.reviews.choose.${one}`),
        recorded: t(`admin.reviews.outcome.${one}`),
        hint: t(one === 'kept' ? 'admin.reviews.reasonKept' : 'admin.reviews.reasonHint'),
        more: more[one],
      }))}
      problem={(outcome) => (outcome === 'withdrawn' && !cause ? 'reviewCause' : null)}
      send={(outcome, reason) =>
        decideAboutReview(review.id, outcome, reason, outcome === 'withdrawn' ? cause : null)
      }
      onDecided={onDecided}
    />
  );
}

function useAverage() {
  const { t } = useTranslation();
  return (rating: { average: number; count: number } | null) =>
    rating
      ? t('admin.reviews.average', {
          average: rating.average.toLocaleString('es-ES', { minimumFractionDigits: 1 }),
          count: rating.count,
        })
      : t('admin.reviews.noRating');
}
