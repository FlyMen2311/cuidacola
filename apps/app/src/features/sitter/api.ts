import {
  type MyOfferResponse,
  myOffer,
  type SaveOfferData,
  saveOffer,
} from '@cuidacola/api-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { request } from '../profile/api';

export type Offer = NonNullable<MyOfferResponse['offer']>;

export const storeOffer = (body: SaveOfferData['body']) => request(() => saveOffer({ body }));

/** My offer, read again every time the screen comes back into view. */
export function useMyOffer() {
  const [state, setState] = useState<Awaited<ReturnType<typeof read>> | null>(null);
  const reload = useCallback(async () => {
    const next = await read();
    // A reload that fails keeps what was on screen, and whatever is being typed into it.
    setState((shown) => ('failure' in next && shown && 'data' in shown ? shown : next));
  }, []);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  return { state, reload };
}

const read = () => request(() => myOffer());
