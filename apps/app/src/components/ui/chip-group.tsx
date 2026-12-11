import { type Control, Controller, type FieldPath, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../motion';
import { Text } from './text';

type Props<T extends FieldValues> = {
  // The third type is what validation turns the values into, which a field does not care about.
  control: Control<T, unknown, FieldValues>;
  name: FieldPath<T>;
  label: string;
  options: readonly { value: string; label: string; name?: string }[];
};

/** Several choices out of a few, all in sight. `name` is what a screen reader says. */
export function ChipGroup<T extends FieldValues>({ control, name, label, options }: Props<T>) {
  const { t } = useTranslation();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const chosen = field.value as string[];
        return (
          <View className="gap-2">
            <Text variant="label">{label}</Text>
            <View className="flex-row flex-wrap gap-2">
              {options.map((option) => {
                const on = chosen.includes(option.value);
                return (
                  <PressableScale
                    key={option.value}
                    accessibilityRole="checkbox"
                    accessibilityLabel={option.name ?? option.label}
                    accessibilityState={{ checked: on }}
                    aria-checked={on}
                    onPress={() =>
                      field.onChange(
                        on
                          ? chosen.filter((one) => one !== option.value)
                          : [...chosen, option.value],
                      )
                    }
                    className={`min-h-11 min-w-11 items-center justify-center rounded-full border px-4 ${
                      on ? 'border-forest bg-forest' : 'border-line bg-surface'
                    }`}
                  >
                    <Text className={`font-semibold ${on ? 'text-surface' : 'text-ink'}`}>
                      {option.label}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
            {fieldState.error ? (
              <Text accessibilityRole="alert" className="text-sm text-danger">
                {t(`errors.${fieldState.error.message}`)}
              </Text>
            ) : null}
          </View>
        );
      }}
    />
  );
}
