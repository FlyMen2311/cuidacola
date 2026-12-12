import { type Control, Controller, type FieldPath, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { TextInput, type TextInputProps, View } from 'react-native';

import { Text } from './text';

type Props<T extends FieldValues> = TextInputProps & {
  // The third type is what validation turns the values into, which a field does not care about.
  control: Control<T, unknown, FieldValues>;
  name: FieldPath<T>;
  label: string;
  hint?: string;
};

export function TextField<T extends FieldValues>({
  control,
  name,
  label,
  hint,
  ...input
}: Props<T>) {
  const { t } = useTranslation();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <View className="gap-1">
          <Text variant="label">{label}</Text>
          <TextInput
            {...input}
            accessibilityLabel={label}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            textAlignVertical={input.multiline ? 'top' : undefined}
            className={`rounded-2xl border bg-surface px-4 font-body text-base text-ink ${
              input.multiline ? 'min-h-32 py-3' : 'min-h-13'
            } ${fieldState.error ? 'border-danger' : 'border-line focus:border-forest'}`}
          />
          {fieldState.error ? (
            <Text accessibilityRole="alert" className="text-sm text-danger">
              {t(`errors.${fieldState.error.message}`)}
            </Text>
          ) : hint ? (
            <Text className="text-sm">{hint}</Text>
          ) : null}
        </View>
      )}
    />
  );
}
