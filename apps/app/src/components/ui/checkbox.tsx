import Check from 'lucide-react-native/icons/check';
import { type Control, Controller, type FieldPath, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useThemeColor } from '../../hooks/use-theme-color';
import { SpaceKey } from './space-key';
import { Text } from './text';

type Props<T extends FieldValues> = {
  // The third type is what validation turns the values into, which a field does not care about.
  control: Control<T, unknown, FieldValues>;
  name: FieldPath<T>;
  label: string;
};

export function Checkbox<T extends FieldValues>({ control, name, label }: Props<T>) {
  const { t } = useTranslation();
  const surface = useThemeColor('surface');

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <View>
          <SpaceKey onSpace={() => field.onChange(!field.value)}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={label}
              accessibilityState={{ checked: Boolean(field.value) }}
              aria-checked={Boolean(field.value)}
              onPress={() => field.onChange(!field.value)}
              className="min-h-12 flex-row items-center gap-3"
            >
              <View
                className={`h-6 w-6 items-center justify-center rounded-md border-2 border-forest ${
                  field.value ? 'bg-forest' : 'bg-surface'
                }`}
              >
                {field.value ? <Check size={16} color={surface} /> : null}
              </View>
              <Text className="flex-1">{label}</Text>
            </Pressable>
          </SpaceKey>
          {fieldState.error ? (
            <Text accessibilityRole="alert" className="text-sm text-danger">
              {t(`errors.${fieldState.error.message}`)}
            </Text>
          ) : null}
        </View>
      )}
    />
  );
}
