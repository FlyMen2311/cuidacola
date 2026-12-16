import { useTranslation } from 'react-i18next';

import { Text } from '../../components/ui/text';

/** What a review says, or that the team hid it: that is why there are stars without words. */
export function ReviewComment({
  review,
}: {
  review: { comment: string | null; commentHidden: boolean };
}) {
  const { t } = useTranslation();
  if (review.commentHidden) return <Text className="text-sm">{t('reviews.commentHidden')}</Text>;
  return review.comment ? <Text className="text-ink">{review.comment}</Text> : null;
}
