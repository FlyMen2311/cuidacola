import { PetBadge } from '../../components/illustrations/pet-badge';
import { Avatar } from '../../components/ui/avatar';
import { photoUrl } from '../media/photo';
import type { Pet } from './api';

/** The pet's photo; until there is one, a drawing of its kind. */
export function PetPicture({
  pet,
  size,
}: {
  pet: Pick<Pet, 'name' | 'species' | 'photo'>;
  /** `sm` is the mark at the start of a row (40 px); `md`, a list's (56 px). */
  size?: 'sm' | 'md';
}) {
  if (!pet.photo && pet.species !== 'other')
    return <PetBadge kind={pet.species} size={size === 'sm' ? 40 : size === 'md' ? 56 : 80} />;
  return <Avatar uri={pet.photo && photoUrl(pet.photo)} name={pet.name} size={size} />;
}
