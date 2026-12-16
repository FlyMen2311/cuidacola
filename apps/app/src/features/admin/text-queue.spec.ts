import { describe, expect, it } from 'vitest';

import { mergeQueues } from './text-queue';

const reply = { id: 'a', body: 'Hubo un atasco', authorName: 'Vera' };
const review = {
  id: 'r',
  rating: 2,
  comment: 'Llegó tarde',
  commentHidden: false,
  withdrawn: false,
  authorName: 'Ana',
  subjectName: 'Vera',
};
const open = { reports: 1, overdue: false };

describe('mergeQueues', () => {
  it('puts first what has waited longest, whether it is an answer or a review', () => {
    const { open: queue } = mergeQueues(
      {
        open: [
          { ...reply, ...open, since: '2026-12-10T10:00:00.000Z' },
          { ...reply, ...open, id: 'b', since: '2026-12-12T10:00:00.000Z' },
        ],
        hidden: [],
      },
      { open: [{ ...review, ...open, since: '2026-12-11T10:00:00.000Z' }], measured: [] },
    );
    expect(queue.map((one) => [one.kind, one.id])).toEqual([
      ['reply', 'a'],
      ['review', 'r'],
      ['reply', 'b'],
    ]);
  });

  it('lists what is hidden or withdrawn now, the latest first', () => {
    const { measured } = mergeQueues(
      { open: [], hidden: [{ ...reply, hiddenAt: '2026-12-10T10:00:00.000Z' }] },
      {
        open: [],
        measured: [{ ...review, withdrawn: true, measuredAt: '2026-12-11T10:00:00.000Z' }],
      },
    );
    expect(measured.map((one) => [one.kind, one.at])).toEqual([
      ['review', '2026-12-11T10:00:00.000Z'],
      ['reply', '2026-12-10T10:00:00.000Z'],
    ]);
  });
});
