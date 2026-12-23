import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ErrorState } from '../../components/states';
import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { startPayoutSetup, usePayoutAccount } from './api';

/** Where a sitter is paid: set up once on the payment provider's pages. Hidden while payments are simulated. */
export function PayoutSetup({ waiting = false }: { waiting?: boolean }) {
  const { t } = useTranslation();
  const { state: account, failure: unread, reload } = usePayoutAccount();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  if (unread) return <ErrorState message={t('payouts.unread')} retry={reload} />;
  if (!account || account.simulated) return null;

  const go = async () => {
    setBusy(true);
    setFailure(await startPayoutSetup());
    setBusy(false);
  };
  const ready = account.status === 'active';

  return (
    <View className="gap-2 rounded-control bg-forest-soft p-3">
      <Text className="font-semibold text-ink">{t('payouts.title')}</Text>
      <Text className="text-sm text-ink">
        {t(waiting && !ready ? 'payouts.waiting' : `payouts.${account.status}`)}
      </Text>
      {failure ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      {ready ? null : (
        <Actions
          primary={
            <Button
              label={t(account.status === 'not_started' ? 'payouts.setUp' : 'payouts.continue')}
              loading={busy}
              onPress={go}
            />
          }
        />
      )}
    </View>
  );
}
