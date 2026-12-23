import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Fold } from '../../components/ui/fold';
import { Text } from '../../components/ui/text';
import { shownMoment } from '../bookings/calendar';
import { type MoneyState, MoneyTag } from '../bookings/money-tag';
import { euros } from '../sitter/money';
import { goTo, sendPayment, useBookingPayment } from './api';

/** While the gateway has not confirmed the payment, the screen asks again every few seconds, for a minute. */
const POLL_MS = 3000;
const POLL_TIMES = 20;

/** The payment of a booking, read again when something moves it, and the way to pay it. */
export function useMoney({
  id,
  cancelled,
  refresh,
  onChange,
}: {
  id: string;
  cancelled: boolean;
  /** Bumped when something around the money changes, like a dispute that holds it. */
  refresh: number;
  /** Called when the money moves on (paid, handed over, returned), so the booking is read again too. */
  onChange: (status: string) => void;
}) {
  const { state, failure: unread, answered, reload } = useBookingPayment(id);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Cancelling moves the money: what is on screen is read again when the booking changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `cancelled` and `refresh` are triggers, not values used
  useEffect(() => {
    reload();
  }, [cancelled, refresh, reload]);
  const pending = state?.status === 'pending';
  // What the booking says depends on whether it was paid: when the payment moves on, it is read again.
  const shown = state?.status ?? null;
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (shown === null) return;
    if (last.current !== null && last.current !== shown) onChange(shown);
    last.current = shown;
  }, [shown, onChange]);
  useEffect(() => {
    if (!pending) return;
    let left = POLL_TIMES;
    const timer = setInterval(() => {
      reload();
      if (--left <= 0) clearInterval(timer);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [pending, reload]);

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
  return { state, unread, answered, reload, pay, busy, failure };
}

type Money = ReturnType<typeof useMoney>;

const Simulated = () => {
  const { t } = useTranslation();
  return (
    <View className="rounded-control bg-sun-soft px-3 py-2">
      <Text className="text-sm text-ink">{t('payments.simulated')}</Text>
    </View>
  );
};

/** Paying, with until when, how much and what happens to the money all in sight (FR-007 of spec 020). */
export function PayNow({ money, payBy }: { money: Money; payBy: string | null }) {
  const { t } = useTranslation();
  const { state, pay, busy, failure } = money;
  if (!state?.canPay) return null;
  const amount = euros(state.amountCents);
  const pending = state.status === 'pending';
  return (
    <>
      {pending ? (
        <Text className="text-ink">{t('payments.owner.pending', { amount, refund: '' })}</Text>
      ) : null}
      {payBy ? (
        <View className="rounded-control bg-sun-soft p-3">
          <Text className="font-semibold text-ink">
            {t('payments.deadline', { when: shownMoment(payBy) })}
          </Text>
        </View>
      ) : null}
      {failure ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      <Actions
        primary={
          <Button
            label={t(pending ? 'payments.continuePay' : 'payments.pay', { amount })}
            loading={busy}
            onPress={pay}
          />
        }
      />
      <Text className="text-sm">{t('payments.heldNote')}</Text>
      {state.simulated ? <Simulated /> : null}
    </>
  );
}

/** The price in one line of the booking and, once there is a payment, where the money is; the rest, on tapping it. */
export function MoneyLine({
  money,
  role,
  totalCents,
  cancelled,
}: {
  money: Money;
  role: 'owner' | 'sitter';
  totalCents: number;
  /** Cancelled: money that went to the sitter was not for a care that took place. */
  cancelled: boolean;
}) {
  const { t } = useTranslation();
  const { state } = money;
  const total = euros(totalCents);
  if (!state) return <Text className="font-semibold text-ink">{total}</Text>;
  const unpaid = state.status === 'unpaid' || state.status === 'pending';
  const stateTag: MoneyState = state.status === 'pending' ? 'pending' : 'unpaid';
  // The owner reads what is left to pay over the button; the sitter, what they will get once it is paid.
  if (unpaid && role === 'owner') {
    return (
      <View className="flex-row items-center gap-2">
        <Text className="font-semibold text-ink">{total}</Text>
        <MoneyTag state={stateTag} />
      </View>
    );
  }
  if (unpaid) {
    return (
      <Fold bare label={total} value={<MoneyTag state={stateTag} />}>
        <Text className="text-ink">
          {t(`payments.sitter.${state.status === 'pending' ? 'pending' : 'unpaid'}`, {
            amount: euros(state.payoutCents),
          })}
        </Text>
        {state.simulated ? <Simulated /> : null}
      </Fold>
    );
  }
  const key: MoneyState =
    state.frozen && state.status === 'held'
      ? 'frozen'
      : cancelled && state.status === 'released'
        ? 'cancelledKept'
        : state.status;
  return (
    <Fold bare label={total} value={<MoneyTag state={key} />}>
      <Text className="text-ink">
        {t(`payments.${role}.${key}`, {
          amount: euros(role === 'sitter' ? state.payoutCents : state.amountCents),
          refund: euros(state.refundCents),
        })}
      </Text>
      {state.simulated ? <Simulated /> : null}
    </Fold>
  );
}
