import { View } from 'react-native';

import { Text } from '../../components/ui/text';
import { useReport } from '../reports/text-report-form';

export const reviewMonth = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });

/** The reviewed person's public answer, shown nested under the review (spec 016). */
export function ReplyBlock({
  label,
  reply,
  own = false,
}: {
  label: string;
  reply: { id: string; body: string; writtenAt: string };
  /** Written by who is looking: nobody reports their own answer. */
  own?: boolean;
}) {
  const report = useReport('reply', reply.id, label);
  return (
    <View className="mt-2 gap-1 rounded-control bg-mist p-3">
      <View className="flex-row items-center justify-between">
        <Text variant="label" className="flex-1">
          {label}
        </Text>
        {own ? null : report.menu}
      </View>
      <Text className="text-ink">{reply.body}</Text>
      <Text className="text-sm">{reviewMonth.format(new Date(reply.writtenAt))}</Text>
      {own ? null : report.form}
    </View>
  );
}
