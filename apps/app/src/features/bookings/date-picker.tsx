import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import {
  addMonths,
  canTap,
  longDay,
  monthName,
  type Range,
  type Rules,
  tap,
  weeksOf,
} from './calendar';

const web = Platform.OS === 'web';
const days = ['1', '2', '3', '4', '5', '6', '7'] as const;

type Props = { value: Range; rules: Rules; onChange: (range: Range) => void };

/** One month at a time; the days that cannot be booked are there, but faded. */
export function DatePicker({ value, rules, onChange }: Props) {
  const { t } = useTranslation();
  const ink = useThemeColor('ink');
  const first = rules.today.slice(0, 7);
  const [month, setMonth] = useState(value.from?.slice(0, 7) ?? first);
  const inside = (day: string) =>
    value.from !== null && day >= value.from && day <= (value.to ?? value.from);

  const arrow = (step: -1 | 1, Icon: typeof ChevronLeft) => (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t(step < 0 ? 'bookings.previousMonth' : 'bookings.nextMonth')}
      disabled={step < 0 && month <= first}
      onPress={() => setMonth(addMonths(month, step))}
      className={`h-12 w-12 items-center justify-center ${step < 0 && month <= first ? 'opacity-30' : ''}`}
    >
      <Icon size={22} color={ink} />
    </PressableScale>
  );

  return (
    <View className="gap-1 rounded-card bg-surface p-3 shadow-card">
      <View className="flex-row items-center justify-between">
        {arrow(-1, ChevronLeft)}
        <Text variant="title" className="shrink text-center" aria-live={web ? 'polite' : undefined}>
          {monthName(month)}
        </Text>
        {arrow(1, ChevronRight)}
      </View>
      <View className="flex-row">
        {days.map((day) => (
          <Text key={day} className="flex-1 text-center text-sm">
            {t(`offer.dayShort.${day}`)}
          </Text>
        ))}
      </View>
      {weeksOf(month).map((week) => (
        <View key={week.find(Boolean)} className="flex-row">
          {week.map((day, column) => {
            if (!day) return <View key={days[column]} className="h-12 flex-1" />;
            const open = canTap(day, value, rules);
            const on = inside(day);
            const edge = day === value.from || day === value.to;
            return (
              // The pressable shrinks on touch inside a view of its own: the column is out here.
              <View key={days[column]} className="flex-1">
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={longDay(day)}
                  accessibilityState={{ selected: on, disabled: !open }}
                  // The web does not read that state: there, a chosen day is a pressed button.
                  {...(web && { 'aria-pressed': on })}
                  disabled={!open}
                  onPress={() => onChange(tap(day, value, rules))}
                  className={`h-12 items-center justify-center rounded-full ${
                    edge ? 'bg-forest' : on ? 'bg-sun' : ''
                  }`}
                >
                  <Text
                    className={`${edge ? 'font-semibold text-surface' : 'text-ink'} ${open || on ? '' : 'opacity-40'}`}
                  >
                    {String(Number(day.slice(8)))}
                  </Text>
                </PressableScale>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}
