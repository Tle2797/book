interface BookListCacheQuery {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: number;
  availableOnly?: boolean;
  availability?: string;
  sort?: string;
}

export function generateBookListKey(query: BookListCacheQuery): string {
  const normalized = {
    page: query.page ?? 1,
    limit: query.limit ?? 10,
    search: query.search?.trim().toLowerCase() ?? '',
    categoryId: query.categoryId ?? null,
    available: query.availableOnly ?? false,
    availability: query.availability ?? null,
    sort: query.sort ?? 'newest',
  };
  return `books:list:v2:${Buffer.from(JSON.stringify(normalized)).toString('base64url')}`;
}

export function generateBookDetailKey(bookId: number): string {
  return `books:detail:v2:${bookId}`;
}
