export const CACHE_TTL = {
  BOOK_LIST: 90,
  BOOK_DETAIL: 240,
  POPULAR_BOOKS: 300,
  CATEGORIES: 600,
  DASHBOARD: 45,
} as const;

export const CACHE_KEYS = {
  CATEGORIES: 'categories',
  POPULAR_BOOKS: 'books:popular:v2',
  DASHBOARD: 'admin:dashboard:v2',
  BOOK_LIST_PATTERN: 'books:list:*',
} as const;

export const CACHE_LOG_LIMIT = 100;
