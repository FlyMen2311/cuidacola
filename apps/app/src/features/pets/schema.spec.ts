import { describe, expect, it } from 'vitest';
import { petSchema } from './schema';

const typed = { name: 'Toby', species: 'dog', size: 'medium', birthYear: '', notes: '' };

const problems = (change: object) =>
  petSchema.safeParse({ ...typed, ...change }).error?.issues.map((issue) => issue.message) ?? [];

describe('pet form', () => {
  it('reads an empty year as unknown', () => {
    expect(petSchema.parse(typed).birthYear).toBeNull();
  });

  it.each([
    [{ name: ' ' }, 'required'],
    [{ species: '' }, 'species'],
    [{ size: '' }, 'size'],
    [{ birthYear: '20' }, 'birthYear'],
    [{ birthYear: '3000' }, 'birthYear'],
  ])('points out %o', (change, problem) => {
    expect(problems(change)).toContain(problem);
  });
});
