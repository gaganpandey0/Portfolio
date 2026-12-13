import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError.js';
import type { AdminTokenPayload } from '../types/express.d.js';

export const COOKIE_ACCESS = 'gp_access_token';
export const COOKIE_REFRESH = 'gp_refresh_token';
export const COOKIE_CSRF = 'gp_csrf';

export function parseDurationMs(ttl: string): number {
  const match = /^(\d+)([smhd])$/.exec(ttl.trim());
  if (!match) return 15 * 60 * 1000;
  const amount = Number(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * (multipliers[unit ?? 'm'] ?? 60_000);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function signAccessToken(payload: AdminTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: Math.floor(parseDurationMs(env.ACCESS_TOKEN_TTL) / 1000),
  });
}

export function verifyAccessToken(token: string): AdminTokenPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as jwt.JwtPayload & AdminTokenPayload;
  if (!decoded.sub || !decoded.email) {
    throw new UnauthorizedError('Invalid access token');
  }
  return {
    sub: decoded.sub,
    email: decoded.email,
    displayName: decoded.displayName,
  };
}

export function signCsrfToken(): string {
  const nonce = crypto.randomBytes(24).toString('hex');
  const sig = crypto.createHmac('sha256', env.CSRF_SECRET).update(nonce).digest('hex');
  return `${nonce}.${sig}`;
}

export function isValidCsrfToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, sig] = parts;
  if (!nonce || !sig) return false;
  const expected = crypto.createHmac('sha256', env.CSRF_SECRET).update(nonce).digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  const sameSite = 'lax' as const;
  res.cookie(COOKIE_ACCESS, accessToken, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite,
    path: '/',
    maxAge: parseDurationMs(env.ACCESS_TOKEN_TTL),
  });
  res.cookie(COOKIE_REFRESH, refreshToken, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite,
    path: '/api/v1/auth',
    maxAge: parseDurationMs(env.REFRESH_TOKEN_TTL),
  });
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(COOKIE_ACCESS, { path: '/' });
  res.clearCookie(COOKIE_REFRESH, { path: '/api/v1/auth' });
}

export function issueCsrfCookie(res: Response): string {
  const token = signCsrfToken();
  res.cookie(COOKIE_CSRF, token, {
    httpOnly: false,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  });
  return token;
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[COOKIE_ACCESS] as string | undefined;
  if (!token) {
    next(new UnauthorizedError('Authentication required'));
    return;
  }
  try {
    req.adminUser = verifyAccessToken(token);
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired session'));
  }
}

export function optionalAdmin(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[COOKIE_ACCESS] as string | undefined;
  if (token) {
    try {
      req.adminUser = verifyAccessToken(token);
    } catch {
      req.adminUser = undefined;
    }
  }
  next();
}

export function verifyCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  const cookieToken = req.cookies?.[COOKIE_CSRF] as string | undefined;
  const headerToken = req.header('x-csrf-token');
  if (
    !cookieToken ||
    !headerToken ||
    cookieToken !== headerToken ||
    !isValidCsrfToken(cookieToken)
  ) {
    next(new ForbiddenError('Invalid or missing CSRF token', 'CSRF_INVALID'));
    return;
  }
  next();
}
