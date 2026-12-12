import { useState } from 'react';
import { Image, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { entrance } from '../motion';

import { Text } from './text';

const sizes = {
  md: { box: 'h-12 w-12', letter: 'text-lg' },
  lg: { box: 'h-20 w-20', letter: 'text-3xl' },
  xl: { box: 'h-28 w-28', letter: 'text-5xl' },
  fill: { box: 'h-full w-full', letter: 'text-5xl' },
} as const;

// Warm backgrounds that all keep dark text readable, so a person without a picture still has a face.
const tints = ['bg-sun', 'bg-coral-soft', 'bg-forest-soft', 'bg-sun-soft', 'bg-mist'] as const;

/** The same name always gets the same colour. */
function tintFor(name: string) {
  let sum = 0;
  for (const letter of name) sum += letter.charCodeAt(0);
  return tints[sum % tints.length];
}

type Props = { uri: string | null; name: string; size?: keyof typeof sizes; square?: boolean };

/** A person's picture, or their initial until they add one or it fails to load. */
export function Avatar({ uri, name, size = 'lg', square = false }: Props) {
  const [broken, setBroken] = useState(false);
  const shape = sizes[size];
  const shown = uri && !broken;

  return (
    <View
      className={`items-center justify-center overflow-hidden ${square ? 'rounded-card' : 'rounded-full'} ${shown ? 'bg-mist' : tintFor(name)} ${shape.box}`}
    >
      {shown ? (
        // A short fade over the colour behind it. It starts on mounting, not on loading: the server
        // renders this and a load that ends before the page takes over would never be heard.
        <Animated.View
          entering={entrance(FadeIn.duration(260))}
          style={{ width: '100%', height: '100%' }}
        >
          <Image
            source={{ uri }}
            accessibilityLabel={name}
            onError={() => setBroken(true)}
            style={{ width: '100%', height: '100%' }}
          />
        </Animated.View>
      ) : (
        <Text className={`font-heading text-ink ${shape.letter}`}>
          {name.charAt(0).toUpperCase()}
        </Text>
      )}
    </View>
  );
}
