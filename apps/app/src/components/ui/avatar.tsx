import { Image, View } from 'react-native';

import { Text } from './text';

const sizes = { md: 'h-12 w-12', lg: 'h-20 w-20' };

type Props = { uri: string | null; name: string; size?: keyof typeof sizes };

/** A person's picture, or their initial until they add one. */
export function Avatar({ uri, name, size = 'lg' }: Props) {
  return (
    <View
      className={`items-center justify-center overflow-hidden rounded-full bg-sun ${sizes[size]}`}
    >
      {uri ? (
        <Image
          source={{ uri }}
          accessibilityLabel={name}
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <Text variant="title">{name.charAt(0).toUpperCase()}</Text>
      )}
    </View>
  );
}
