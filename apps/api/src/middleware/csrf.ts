import type { RequestHandler } from 'express';
import { AppError } from '../lib/errors';

// Cross-site forms cannot set custom headers, and CORS blocks cross-site fetch from setting it.
export const csrfHeaderCheck: RequestHandler = (req, _res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('x-requested-with') !== 'devsphere') {
    return next(new AppError(403, 'CSRF_REJECTED', 'Missing required request header'));
  }
  next();
};