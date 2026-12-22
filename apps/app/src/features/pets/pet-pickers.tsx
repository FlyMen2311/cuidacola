import Plus from 'lucide-react-native/icons/plus';
import { type Control, Controller, type FieldPath, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PetBadge } from '../../components/illustrations/pet-badge';
import { Bounce, PressableScale } from '../../components/motion';
import { useChoiceRef } from '../../components/scroll-to';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';

type Props<T extends FieldValues> = {
  control: Control<T, unknown, FieldValues>;
  name: FieldPath<T>;
  label: string;
};

/** One choice among a few, as radios: what both pickers share. */
function Radios<T extends FieldValues>({
  control,
  name,
  label,
  className,
  children,
}: Props<T> & {
  className: string;
  children: (choose: (value: string) => void, chosen: string) => React.ReactNode;
}) {
  const { t } = useTranslation();
  const choiceRef = useChoiceRef();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <View className="gap-2">
          <Text variant="label">{label}</Text>
          <View
            ref={choiceRef(field.ref)}
            tabIndex={-1}
            accessibilityRole="radiogroup"
            accessibilityLabel={label}
            className={`outline-none ${className}`}
          >
            {children(field.onChange, field.value as string)}
          </View>
          {fieldState.error ? (
            <Text accessibilityRole="alert" className="text-danger text-sm">
              {t(`errors.${fieldState.error.message}`)}
            </Text>
          ) : null}
        </View>
      )}
    />
  );
}

const species = ['dog', 'cat', 'other'] as const;

/** What the pet is, chosen by its drawing (spec 024, D5): a tile each, «Otro» with a «+». */
export function SpeciesPicker<T extends FieldValues>(props: Props<T>) {
  const { t } = useTranslation();
  const forest = useThemeColor('forest');
  return (
    <Radios {...props} className="flex-row gap-3">
      {(choose, chosen) =>
        species.map((value) => {
          const on = chosen === value;
          return (
            <PressableScale
              key={value}
              accessibilityRole="radio"
              accessibilityLabel={t(`pets.species.${value}`)}
              accessibilityState={{ checked: on }}
              aria-checked={on}
              onPress={() => choose(value)}
              wrapperClassName="flex-1"
              className={`items-center gap-2 rounded-card border-2 px-3 py-4 ${
                on ? 'border-forest bg-forest-soft' : 'border-line/40 bg-surface hover:bg-cream'
              }`}
            >
              <Bounce value={on}>
                {value === 'other' ? (
                  <View className="h-14 w-14 items-center justify-center rounded-full bg-mist">
                    <Plus size={24} color={forest} />
                  </View>
                ) : (
                  <PetBadge kind={value} size={56} tone={on ? 'sun' : 'soft'} />
                )}
              </Bounce>
              <Text className={`font-semibold ${on ? 'text-forest-deep' : 'text-ink'}`}>
                {t(`pets.species.${value}`)}
              </Text>
            </PressableScale>
          );
        })
      }
    </Radios>
  );
}

const sizes = ['small', 'medium', 'large'] as const;

/** The size of a dog, as one control in three parts with the chosen one in white (spec 024, D5). */
export function SizePicker<T extends FieldValues>(props: Props<T>) {
  const { t } = useTranslation();
  return (
    <Radios {...props} className="flex-row rounded-full bg-mist p-1">
      {(choose, chosen) =>
        sizes.map((value) => {
          const on = chosen === value;
          return (
            <PressableScale
              key={value}
              accessibilityRole="radio"
              accessibilityLabel={t(`pets.size.${value}`)}
              accessibilityState={{ checked: on }}
              aria-checked={on}
              onPress={() => choose(value)}
              wrapperClassName="flex-1"
              className={`min-h-11 items-center justify-center rounded-full ${on ? 'bg-surface shadow-card' : ''}`}
            >
              <Text className={`font-semibold ${on ? 'text-forest-deep' : 'text-ink'}`}>
                {t(`pets.size.${value}`)}
              </Text>
            </PressableScale>
          );
        })
      }
    </Radios>
  );
}
