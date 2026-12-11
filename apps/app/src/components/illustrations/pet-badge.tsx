import { View } from 'react-native';

import { Pet } from './pet';

const backgrounds = { sun: 'bg-sun', coral: 'bg-coral-soft', soft: 'bg-sun-soft' };

type Props = { kind: 'dog' | 'cat'; size: number; tone?: keyof typeof backgrounds };

/** A pet peeking out of a round badge. */
export function PetBadge({ kind, size, tone = 'sun' }: Props) {
  return (
    <View
      className={`items-center justify-end overflow-hidden rounded-full ${backgrounds[tone]}`}
      style={{ width: size, height: size }}
    >
      <Pet kind={kind} size={size} />
    </View>
  );
}
