import {
  type PublicSitterResponse,
  publicSitter,
  type SearchSittersData,
  type SearchSittersResponse,
  searchSitters,
} from '@cuidacola/api-client';

// Configures the client before any call goes out.
import '../profile/api';

export type Query = NonNullable<SearchSittersData['query']>;
export type Result = SearchSittersResponse['sitters'][number];
export type PublicSitter = PublicSitterResponse;

type Failure = 'offline' | 'unknown' | 'unknownPostalCode' | 'notFound';

async function read<T>(
  call: () => Promise<{ data?: T; response?: Response }>,
): Promise<{ data: T } | { failure: Failure }> {
  try {
    const { data, response } = await call();
    if (data !== undefined) return { data };
    if (response?.status === 404) return { failure: 'notFound' };
    // The form already checks the rest, so what the server can still refuse is the code.
    if (response?.status === 422) return { failure: 'unknownPostalCode' };
    return { failure: response ? 'unknown' : 'offline' };
  } catch {
    return { failure: 'offline' };
  }
}

export const findSitters = (query: Query) => read(() => searchSitters({ query }));

export const findSitter = (id: string) => read(() => publicSitter({ path: { id } }));
