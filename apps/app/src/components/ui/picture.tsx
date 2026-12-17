import { Image } from 'react-native';

import type { PictureProps } from './picture.types';

/** A picture that fills its box, cropped. */
export function Picture({ uri, label, onError }: PictureProps) {
  return (
    <Image
      source={{ uri }}
      className="h-full w-full"
      resizeMode="cover"
      onError={onError}
      {...(label ? { accessibilityLabel: label } : { 'aria-hidden': true })}
    />
  );
}
