import {
  type AddPetData,
  addPet,
  type ListPetsResponse,
  listPets,
  removePet,
  updatePet,
} from '@cuidacola/api-client';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { request } from '../profile/api';

export type Pet = ListPetsResponse['pets'][number];

export const storePet = (id: string | undefined, body: AddPetData['body']) =>
  request(() => (id ? updatePet({ path: { id }, body }) : addPet({ body })));

export async function erasePet(id: string): Promise<'done' | 'offline' | 'unknown'> {
  try {
    const { response } = await removePet({ path: { id } });
    if (!response) return 'offline';
    return response.ok ? 'done' : 'unknown';
  } catch {
    return 'offline';
  }
}

const read = () => request(() => listPets());

/** My pets, read again every time the screen comes back into view. */
export function usePets() {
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
