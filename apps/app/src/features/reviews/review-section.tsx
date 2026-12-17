import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { Text } from '../../components/ui/text';
import { useReport } from '../reports/text-report-form';
import { sendReply, sendReview, useBookingReview } from './api';
import { ReplyBlock } from './reply-block';
import { ReviewComment } from './review-comment';
import { REVIEW_DAYS } from './review-days';
import { ReviewsExplained } from './reviews-explained';
import { RatingTag, Stars } from './stars';

/** On a finished booking: write yours, see what the other wrote, and how they are rated. */
export function ReviewSection({
  id,
  role,
  done,
}: {
  id: string;
  role: 'owner' | 'sitter';
  done: boolean;
}) {
  const { t } = useTranslation();
  const { state, reload } = useBookingReview(id);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState('');
  const [replyFailure, setReplyFailure] = useState<string | null>(null);
  const [replying, setReplying] = useState(false);
  const report = useReport('review', state?.theirs?.id ?? '', t('reviews.theirs'));

  if (!state) return null;
  const { canReview, mine, theirs, waiting, about } = state;
  if (!done && !mine) return null;

  const submit = async () => {
    if (rating === 0) return setFailure('reviewNoRating');
    setBusy(true);
    const failed = await sendReview(id, rating, comment.trim() || null);
    setFailure(failed);
    if (!failed) await reload();
    setBusy(false);
  };

  const reply = async () => {
    if (!theirs || replying || !answer.trim()) return;
    setReplying(true);
    const failed = await sendReply(
      id,
      role === 'sitter' ? 'owner_to_sitter' : 'sitter_to_owner',
      answer.trim(),
    );
    setReplyFailure(failed);
    if (!failed) await reload();
    setReplying(false);
  };
  return (
    <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
      <Text variant="title">{t('reviews.title')}</Text>
      <ReviewsExplained />
      {about ? (
        <View className="gap-1">
          <Text className="text-sm">
            {t(role === 'sitter' ? 'reviews.ofOwner' : 'reviews.ofSitter')}
          </Text>
          <RatingTag rating={about} />
        </View>
      ) : null}

      {canReview ? (
        <View className="gap-3">
          <Text className="text-ink">
            {t(role === 'owner' ? 'reviews.askOwner' : 'reviews.askSitter')}
          </Text>
          <Stars value={rating} onChange={setRating} />
          <View className="gap-1">
            <Text variant="label">{t('reviews.comment')}</Text>
            <Field
              box="short"
              accessibilityLabel={t('reviews.comment')}
              value={comment}
              onChangeText={setComment}
              multiline
              maxLength={1000}
            />
          </View>
          {failure ? (
            <Text accessibilityRole="alert" className="text-sm text-danger">
              {t(`errors.${failure}`)}
            </Text>
          ) : null}
          <Button label={t('reviews.send')} loading={busy} onPress={submit} />
          <Text className="text-sm">{t('reviews.blind', { days: REVIEW_DAYS })}</Text>
        </View>
      ) : null}

      {mine ? (
        <View className="gap-1">
          <Text variant="label">{t('reviews.yours')}</Text>
          <Stars value={mine.rating} />
          {mine.comment ? <Text className="text-ink">{mine.comment}</Text> : null}
          {mine.withdrawn || mine.commentHidden ? (
            <Text className="text-sm">
              {t(mine.withdrawn ? 'reviews.yourWithdrawn' : 'reviews.yourCommentHidden')}
            </Text>
          ) : null}
          {mine.reply ? <ReplyBlock label={t('reviews.theirReply')} reply={mine.reply} /> : null}
        </View>
      ) : null}
      {waiting ? (
        <Text className="text-sm">{t('reviews.waiting', { days: REVIEW_DAYS })}</Text>
      ) : null}
      {theirs ? (
        <View className="gap-1">
          <View className="flex-row items-center justify-between">
            <Text variant="label">{t('reviews.theirs')}</Text>
            {report.menu}
          </View>
          <Stars value={theirs.rating} />
          <ReviewComment review={theirs} />
          {report.form}
          {theirs.reply ? (
            <ReplyBlock own label={t('reviews.yourReply')} reply={theirs.reply} />
          ) : null}
          {theirs.canReply ? (
            <View className="mt-2 gap-2">
              <Text variant="label">{t('reviews.replyTitle')}</Text>
              <Field
                box="short"
                accessibilityLabel={t('reviews.replyTitle')}
                value={answer}
                onChangeText={setAnswer}
                multiline
                maxLength={1000}
              />
              <Text className="text-sm">{t('reviews.replyCount', { count: answer.length })}</Text>
              {replyFailure ? (
                <Text accessibilityRole="alert" className="text-sm text-danger">
                  {t(`errors.${replyFailure}`)}
                </Text>
              ) : null}
              <Button label={t('reviews.replySend')} loading={replying} onPress={reply} />
              <Text className="text-sm">{t('reviews.replyOnce')}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
