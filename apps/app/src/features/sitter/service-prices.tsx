import {
  type Control,
  Controller,
  type FieldValues,
  type UseFormClearErrors,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Unfold } from '../../components/motion';
import { useChoiceRef } from '../../components/scroll-to';
import { Switch } from '../../components/ui/switch';
import { Text } from '../../components/ui/text';
import { TextField } from '../../components/ui/text-field';
import type { OfferValues } from './schema';

const services = ['boarding', 'visits', 'walks'] as const;

/** One switch for each service: only what is offered asks for a price (spec 020, D10). */
export function ServicePrices({
  control,
  error,
  clearErrors,
}: {
  control: Control<OfferValues, unknown, FieldValues>;
  /** Said when none is on. */
  error?: string;
  clearErrors: UseFormClearErrors<OfferValues>;
}) {
  const { t } = useTranslation();
  const choiceRef = useChoiceRef();

  return (
    <View className="gap-1">
      <Text variant="label">{t('offer.services')}</Text>
      <Text className="text-sm">{t('offer.servicesHint')}</Text>
      <View>
        {services.map((service, index) => (
          <Controller
            key={service}
            control={control}
            name={`services.${service}.on`}
            render={({ field }) => (
              <View
                ref={choiceRef(field.ref)}
                tabIndex={-1}
                className={`outline-none ${index > 0 ? 'border-mist border-t' : ''}`}
              >
                <View className="min-h-14 flex-row items-center justify-between gap-3">
                  <Text className="flex-1 font-semibold text-ink">{t(`sitter.${service}`)}</Text>
                  <Switch
                    label={t(`sitter.${service}`)}
                    value={field.value}
                    onChange={(on) => {
                      field.onChange(on);
                      // One is enough, and the price of one that is off no longer matters.
                      clearErrors(on ? 'services.boarding.on' : `services.${service}.price`);
                    }}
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
      {error ? (
        <Text accessibilityRole="alert" className="text-danger text-sm">
          {t(`errors.${error}`)}
        </Text>
      ) : null}
    </View>
  );
}
