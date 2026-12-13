import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { PayoutSetup } from '../payments/payout-setup';
import { useMyOffer } from './api';
import { euros } from './money';

const services = ['boarding', 'visits', 'walks'] as const;

/** Inside the sitter card of an active sitter: what is offered and the way to change it. */
export function SitterSection({ hasPhoto }: { hasPhoto: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const state = useMyOffer();
  if (!state || !('data' in state)) return null;
  const { offer } = state.data;

  return (
    <View className="gap-2">
      {offer
        ? services.map((service) => {
            const cents = offer.prices[service];
            return cents ? (
              <View key={service} className="flex-row justify-between">
                <Text className="text-ink">{t(`offer.price.${service}`)}</Text>
                <Text className="font-semibold text-ink">{euros(cents)}</Text>
              </View>
            ) : null;
          })
        : null}
      {hasPhoto ? null : <Text className="text-sm text-ink">{t('offer.needsPhoto')}</Text>}
      <Button
        label={t(offer ? 'offer.edit' : 'offer.complete')}
        onPress={() => router.push('/sitter')}
      />
      <PayoutSetup />
    </View>
  );
}
