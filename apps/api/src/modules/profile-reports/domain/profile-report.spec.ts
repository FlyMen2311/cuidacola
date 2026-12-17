import { describe, expect, it } from 'vitest';
import { MIN_REASON } from '../../reports/domain/text-report.js';
import {
  hiddenParts,
  isForAnother,
  measuresInForce,
  type ProfileOutcome,
  type ProfileState,
  type ProfileVerdict,
  profileDecisionProblem,
  profileOptions,
  profileReportProblem,
} from './profile-report.js';

describe('profileReportProblem', () => {
  const visitor = { name: 'Eva', email: 'eva@example.com' };

  it('lets anyone who sees the profile report it, but not the sitter', () => {
    expect(profileReportProblem('sitter', visitor, 'offensive', null)).toBeNull();
    expect(profileReportProblem('sitter', { userId: 'reader' }, 'impersonation', null)).toBeNull();
    expect(profileReportProblem('sitter', { userId: 'sitter' }, 'offensive', null)).toBe(
      'OWN_PROFILE',
    );
  });

  it.each(['false_claims', 'other'] as const)('asks what is wrong when it is %s', (reason) => {
    expect(profileReportProblem('sitter', visitor, reason, null)).toBe('DETAILS_REQUIRED');
    expect(profileReportProblem('sitter', visitor, reason, '  ')).toBe('DETAILS_REQUIRED');
    expect(profileReportProblem('sitter', visitor, reason, 'No es veterinaria')).toBeNull();
  });
});

describe('hiddenParts', () => {
  const now = { name: 'Vera', description: 'Cuido perros. Escríbeme al 600 000 000' };
  const none = { name: null, description: null };

  it('is hidden while what was hidden is still there', () => {
    expect(hiddenParts(none, now)).toEqual([]);
    expect(hiddenParts({ ...none, description: now.description }, now)).toEqual(['description']);
    expect(hiddenParts(now, now)).toEqual(['name', 'description']);
  });

  it('shows it again once corrected, each part on its own', () => {
    expect(hiddenParts({ ...none, description: 'Escríbeme al 600 000 000' }, now)).toEqual([]);
    expect(hiddenParts({ name: 'Timador', description: now.description }, now)).toEqual([
      'description',
    ]);
  });

  it('does not take spaces or capitals for a correction', () => {
    const same = { name: ' VERA ', description: 'cuido  perros.\nescríbeme al 600000000' };
    expect(hiddenParts(now, same)).toEqual(['name', 'description']);
  });
});

describe('profileDecisionProblem', () => {
  const reported: ProfileState = {
    hasPhoto: true,
    gallery: ['one', 'two'],
    galleryBanned: false,
    hidden: [],
    photoBanned: false,
    suspended: false,
    measuresBy: [],
    openReports: 1,
  };
  const admin = { id: 'admin', involved: false };
  const verdict = (outcomes: ProfileOutcome[], more: Partial<ProfileVerdict> = {}) => ({
    outcomes,
    hide: outcomes.includes('hidden') ? (['description'] as const) : [],
    photos: outcomes.includes('gallery_removed') ? ['one'] : [],
    reason: 'x'.repeat(MIN_REASON),
    ...more,
  });
  const problem = (
    state: Partial<ProfileState>,
    outcomes: ProfileOutcome[],
    more: Partial<ProfileVerdict> = {},
    who = admin,
  ) => profileDecisionProblem({ ...reported, ...state }, who, verdict(outcomes, more));

  it.each([['kept'], ['photo_removed'], ['gallery_removed'], ['hidden'], ['suspended']] as const)(
    'answers the reports with %s',
    (outcome) => expect(problem({}, [outcome])).toBeNull(),
  );

  it('removes the photo and hides the profile at once, and mixes nothing else', () => {
    expect(problem({}, ['photo_removed', 'hidden'])).toBeNull();
    expect(problem({}, [])).toBe('BAD_COMBINATION');
    expect(problem({}, ['kept', 'hidden'])).toBe('BAD_COMBINATION');
    expect(problem({}, ['suspended', 'photo_removed'])).toBe('BAD_COMBINATION');
    expect(problem({}, ['hidden', 'hidden'])).toBe('BAD_COMBINATION');
  });

  it('removes photos of the gallery, also with the other two', () => {
    expect(problem({}, ['gallery_removed', 'hidden'])).toBeNull();
    expect(problem({}, ['photo_removed', 'gallery_removed'])).toBeNull();
    expect(problem({}, ['photo_removed', 'gallery_removed', 'hidden'])).toBeNull();
    expect(problem({}, ['gallery_removed', 'suspended'])).toBe('BAD_COMBINATION');
    expect(problem({}, ['gallery_removed', 'gallery_removed', 'hidden'])).toBe('BAD_COMBINATION');
  });

  it('says which photos of the gallery go, and only those that are there', () => {
    expect(problem({}, ['gallery_removed'], { photos: ['one', 'two'] })).toBeNull();
    expect(problem({}, ['gallery_removed'], { photos: [] })).toBe('PHOTOS_REQUIRED');
    expect(problem({}, ['gallery_removed'], { photos: ['one', 'gone'] })).toBe('NO_PHOTO');
    expect(problem({}, ['hidden'], { photos: ['one'] })).toBe('BAD_COMBINATION');
  });

  it('says what has to be corrected to hide it, and only then', () => {
    expect(problem({}, ['hidden'], { hide: [] })).toBe('HIDE_REQUIRED');
    expect(problem({}, ['hidden'], { hide: ['name', 'description'] })).toBeNull();
    expect(problem({}, ['photo_removed'], { hide: ['name'] })).toBe('BAD_COMBINATION');
  });

  it('asks for a reason', () => {
    expect(problem({}, ['kept'], { reason: ` ${'x'.repeat(MIN_REASON - 1)} ` })).toBe(
      'REASON_TOO_SHORT',
    );
  });

  it('leaves it to another when they reported it or had a booking with the sitter', () => {
    const involved = { ...admin, involved: true };
    expect(problem({}, ['kept'], {}, involved)).toBe('CONFLICT_OF_INTEREST');
    expect(problem({ photoBanned: true }, ['restored'], {}, involved)).toBe('CONFLICT_OF_INTEREST');
  });

  it('decides nothing without open reports, nor twice the same', () => {
    expect(problem({ openReports: 0 }, ['kept'])).toBe('ALREADY_DECIDED');
    expect(problem({ suspended: true }, ['suspended'])).toBe('ALREADY_DECIDED');
    expect(problem({ suspended: true }, ['kept'])).toBeNull();
    expect(problem({ hidden: ['description'] }, ['hidden'])).toBe('ALREADY_DECIDED');
    // The other part is still to be hidden.
    expect(
      problem({ hidden: ['description'] }, ['hidden'], { hide: ['name', 'description'] }),
    ).toBeNull();
  });

  it('cannot remove a photo that is no longer there', () => {
    expect(problem({ hasPhoto: false }, ['photo_removed'])).toBe('NO_PHOTO');
    expect(problem({ hasPhoto: false }, ['photo_removed', 'hidden'])).toBe('NO_PHOTO');
  });

  it('is undone by someone who did not take the measures, without open reports', () => {
    const measured = { openReports: 0, hidden: ['name' as const], measuresBy: ['first'] };
    expect(problem(measured, ['restored'])).toBeNull();
    expect(problem({ ...measured, hidden: [], photoBanned: true }, ['restored'])).toBeNull();
    expect(problem(measured, ['restored'], {}, { ...admin, id: 'first' })).toBe(
      'CONFLICT_OF_INTEREST',
    );
    expect(problem({ ...measured, hidden: [], galleryBanned: true }, ['restored'])).toBeNull();
    // Corrected already: there is nothing to undo.
    expect(problem({ ...measured, hidden: [] }, ['restored'])).toBe('ALREADY_DECIDED');
  });
});

describe('what is offered', () => {
  const admin = { id: 'admin', involved: false };
  const state: ProfileState = {
    hasPhoto: false,
    gallery: [],
    galleryBanned: false,
    hidden: [],
    photoBanned: false,
    suspended: false,
    measuresBy: [],
    openReports: 2,
  };

  it('offers only what would be accepted', () => {
    expect(profileOptions(state, admin)).toEqual(['kept', 'hidden', 'suspended']);
    expect(profileOptions({ ...state, hasPhoto: true }, admin)).toContain('photo_removed');
    expect(profileOptions({ ...state, gallery: ['one'] }, admin)).toContain('gallery_removed');
    // With the presentation hidden, the name can still be.
    expect(profileOptions({ ...state, hidden: ['description'] }, admin)).toContain('hidden');
    expect(profileOptions({ ...state, hidden: ['name', 'description'] }, admin)).not.toContain(
      'hidden',
    );
    expect(profileOptions({ ...state, openReports: 0 }, admin)).toEqual([]);
  });

  it('tells apart what is for another from what is finished', () => {
    const involved = { ...admin, involved: true };
    expect(isForAnother(state, involved)).toBe(true);
    expect(isForAnother(state, admin)).toBe(false);
    expect(isForAnother({ ...state, openReports: 0 }, involved)).toBe(false);
    const mine = { ...state, openReports: 0, photoBanned: true, measuresBy: ['admin'] };
    expect(isForAnother(mine, admin)).toBe(true);
  });
});

describe('measuresInForce', () => {
  const by = (decidedBy: string, outcome: ProfileOutcome) => ({ decidedBy, outcome });
  it('tells who took what is still there', () => {
    const decisions = [by('a', 'hidden'), by('b', 'kept'), by('c', 'photo_removed')];
    expect(
      measuresInForce(decisions, { hidden: ['name'], photoBanned: true, galleryBanned: false }),
    ).toEqual(['a', 'c']);
    expect(
      measuresInForce(decisions, { hidden: [], photoBanned: true, galleryBanned: false }),
    ).toEqual(['c']);
    expect(
      measuresInForce(decisions, { hidden: ['name'], photoBanned: false, galleryBanned: false }),
    ).toEqual(['a']);
  });

  it('counts the photos of the gallery that cannot come back', () => {
    const decisions = [by('a', 'gallery_removed'), by('b', 'kept')];
    const now = { hidden: [], photoBanned: false };
    expect(measuresInForce(decisions, { ...now, galleryBanned: true })).toEqual(['a']);
    expect(measuresInForce(decisions, { ...now, galleryBanned: false })).toEqual([]);
  });

  it('forgets what was undone', () => {
    const decisions = [by('a', 'hidden'), by('b', 'restored'), by('c', 'hidden')];
    expect(
      measuresInForce(decisions, { hidden: ['name'], photoBanned: false, galleryBanned: false }),
    ).toEqual(['c']);
  });
});
