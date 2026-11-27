import type { CookieOptions, Request, Response } from 'express';
import { env, isProd } from '../../config/env';
import { asyncHandler, ok } from '../../lib/http';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '../../middleware/auth';
import * as auth from './auth.service';

const base: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax',
  domain: env.COOKIE_DOMAIN,
};
const ACCESS_PATH = '/api';
const REFRESH_PATH = '/api/v1/auth';

function setAuthCookies(res: Response, t: { accessToken: string; refreshToken: string }) {
  res.cookie(ACCESS_COOKIE, t.accessToken, {
    ...base, path: ACCESS_PATH, maxAge: env.ACCESS_TOKEN_TTL_MIN * 60_000,
  });
  res.cookie(REFRESH_COOKIE, t.refreshToken, {
    ...base, path: REFRESH_PATH, maxAge: env.REFRESH_TOKEN_TTL_DAYS * 86_400_000,
  });
}

function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, { ...base, path: ACCESS_PATH });
  res.clearCookie(REFRESH_COOKIE, { ...base, path: REFRESH_PATH });
}

const meta = (req: Request) => ({ userAgent: req.get('user-agent'), ip: req.ip });

export const register = asyncHandler(async (req, res) => {
  const result = await auth.register(req.body, meta(req));
  setAuthCookies(res, result);
  ok(res, { user: result.user }, 201);
});

export const login = asyncHandler(async (req, res) => {
  const result = await auth.login(req.body, meta(req));
  setAuthCookies(res, result);
  ok(res, { user: result.user });
});

export const refresh = asyncHandler(async (req, res) => {
  try {
    const tokens = await auth.refresh(req.cookies?.[REFRESH_COOKIE], meta(req));
    setAuthCookies(res, tokens);
    ok(res, { refreshed: true });
  } catch (e) {
    clearAuthCookies(res);
    throw e;
  }
});

export const logout = asyncHandler(async (req, res) => {
  await auth.logout(req.cookies?.[REFRESH_COOKIE]);
  clearAuthCookies(res);
  ok(res, { loggedOut: true });
});

export const me = asyncHandler(async (req, res) => {
  ok(res, { user: await auth.toAuthUser(req.auth!.userId) });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await auth.forgotPassword(req.body.email);
  ok(res, { message: 'If that email exists, a reset link has been sent.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await auth.resetPassword(req.body);
  clearAuthCookies(res);
  ok(res, { message: 'Password updated. Please sign in.' });
});

export const changePassword = asyncHandler(async (req, res) => {
  await auth.changePassword(req.auth!.userId, req.auth!.sid, req.body);
  ok(res, { message: 'Password changed.' });
});