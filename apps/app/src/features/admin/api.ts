import { adminSession } from '@cuidacola/api-client';
import { useCallback, useEffect, useState } from 'react';

// Configures the client before any call goes out.
import '../profile/api';

/**
 * Where the person stands with the panel. A 404 is "not an administrator" (the server does not say
 * more), and a 403 is "sign in again": the panel needs a session of the last few minutes.
 */
export type Access = 'loading' | 'allowed' | 'notAdmin' | 'signInAgain' | 'offline';

export function useAdminAccess() {
  const [access, setAccess] = useState<Access>('loading');
  const reload = useCallback(async () => {
    try {
      const { response } = await adminSession();
      if (!response) return setAccess('offline');
      if (response.ok) return setAccess('allowed');
      setAccess(
        response.status === 403 ? 'signInAgain' : response.status >= 500 ? 'offline' : 'notAdmin',
      );
    } catch {
      setAccess('offline');
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { access, reload };
}
