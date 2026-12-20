import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View, type ViewInstance } from 'react-native';

import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { Fold } from '../../components/ui/fold';
import { Text } from '../../components/ui/text';
import { useReport } from '../reports/text-report-form';
import { sendReply, sendReview, type useBookingReview } from './api';
import { ReplyBlock } from './reply-block';
import { ReviewComment } from './review-comment';
import { REVIEW_DAYS } from './review-days';
import { ReviewsExplained } from './reviews-explained';
import { RatingTag, Stars } from './stars';

type Reviewing = ReturnType<typeof useBookingReview>;
type Role = 'owner' | 'sitter';

/** Writing mine, on a finished booking. It opens from its button, which is gone: it takes the focus. */
export function ReviewForm({
  id,
  role,
  reviewing,
  focused = false,
}: {
  id: string;
  role: Role;
  reviewing: Reviewing;
  focused?: boolean;
}) {
  const { t } = useTranslation();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const top = useRef<ViewInstance>(null);
  useEffect(() => {
    if (focused && Platform.OS === 'web') top.current?.focus();
  }, [focused]);

  const submit = async () => {
    if (rating === 0) return setFailure('reviewNoRating');
    setBusy(true);
    const failed = await sendReview(id, rating, comment.trim() || null);
    setFailure(failed);
    if (!failed) await reviewing.reload();
    setBusy(false);
  };

  return (
    <View ref={top} tabIndex={-1} className="gap-3 outline-none web:scroll-my-24">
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
      <Actions primary={<Button label={t('reviews.send')} loading={busy} onPress={submit} />} />
      <Text className="text-sm">{t('reviews.blind', { days: REVIEW_DAYS })}</Text>
    </View>
  );
}

/** What each side wrote, how the other is rated and how reviews work, in one line that opens. */
export function ReviewsFold({
  id,
  role,
  reviewing,
  withForm,
}: {
  id: string;
  role: Role;
  reviewing: Reviewing;
  /** Something more pressing has the button, and mine can still be written: the form is here. */
  withForm: boolean;
}) {
  const { t } = useTranslation();
  const { state, reload } = reviewing;
  const report = useReport('review', state?.theirs?.id ?? '', t('reviews.theirs'));
  const [answer, setAnswer] = useState('');
  const [replyFailure, setReplyFailure] = useState<string | null>(null);
  const [replying, setReplying] = useState(false);

  if (!state) return null;
  const { mine, theirs, waiting, about } = state;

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

  const value = [
    mine && t('reviews.yoursShort', { rating: mine.rating }),
    theirs && t('reviews.theirsShort', { rating: theirs.rating }),
  ].filter(Boolean);

  return (
    <Fold label={t('reviews.title')} value={value.join(' · ') || undefined}>
      <ReviewsExplained />
      {about ? (
        <View className="gap-1">
          <Text className="text-sm">
            {t(role === 'sitter' ? 'reviews.ofOwner' : 'reviews.ofSitter')}
          </Text>
          <RatingTag rating={about} />
        </View>
      ) : null}

      {withForm ? <ReviewForm id={id} role={role} reviewing={reviewing} /> : null}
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
              <Actions
                primary={
                  <Button label={t('reviews.replySend')} loading={replying} onPress={reply} />
                }
              />
              <Text className="text-sm">{t('reviews.replyOnce')}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </Fold>
  );
}
