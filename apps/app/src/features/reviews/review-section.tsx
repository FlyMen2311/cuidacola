import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { Text } from '../../components/ui/text';
import { sendReview, useBookingReview } from './api';
import { ReplyBlock } from './reply-block';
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

  if (!state) return null;
  const { canReview, mine, theirs, about } = state;
  if (!done && !mine) return null;

  const submit = async () => {
    if (rating === 0) return setFailure('reviewNoRating');
    setBusy(true);
    const failed = await sendReview(id, rating, comment.trim() || null);
    setFailure(failed);
    if (!failed) await reload();
    setBusy(false);
  };

  return (
    <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
      <Text variant="title">{t('reviews.title')}</Text>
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
          <Text className="text-sm">{t('reviews.blind')}</Text>
        </View>
      ) : null}

      {mine ? (
        <View className="gap-1">
          <Text variant="label">{t('reviews.yours')}</Text>
          <Stars value={mine.rating} />
          {mine.comment ? <Text className="text-ink">{mine.comment}</Text> : null}
          {mine.reply ? <ReplyBlock label={t('reviews.theirReply')} reply={mine.reply} /> : null}
        </View>
      ) : null}
      {mine && !theirs ? <Text className="text-sm">{t('reviews.waiting')}</Text> : null}
      {theirs ? (
        <View className="gap-1">
          <Text variant="label">{t('reviews.theirs')}</Text>
          <Stars value={theirs.rating} />
          {theirs.comment ? <Text className="text-ink">{theirs.comment}</Text> : null}
          {theirs.reply ? <ReplyBlock label={t('reviews.yourReply')} reply={theirs.reply} /> : null}
        </View>
      ) : null}
    </View>
  );
}
