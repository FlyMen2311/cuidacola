import { type Control, Controller, type FieldValues, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Unfold } from '../../components/motion';
import { Switch } from '../../components/ui/switch';
import { Text } from '../../components/ui/text';
import { TextField } from '../../components/ui/text-field';
import type { OfferValues } from './schema';

const services = ['boarding', 'visits', 'walks'] as const;

/** One switch for each service: only what is offered asks for a price (spec 020, D10). */
export function ServicePrices({
  control,
  error,
}: {
  control: Control<OfferValues, unknown, FieldValues>;
  error?: string;
}) {
  const { t } = useTranslation();
  // The form does not clear an error about the whole group when one of its fields changes.
  const none = Object.values(useWatch({ control, name: 'services' })).every(({ on }) => !on);

  return (
    <View className="gap-1">
      <Text variant="label">{t('offer.services')}</Text>
      <Text className="text-sm">{t('offer.servicesHint')}</Text>
      <View className="mt-1 rounded-card bg-surface px-4 py-1 shadow-card">
        {services.map((service, index) => (
          <Controller
            key={service}
            control={control}
            name={`services.${service}.on`}
            render={({ field }) => (
              <View className={index > 0 ? 'border-mist border-t' : ''}>
                <View className="min-h-14 flex-row items-center justify-between gap-3">
                  <Text className="flex-1 font-semibold text-ink">{t(`sitter.${service}`)}</Text>
                  <Switch
                    label={t(`sitter.${service}`)}
                    value={field.value}
                    onChange={field.onChange}
                  />
                </View>
                <Unfold open={field.value}>
                  <View className="pb-4">
                    <TextField
                      control={control}
                      name={`services.${service}.price`}
                      label={t(`offer.priceOf.${service}`)}
                      keyboardType="decimal-pad"
                      maxLength={6}
                    />
                  </View>
                </Unfold>
              </View>
            )}
          />
        ))}
      </View>
      {error && none ? (
        <Text accessibilityRole="alert" className="text-danger text-sm">
          {t(`errors.${error}`)}
        </Text>
      ) : null}
    </View>
  );
}
