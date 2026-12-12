import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { euros } from '../sitter/money';
import { sendPayment, useBookingPayment } from './api';

/** The money of a booking: pay it, and see it held, handed over or returned. */
export function PaymentSection({
  id,
  role,
  cancelled = false,
}: {
  id: string;
  role: 'owner' | 'sitter';
  /** Cancelled: money that went to the sitter was not for a care that took place. */
  cancelled?: boolean;
}) {
  const { t } = useTranslation();
  const { state, reload } = useBookingPayment(id);
  const [failure, setFailure] = useState<string | null>(null);
  // Cancelling moves the money: what is on screen is read again when the booking changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `cancelled` is the trigger, not a value used
  useEffect(() => {
    reload();
  }, [cancelled, reload]);
  const [busy, setBusy] = useState(false);

  // Nothing to say before the booking is accepted, unless money already moved.
  if (!state || (state.status === 'unpaid' && !state.canPay)) return null;

  const pay = async () => {
    setBusy(true);
    const failed = await sendPayment(id);
    setFailure(failed);
    await reload();
    setBusy(false);
  };
  const amount = euros(role === 'sitter' ? state.payoutCents : state.amountCents);
  const refund = euros(state.refundCents);
  const key = cancelled && state.status === 'released' ? 'cancelledKept' : state.status;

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
          <Button label={t('payments.pay', { amount })} loading={busy} onPress={pay} />
          <Text className="text-sm">{t('payments.heldNote')}</Text>
        </>
      ) : null}
      {state.simulated ? (
        <Text className="text-sm text-coral">{t('payments.simulated')}</Text>
      ) : null}
    </View>
  );
}
