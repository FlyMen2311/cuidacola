import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { request } from '../features/profile/api';
import { useLatest } from './use-latest';

type Call<T> = () => Promise<{ data?: T; response?: Response }>;

/**
 * One part of a screen, read again each time the screen comes into view. A reading that fails keeps what is
 * shown; with nothing to show it leaves its `failure`, so that the part can say so (spec 033). Something that
 * is not there for whoever asks is no failure: `answered` says that it was asked, whatever came of it.
 * `call` has to be stable; without it nothing is read.
 */
export function useRead<T>(call: Call<T> | null) {
  const [state, setState] = useState<T | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const begin = useLatest();
  const reload = useCallback(async () => {
    if (!call) return;
    const latest = begin();
    const result = await request(call);
    if (!latest()) return;
    setAnswered(true);
    if ('data' in result) setState(result.data);
    const missing = 'status' in result && (result.status === 403 || result.status === 404);
    setFailure('failure' in result && !missing ? result.failure : null);
  }, [call, begin]);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  return { state, failure: state ? null : failure, answered, reload };
}
