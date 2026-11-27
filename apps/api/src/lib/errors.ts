export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const unauthorized = (msg = 'Please sign in to continue', code = 'UNAUTHORIZED') =>
  new AppError(401, code, msg);
export const forbidden = (msg = 'You do not have permission to do that') =>
  new AppError(403, 'FORBIDDEN', msg);
export const notFound = (msg = 'Not found') => new AppError(404, 'NOT_FOUND', msg);