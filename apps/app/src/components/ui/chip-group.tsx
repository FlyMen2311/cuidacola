import { type ReactNode, useRef } from 'react';
import { type Control, Controller, type FieldPath, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useEarlyPresses } from '../../hooks/early-presses';
import { Bounce, PressableScale } from '../motion';
import { useChoiceRef } from '../scroll-to';
import { Text } from './text';

type Props<T extends FieldValues> = {
  // The third type is what validation turns the values into, which a field does not care about.
  control: Control<T, unknown, FieldValues>;
  name: FieldPath<T>;
  label: string;
  /** `picture` goes before the label, a 40 px round photo: a pet is chosen by its face. */
  options: readonly { value: string; label: string; name?: string; picture?: ReactNode }[];
  /** One answer only: the value is a string instead of a list. */
  single?: boolean;
  /** All on one line, sharing its width: for many short ones, like the days. Narrower than tall, so
   * they are rounded squares: a full circle would come out as an oval. */
  oneLine?: boolean;
};

/** A few choices, all in sight. `name` is what a screen reader says. */
export function ChipGroup<T extends FieldValues>({
  control,
  name,
  label,
  options,
  single = false,
  oneLine = false,
}: Props<T>) {
  const { t } = useTranslation();
  const choiceRef = useChoiceRef();
  const choose = useRef((_value: string) => {});
  // Only of one answer: the last one pressed. The pages the server sends have no other groups.
  const box = useEarlyPresses((pressed, group) => {
    const last = [...group.querySelectorAll('[role=radio]')].indexOf(pressed.at(-1) as Element);
    const option = options[last];
    if (single && option) choose.current(option.value);
  });

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const chosen = single ? [field.value as string] : (field.value as string[]);
        const toggle = (value: string) => {
          if (single) return field.onChange(value);
          field.onChange(
            chosen.includes(value) ? chosen.filter((one) => one !== value) : [...chosen, value],
          );
        };
        choose.current = toggle;
        return (
          <View ref={box} className="gap-2">
            <Text variant="label">{label}</Text>
            <View
              ref={choiceRef(field.ref)}
              tabIndex={-1}
              accessibilityRole={single ? 'radiogroup' : 'group'}
              accessibilityLabel={label}
              className={`flex-row outline-none ${oneLine ? 'gap-1 sm:gap-2' : 'flex-wrap gap-2'}`}
            >
              {options.map((option) => {
                const on = chosen.includes(option.value);
                return (
                  <View key={option.value} className={oneLine ? 'flex-1' : ''}>
                    <PressableScale
                      accessibilityRole={single ? 'radio' : 'checkbox'}
                      accessibilityLabel={option.name ?? option.label}
                      accessibilityState={{ checked: on }}
                      aria-checked={on}
                      onPress={() => toggle(option.value)}
                      className={`min-h-12 items-center justify-center border ${oneLine ? 'rounded-field' : 'rounded-full'} ${oneLine ? '' : option.picture ? 'flex-row gap-2.5 py-1 pr-4 pl-1' : 'min-w-12 px-4'} ${
                        on
                          ? 'border-forest bg-forest'
                          : 'border-line bg-surface hover:bg-forest-soft'
                      }`}
                    >
                      {option.picture ? <Bounce value={on}>{option.picture}</Bounce> : null}
                      <Text className={`font-semibold ${on ? 'text-surface' : 'text-ink'}`}>
                        {option.label}
                      </Text>
                    </PressableScale>
                  </View>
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
