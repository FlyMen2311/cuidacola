import { describe, expect, it, vi } from 'vitest';
import type { ProfileRepository } from './profile-repository.port.js';
import { Profiles } from './profiles.js';

describe('sitter mode (FR-002)', () => {
  const repository = { setSitter: vi.fn(async () => null) } as unknown as ProfileRepository;
  const unverified = { id: 'u1', emailVerified: false };

  it('cannot be turned on without a verified email', async () => {
    const result = await new Profiles(repository).setSitter(unverified, true);
    expect(result).toEqual({ refusal: 'EMAIL_NOT_VERIFIED' });
    expect(repository.setSitter).not.toHaveBeenCalled();
  });

  it('can always be turned off', async () => {
    await new Profiles(repository).setSitter(unverified, false);
    expect(repository.setSitter).toHaveBeenCalledWith('u1', false);
  });
});
