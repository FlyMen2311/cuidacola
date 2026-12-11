import { PetBadge } from '../../components/illustrations/pet-badge';
import { Avatar } from '../../components/ui/avatar';
import { photoUrl } from '../media/photo';
import type { Pet } from './api';

/** The pet's photo; until there is one, a drawing of its kind. */
export function PetPicture({ pet }: { pet: Pick<Pet, 'name' | 'species' | 'photo'> }) {
  if (!pet.photo && pet.species !== 'other') return <PetBadge kind={pet.species} size={80} />;
  return <Avatar uri={pet.photo && photoUrl(pet.photo)} name={pet.name} />;
}
