import { describe, expect, it } from 'vitest';
import { prefillFrom, replacementLink } from './prefill';

describe('replacementLink', () => {
  it('carries the stay of the cancelled booking to the form of another sitter', () => {
    expect(
      replacementLink(
        {
          service: 'boarding',
          from: '2027-03-01',
          to: '2027-03-04',
          petIds: ['a', 'b'],
        },
        'sitter-2',
      ),
    ).toEqual({
      pathname: '/book',
      params: {
        sitter: 'sitter-2',
        service: 'boarding',
        from: '2027-03-01',
        to: '2027-03-04',
        pets: 'a,b',
      },
    });
  });
});

describe('prefillFrom', () => {
  it('reads what the link carried', () => {
    expect(
      prefillFrom({ service: 'walks', from: '2027-03-01', to: '2027-03-01', pets: 'a,b' }),
    ).toEqual({
      service: 'walks',
      range: { from: '2027-03-01', to: '2027-03-01' },
      petIds: ['a', 'b'],
    });
  });
  it('ignores what is missing or makes no sense, so a hand-made link never breaks the form', () => {
    expect(prefillFrom({})).toEqual({ service: undefined, range: undefined, petIds: [] });
    expect(
      prefillFrom({ service: 'grooming', from: 'mañana', to: '2027-03-01', pets: ',,' }),
    ).toEqual({
      service: undefined,
      range: undefined,
      petIds: [],
    });
  });
  it('needs both ends of the stay, in order', () => {
    expect(prefillFrom({ from: '2027-03-04', to: '2027-03-01' }).range).toBeUndefined();
    expect(prefillFrom({ from: '2027-03-01' }).range).toBeUndefined();
  });
});
