export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
  }
}
export const notFound = (what = 'Resource') => new AppError(404, 'NOT_FOUND', `${what} not found`);
export const forbidden = (msg = 'You are not allowed to do this') => new AppError(403, 'FORBIDDEN', msg);
export const unauthorized = (msg = 'Authentication required') => new AppError(401, 'UNAUTHENTICATED', msg);
export const conflict = (msg: string, fieldErrors?: Record<string, string[]>) =>
  new AppError(409, 'CONFLICT', msg, fieldErrors);
export const invalid = (msg: string, fieldErrors?: Record<string, string[]>) =>
  new AppError(422, 'VALIDATION_ERROR', msg, fieldErrors);
