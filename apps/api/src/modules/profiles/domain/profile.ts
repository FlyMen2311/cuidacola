export interface ProfileData {
  firstName: string;
  lastName: string;
  postalCode: string;
  city: string;
  phone: string | null;
}

export interface Profile extends ProfileData {
  userId: string;
  sitterEnabled: boolean;
  photoKey: string | null;
}

export interface PublicProfile {
  id: string;
  firstName: string;
  lastInitial: string;
  city: string;
  photoKey: string | null;
}

/** All that others see of a last name. */
export const initial = (lastName: string) => ([...lastName][0] ?? '').toLocaleUpperCase('es');

/** The name as everyone sees it. */
export const publicName = (firstName: string, lastName: string) =>
  `${firstName} ${initial(lastName)}`;

/** What other people see of someone. Built field by field, so a new private field cannot slip through. */
export function publicView(profile: Profile): PublicProfile {
  return {
    id: profile.userId,
    firstName: profile.firstName,
    lastInitial: initial(profile.lastName),
    city: profile.city,
    photoKey: profile.photoKey,
  };
}

const SPANISH = /^[6-9]\d{8}$/;
const INTERNATIONAL = /^\+[1-9]\d{7,14}$/;

/** E.164, assuming Spain when no country prefix is typed. Null when it is not a phone number. */
export function normalizePhone(typed: string): string | null {
  const compact = typed.replace(/[\s().-]/g, '');
  const full = SPANISH.test(compact) ? `+34${compact}` : compact;
  return INTERNATIONAL.test(full) ? full : null;
}
