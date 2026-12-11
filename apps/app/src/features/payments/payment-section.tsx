import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { euros } from '../sitter/money';
import { sendPayment, useBookingPayment } from './api';

/** The money of a booking: pay it, and see it held, handed over or returned. */
export function PaymentSection({ id, role }: { id: string; role: 'owner' | 'sitter' }) {
  const { t } = useTranslation();
  const { state, reload } = useBookingPayment(id);
  const [failure, setFailure] = useState<string | null>(null);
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

  return (
    <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
      <Text variant="title">{t('payments.title')}</Text>
      <Text className="text-ink">{t(`payments.${role}.${state.status}`, { amount })}</Text>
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
