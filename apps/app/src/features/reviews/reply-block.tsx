import { View } from 'react-native';

import { Text } from '../../components/ui/text';

export const reviewMonth = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });

/** The reviewed person's public answer, shown nested under the review (spec 016). */
export function ReplyBlock({
  label,
  reply,
}: {
  label: string;
  reply: { body: string; writtenAt: string };
}) {
  return (
    <View className="mt-2 gap-1 rounded-control bg-mist p-3">
      <Text variant="label">{label}</Text>
      <Text className="text-ink">{reply.body}</Text>
      <Text className="text-sm">{reviewMonth.format(new Date(reply.writtenAt))}</Text>
    </View>
  );
}
