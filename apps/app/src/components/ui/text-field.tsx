import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import { useState } from 'react';
import { type Control, Controller, type FieldPath, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, type TextInputProps, View } from 'react-native';

import { useThemeColor } from '../../hooks/use-theme-color';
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
  const muted = useThemeColor('muted');
  const secret = Boolean(input.secureTextEntry);
  // A password can be looked at before sending: on a phone, a typo is the main reason to fail.
  const [shown, setShown] = useState(false);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <View className="gap-1">
          <Text variant="label">{label}</Text>
          <View className="justify-center">
            <TextInput
              {...input}
              secureTextEntry={secret && !shown}
              accessibilityLabel={label}
              placeholderTextColor={muted}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              textAlignVertical={input.multiline ? 'top' : undefined}
              className={`rounded-field border bg-surface px-4 font-body text-base text-ink ${
                input.multiline ? 'min-h-32 py-3' : 'min-h-13'
              } ${secret ? 'pr-12' : ''} ${
                fieldState.error ? 'border-danger' : 'border-line focus:border-forest'
              }`}
            />
            {secret ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(shown ? 'fields.hidePassword' : 'fields.showPassword')}
                onPress={() => setShown((now) => !now)}
                className="absolute right-0 h-12 w-12 items-center justify-center"
              >
                {shown ? <EyeOff size={20} color={muted} /> : <Eye size={20} color={muted} />}
              </Pressable>
            ) : null}
          </View>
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
