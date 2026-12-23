import { createContext, useContext } from 'react';

import type { Me } from './api';

/**
 * The signed-in person that `SignedIn` has loaded, for what is drawn around a screen (the account menu of
 * a desktop, spec 023) without asking the API again.
 */
export const MeContext = createContext<{ me: Me; reload: () => void } | null>(null);

export const useSignedInMe = () => useContext(MeContext);
