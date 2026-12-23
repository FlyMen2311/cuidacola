import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Question, useAsked } from '../../components/ui/question';
import { Text } from '../../components/ui/text';
import { euros } from '../sitter/money';
import { answer, type Booking, readCancellation } from './api';
import { shortDay } from './calendar';

type Preview = Extract<Awaited<ReturnType<typeof readCancellation>>, { data: unknown }>['data'];

/**
 * Cancelling, with what happens to the money said before it is done (spec 010). The amount shown is
 * sent back with the confirmation: if a new day began in between and the policy moved, the server
 * refuses and the new figure is shown to be confirmed again.
 */
export function CancelSection({
  booking,
  onDone,
  onFailure,
}: {
  booking: Booking;
  onDone: () => Promise<void>;
  onFailure: (failure: string | null) => void;
}) {
  const { t } = useTranslation();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState<'reading' | 'cancelling' | null>(null);
  const [changed, setChanged] = useState(false);
  const [stuck, setStuck] = useState<string | null>(null);
  const { question, back } = useAsked(preview !== null);

  /**
   * What can be tried again is said here, next to the button: the top of the booking is out of sight. The
   * rest is said there, because the booking has changed and this section may be gone.
   */
  const tell = (failure: string | null) => {
    const again = failure === 'offline' || failure === 'unknown';
    setStuck(again ? failure : null);
    onFailure(again ? null : failure);
    return again;
  };

  const read = async () => {
    setBusy('reading');
    const result = await readCancellation(booking.id);
    setBusy(null);
    if ('failure' in result) {
      tell(result.failure);
      return false;
    }
    tell(null);
    setPreview(result.data);
    return true;
  };

  const confirm = async () => {
    if (!preview) return;
    setBusy('cancelling');
    const result = await answer(
      booking.id,
      'cancelled',
      preview.paid ? preview.refundCents : undefined,
    );
    if ('failure' in result && result.failure === 'refundChanged') {
      // The day turned: show the new figure and ask again.
      setChanged(true);
      await read();
      setBusy(null);
      return;
    }
    if (!tell('failure' in result ? result.failure : null)) {
      setPreview(null);
      await onDone();
    }
    setBusy(null);
  };

  const notice = stuck ? (
    <Text accessibilityRole="alert" className="text-sm text-danger">
      {t(`errors.${stuck}`)}
    </Text>
  ) : null;

  if (!preview) {
    return (
      <View className="gap-2">
        {notice}
        <Actions
          primary={
            <Button
              ref={back}
              variant="critical"
              label={t('bookings.cancel')}
              loading={busy === 'reading'}
              onPress={read}
            />
          }
        />
      </View>
    );
  }

  const amounts = {
    refund: euros(preview.refundCents),
    kept: euros(preview.keptCents),
    percent: preview.percent,
    date: preview.holdsUntil ? shortDay(preview.holdsUntil) : '',
  };
  const mine = booking.role === 'owner' ? 'owner' : 'sitter';
  const money = !preview.paid
    ? 'unpaid'
    : mine === 'sitter'
      ? 'sitter'
      : preview.percent === 100
        ? 'all'
        : preview.percent === 0
          ? 'none'
          : 'part';

  return (
    <Question
      ref={question}
      native="summary"
      className="rounded-card bg-surface p-4 shadow-card"
      says={
        <>
          <Text variant="title" accessibilityRole="header">
            {t('cancel.title')}
          </Text>
          {changed ? (
            <Text accessibilityRole="alert" className="rounded-control bg-sun p-3 text-ink">
              {t('cancel.changed')}
            </Text>
          ) : null}
          <Text className="text-ink">{t(`cancel.money.${money}`, amounts)}</Text>
          {preview.paid && mine === 'owner' && preview.holdsUntil ? (
            <Text className="text-sm">{t('cancel.until', amounts)}</Text>
          ) : null}
        </>
      }
    >
      {notice}
      <Actions
        primary={
          <Button
            variant="danger"
            label={t('bookings.confirmCancel')}
            loading={busy === 'cancelling'}
            onPress={confirm}
          />
        }
        secondary={
          <Button
            variant="ghost"
            label={t('bookings.keep')}
            onPress={() => {
              setPreview(null);
              setChanged(false);
              setStuck(null);
            }}
          />
        }
      />
    </Question>
  );
}
