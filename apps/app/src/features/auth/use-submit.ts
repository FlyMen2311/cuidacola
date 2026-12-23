import { useState } from 'react';

import { type AuthFailure, errorKey } from './errors';

export type Result = { error: AuthFailure | null };

/** Runs an auth request and keeps the translated error key of the last failure. */
export function useSubmit() {
  const [error, setError] = useState<string | null>(null);

  async function submit(request: () => Promise<Result>, onSuccess: () => void) {
    setError(null);
    try {
      const result = await request();
      if (result.error) setError(errorKey(result.error));
      else onSuccess();
    } catch {
      setError('offline');
    }
  }

  return { error, submit };
}
