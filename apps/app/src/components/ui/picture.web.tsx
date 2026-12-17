import { useEffect, useRef } from 'react';

import type { PictureProps } from './picture.types';

/**
 * In a browser, a real `img`: it is in the page that the server sends, so it is seen before the code of the
 * app arrives. That of React Native is empty until then, which on a phone took five seconds (spec 019).
 */
export function Picture({ uri, label, first = false, onError }: PictureProps) {
  const image = useRef<HTMLImageElement>(null);
  const failed = useRef(onError);
  failed.current = onError;
  // One that failed before the app took over said so when nobody was listening.
  // biome-ignore lint/correctness/useExhaustiveDependencies: asked again for each picture.
  useEffect(() => {
    const { complete, naturalWidth } = image.current ?? {};
    if (complete && naturalWidth === 0) failed.current?.();
  }, [uri]);
  return (
    <img
      ref={image}
      // Before the address: some browsers start to load as soon as they have it.
      loading={first ? 'eager' : 'lazy'}
      src={uri}
      alt={label ?? ''}
      className="block h-full w-full object-cover"
      draggable={false}
      fetchPriority={first ? 'high' : 'auto'}
      onError={onError}
    />
  );
}
