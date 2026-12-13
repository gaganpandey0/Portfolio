import type { Request, Response } from 'express';
import {
  COOKIE_REFRESH,
  clearAuthCookies,
  issueCsrfCookie,
  setAuthCookies,
} from '../../middleware/auth.js';
import {
  changeAdminPassword,
  getAdminProfile,
  loginAdmin,
  logoutAllSessions,
  logoutSession,
  rotateRefreshToken,
} from './auth.service.js';

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as { email: string; password: string };
  const result = await loginAdmin(email, password, req.requestId);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  const csrfToken = issueCsrfCookie(res);
  res.json({
    success: true,
    data: { user: result.user, csrfToken },
    message: 'Signed in successfully',
  });
}

export async function refreshHandler(req: Request, res: Response): Promise<void> {
  const rawRefresh = req.cookies?.[COOKIE_REFRESH] as string | undefined;
  if (!rawRefresh) {
    clearAuthCookies(res);
    res.status(401).json({
      success: false,
      error: { code: 'REFRESH_MISSING', message: 'No refresh session found' },
      requestId: req.requestId,
    });
    return;
  }
  try {
    const result = await rotateRefreshToken(rawRefresh, req.requestId);
    setAuthCookies(res, result.accessToken, result.refreshToken);
    const csrfToken = issueCsrfCookie(res);
    res.json({ success: true, data: { user: result.user, csrfToken } });
  } catch (err) {
    clearAuthCookies(res);
    throw err;
  }
}

export async function logoutHandler(req: Request, res: Response): Promise<void> {
  const rawRefresh = req.cookies?.[COOKIE_REFRESH] as string | undefined;
  await logoutSession(rawRefresh, req.adminUser?.sub, req.requestId);
  clearAuthCookies(res);
  res.json({ success: true, data: null, message: 'Signed out' });
}

export async function logoutAllHandler(req: Request, res: Response): Promise<void> {
  await logoutAllSessions(req.adminUser!.sub, req.requestId);
  clearAuthCookies(res);
  res.json({ success: true, data: null, message: 'All sessions revoked' });
}

export async function changePasswordHandler(req: Request, res: Response): Promise<void> {
  const { currentPassword, newPassword } = req.body as {
    currentPassword: string;
    newPassword: string;
  };
  const tokens = await changeAdminPassword(
    req.adminUser!.sub,
    currentPassword,
    newPassword,
    req.requestId,
  );
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  res.json({ success: true, data: null, message: 'Password updated successfully' });
}

export async function meHandler(req: Request, res: Response): Promise<void> {
  const user = await getAdminProfile(req.adminUser!.sub);
  const csrfToken = issueCsrfCookie(res);
  res.json({ success: true, data: { user, csrfToken } });
}

export async function csrfHandler(_req: Request, res: Response): Promise<void> {
  const csrfToken = issueCsrfCookie(res);
  res.json({ success: true, data: { csrfToken } });
}
