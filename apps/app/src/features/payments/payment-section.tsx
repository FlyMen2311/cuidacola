import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { euros } from '../sitter/money';
import { goTo, sendPayment, useBookingPayment } from './api';
import { PayoutSetup } from './payout-setup';

/** While the gateway has not confirmed the payment, the screen asks again every few seconds, for a minute. */
const POLL_MS = 3000;
const POLL_TIMES = 20;

/** The money of a booking: pay it, and see it held, handed over or returned. */
export function PaymentSection({
  id,
  role,
  cancelled = false,
  refresh = 0,
}: {
  id: string;
  role: 'owner' | 'sitter';
  /** Cancelled: money that went to the sitter was not for a care that took place. */
  cancelled?: boolean;
  /** Bumped when something around the money changes, like a dispute that holds it. */
  refresh?: number;
}) {
  const { t } = useTranslation();
  const { state, reload } = useBookingPayment(id);
  const [failure, setFailure] = useState<string | null>(null);
  // Cancelling moves the money: what is on screen is read again when the booking changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `cancelled` and `refresh` are triggers, not values used
  useEffect(() => {
    reload();
  }, [cancelled, refresh, reload]);
  const [busy, setBusy] = useState(false);
  const pending = state?.status === 'pending';
  useEffect(() => {
    if (!pending) return;
    let left = POLL_TIMES;
    const timer = setInterval(() => {
      reload();
      if (--left <= 0) clearInterval(timer);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [pending, reload]);

  // Nothing to say before the booking is accepted, unless money already moved. The sitter has nothing to see
  // while the owner is still on the payment page.
  if (!state || (state.status === 'unpaid' && !state.canPay)) return null;
  if (state.status === 'pending' && role === 'sitter') return null;

  const pay = async () => {
    setBusy(true);
    const sent = await sendPayment(id);
    if ('failure' in sent) {
      setFailure(sent.failure);
    } else if (sent.url) {
      goTo(sent.url);
      return;
    } else {
      setFailure(null);
    }
    await reload();
    setBusy(false);
  };
  const amount = euros(role === 'sitter' ? state.payoutCents : state.amountCents);
  const refund = euros(state.refundCents);
  const key =
    state.frozen && state.status === 'held'
      ? 'frozen'
      : cancelled && state.status === 'released'
        ? 'cancelledKept'
        : state.status;

  return (
    <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
      <Text variant="title">{t('payments.title')}</Text>
      <Text className="text-ink">{t(`payments.${role}.${key}`, { amount, refund })}</Text>
      {state.canPay ? (
        <>
          {failure ? (
            <Text accessibilityRole="alert" className="text-sm text-danger">
              {t(`errors.${failure}`)}
            </Text>
          ) : null}
          <Button
            label={t(state.status === 'pending' ? 'payments.continuePay' : 'payments.pay', {
              amount,
            })}
            loading={busy}
            onPress={pay}
          />
          <Text className="text-sm">{t('payments.heldNote')}</Text>
        </>
      ) : null}
      {state.payoutBlocked ? <PayoutSetup waiting /> : null}
      {state.simulated ? (
        <View className="rounded-control bg-sun-soft px-3 py-2">
          <Text className="text-sm text-ink">{t('payments.simulated')}</Text>
        </View>
      ) : null}
    </View>
  );
}
