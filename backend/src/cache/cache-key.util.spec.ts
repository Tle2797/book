import { generateBookDetailKey, generateBookListKey } from './cache-key.util';

describe('cache key utilities', () => {
  it('normalizes equivalent book queries to the same key', () => {
    expect(
      generateBookListKey({
        page: 1,
        limit: 10,
        search: '  TypeScript ',
        availableOnly: false,
        sort: 'newest',
      }),
    ).toBe(
      generateBookListKey({
        search: 'typescript',
        page: 1,
        limit: 10,
        sort: 'newest',
      }),
    );
  });

  it('creates a scoped detail key', () => {
    expect(generateBookDetailKey(42)).toBe('books:detail:v2:42');
  });
});
