import { useEffect, useRef, useState } from 'react';
import { Image, useWindowDimensions, View, type ViewInstance } from 'react-native';

import type { PictureProps } from './picture.types';

/** How often one that waits looks whether it is near yet. */
const LOOK_EVERY = 300;

/**
 * A picture that fills its box, cropped. Like a browser does with `loading="lazy"`, one that is not
 * `first` waits until it is less than a screen and a half away: a list of twenty does not ask for
 * twenty photos at once over a phone's connection (spec 020, D2).
 */
export function Picture({ uri, label, first = false, onError }: PictureProps) {
  const box = useRef<ViewInstance>(null);
  const { height } = useWindowDimensions();
  const [near, setNear] = useState(first);

  // Looking now and then works inside any list, whichever scrolls it.
  useEffect(() => {
    if (near) return;
    const look = () =>
      box.current?.measureInWindow((_x, y, _width, tall) => {
        if (tall > 0 && y < height * 1.5 && y + tall > -height / 2) setNear(true);
      });
    look();
    const timer = setInterval(look, LOOK_EVERY);
    return () => clearInterval(timer);
  }, [near, height]);

  return (
    <View ref={box} collapsable={false} className="h-full w-full">
      {near ? (
        <Image
          source={{ uri }}
          className="h-full w-full"
          resizeMode="cover"
          onError={onError}
          {...(label ? { accessibilityLabel: label } : { 'aria-hidden': true })}
        />
      ) : null}
    </View>
  );
}
