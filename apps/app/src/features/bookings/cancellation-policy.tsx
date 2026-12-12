import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '../../components/ui/text';

/**
 * What cancelling costs, said before asking for a booking (spec 010, FR-001 and FR-003). The same
 * steps the server applies; the amount is always worked out there.
 */
export function CancellationPolicy({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <View className={`gap-1 ${className}`}>
      <Text className="text-sm font-semibold text-ink">{t('cancel.policy.title')}</Text>
      <Text className="text-sm">{t('cancel.policy.owner')}</Text>
      <Text className="text-sm">{t('cancel.policy.sitter')}</Text>
    </View>
  );
}
