import type { RequestHandler } from 'express';
import { forbidden, unauthorized } from '../lib/errors';
import { verifyAccessToken } from '../lib/tokens';

declare global {
  namespace Express {
    interface Request {
      auth?: { userId: string; role: 'user' | 'recruiter' | 'admin'; sid: string };
    }
  }
}

export const ACCESS_COOKIE = 'ds_access';
export const REFRESH_COOKIE = 'ds_refresh';

export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = req.cookies?.[ACCESS_COOKIE];
  if (!token) return next(unauthorized());
  try {
    const p = verifyAccessToken(token);
    req.auth = { userId: p.sub, role: p.role, sid: p.sid };
    next();
  } catch (e: any) {
    // The client uses TOKEN_EXPIRED to trigger one silent refresh
    next(unauthorized('Session expired', e?.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'UNAUTHORIZED'));
  }
};

export const requireRole =
  (...roles: Array<'user' | 'recruiter' | 'admin'>): RequestHandler =>
  (req, _res, next) =>
    req.auth && roles.includes(req.auth.role) ? next() : next(forbidden());

// Attaches req.auth if a valid token exists, but never rejects (for public pages that personalise)
export const optionalAuth: RequestHandler = (req, _res, next) => {
  const token = req.cookies?.[ACCESS_COOKIE];
  if (token) {
    try {
      const p = verifyAccessToken(token);
      req.auth = { userId: p.sub, role: p.role, sid: p.sid };
    } catch {
      /* treat as anonymous */
    }
  }
  next();
};