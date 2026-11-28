import { AppError } from './errors';

export const encodeCursor = (o: Record<string, unknown>) => Buffer.from(JSON.stringify(o)).toString('base64url');

export function decodeCursor(c: string): Record<string, any> {
  try {
    const v = JSON.parse(Buffer.from(c, 'base64url').toString('utf8'));
    if (v && typeof v === 'object') return v;
  } catch {
    /* fall through */
  }
  throw new AppError(400, 'INVALID_CURSOR', 'Invalid pagination cursor');
}

/** Fetch limit+1 rows, then use this to learn whether another page exists. */
export function sliceWithMore<T>(rows: T[], limit: number) {
  const hasMore = rows.length > limit;
  return { page: hasMore ? rows.slice(0, limit) : rows, hasMore };
}