import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';

const DURATIONS = [
  { key: 'days7', days: 7 },
  { key: 'days30', days: 30 },
  { key: 'days90', days: 90 },
  { key: 'open', days: null },
] as const;

export type Duration = (typeof DURATIONS)[number];
export const MONTH: Duration = DURATIONS[1];

/** When a suspension made now ends. Null until someone lifts it. */
export const untilOf = ({ days }: Duration) =>
  days ? new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString() : null;

/** For how long someone is suspended (spec 011). */
export function DurationPicker({
  value,
  onChange,
}: {
  value: Duration;
  onChange: (duration: Duration) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <Text variant="label">{t('admin.reports.duration')}</Text>
      <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
        {DURATIONS.map((one) => (
          <PressableScale
            key={one.key}
            accessibilityRole="radio"
            accessibilityState={{ checked: one.key === value.key }}
            aria-checked={one.key === value.key}
            onPress={() => onChange(one)}
            className={`min-h-10 justify-center rounded-full border px-4 ${
              one.key === value.key ? 'border-forest bg-forest' : 'border-line bg-surface'
            }`}
          >
            <Text className={one.key === value.key ? 'text-surface' : 'text-ink'}>
              {t(`admin.reports.${one.key}`)}
            </Text>
          </PressableScale>
        ))}
      </View>
    </>
  );
}
