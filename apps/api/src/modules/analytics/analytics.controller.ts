import type { Request, Response } from 'express';
import { env } from '../../config/env.js';
import { ForbiddenError } from '../../errors/AppError.js';
import { buildPaginationMeta, getPagination } from '../../lib/pagination.js';
import {
  COOKIE_CONSENT,
  COOKIE_SESSION,
  COOKIE_VISITOR,
  deleteVisitorDataByToken,
  exportAnalyticsCsv,
  getAdminAnalyticsOverview,
  getContentAnalytics,
  getResumeAnalytics,
  getSessionJourney,
  getTrafficAndDeviceBreakdown,
  getVisitorJourney,
  initOrResumeSession,
  isBotUserAgent,
  listAnonymousVisitors,
  recordEngagementHeartbeat,
  recordEventsBatch,
  resolveDateRange,
} from './analytics.service.js';

function hasAnalyticsConsent(req: Request): boolean {
  return req.cookies?.[COOKIE_CONSENT] === 'accepted';
}

function setConsentCookie(res: Response, status: 'accepted' | 'rejected'): void {
  res.cookie(COOKIE_CONSENT, status, {
    httpOnly: false,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 180 * 24 * 60 * 60 * 1000,
  });
}

function clearTrackingCookies(res: Response): void {
  res.clearCookie(COOKIE_VISITOR, { path: '/' });
  res.clearCookie(COOKIE_SESSION, { path: '/' });
}

export async function consentHandler(req: Request, res: Response): Promise<void> {
  const { analyticsAccepted } = req.body as { analyticsAccepted: boolean };
  setConsentCookie(res, analyticsAccepted ? 'accepted' : 'rejected');
  if (!analyticsAccepted) {
    clearTrackingCookies(res);
  }
  res.json({ success: true, data: { analyticsAccepted } });
}

export async function withdrawConsentHandler(_req: Request, res: Response): Promise<void> {
  setConsentCookie(res, 'rejected');
  clearTrackingCookies(res);
  res.json({
    success: true,
    data: { analyticsAccepted: false },
    message: 'Analytics consent withdrawn',
  });
}

export async function deleteVisitorDataHandler(req: Request, res: Response): Promise<void> {
  const rawVisitor = req.cookies?.[COOKIE_VISITOR] as string | undefined;
  const result = await deleteVisitorDataByToken(rawVisitor);
  setConsentCookie(res, 'rejected');
  clearTrackingCookies(res);
  res.json({
    success: true,
    data: result,
    message: 'Anonymous visitor analytics data deleted',
  });
}

export async function sessionHandler(req: Request, res: Response): Promise<void> {
  if (!env.ANALYTICS_ENABLED || !hasAnalyticsConsent(req)) {
    throw new ForbiddenError(
      'Analytics consent is required before starting a session',
      'CONSENT_REQUIRED',
    );
  }
  if (req.adminUser) {
    res.json({ success: true, data: { ignored: true, reason: 'admin_session' } });
    return;
  }
  const ua = req.header('user-agent');
  if (isBotUserAgent(ua)) {
    res.json({ success: true, data: { ignored: true, reason: 'bot' } });
    return;
  }

  const result = await initOrResumeSession({
    rawVisitorToken: req.cookies?.[COOKIE_VISITOR] as string | undefined,
    rawSessionToken: req.cookies?.[COOKIE_SESSION] as string | undefined,
    landingPage: req.body.landingPage,
    referrer: req.body.referrer,
    utmSource: req.body.utmSource,
    utmMedium: req.body.utmMedium,
    utmCampaign: req.body.utmCampaign,
    userAgent: ua,
  });

  res.cookie(COOKIE_VISITOR, result.rawVisitorToken, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 90 * 24 * 60 * 60 * 1000,
  });
  res.cookie(COOKIE_SESSION, result.rawSessionToken, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: env.ANALYTICS_SESSION_TIMEOUT_MINUTES * 60 * 1000,
  });

  res.json({ success: true, data: { sessionId: result.sessionId } });
}

export async function eventsHandler(req: Request, res: Response): Promise<void> {
  if (!env.ANALYTICS_ENABLED || !hasAnalyticsConsent(req)) {
    throw new ForbiddenError('Analytics consent is required', 'CONSENT_REQUIRED');
  }
  if (req.adminUser || isBotUserAgent(req.header('user-agent'))) {
    res.json({ success: true, data: { recorded: 0, ignored: true } });
    return;
  }
  const rawSession = req.cookies?.[COOKIE_SESSION] as string | undefined;
  if (!rawSession) {
    throw new ForbiddenError('Analytics session not initialized', 'SESSION_REQUIRED');
  }
  const result = await recordEventsBatch(rawSession, req.body.events);
  // Slide session cookie expiration window
  res.cookie(COOKIE_SESSION, rawSession, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: env.ANALYTICS_SESSION_TIMEOUT_MINUTES * 60 * 1000,
  });
  res.status(201).json({ success: true, data: result });
}

export async function heartbeatHandler(req: Request, res: Response): Promise<void> {
  if (!env.ANALYTICS_ENABLED || !hasAnalyticsConsent(req)) {
    throw new ForbiddenError('Analytics consent is required', 'CONSENT_REQUIRED');
  }
  if (req.adminUser || isBotUserAgent(req.header('user-agent'))) {
    res.json({ success: true, data: { ignored: true } });
    return;
  }
  const rawSession = req.cookies?.[COOKIE_SESSION] as string | undefined;
  if (!rawSession) {
    throw new ForbiddenError('Analytics session not initialized', 'SESSION_REQUIRED');
  }
  await recordEngagementHeartbeat(rawSession, req.body.pagePath, req.body.seconds);
  res.cookie(COOKIE_SESSION, rawSession, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: env.ANALYTICS_SESSION_TIMEOUT_MINUTES * 60 * 1000,
  });
  res.json({ success: true, data: { ok: true } });
}

function getRange(req: Request) {
  return resolveDateRange(
    typeof req.query.from === 'string' ? req.query.from : undefined,
    typeof req.query.to === 'string' ? req.query.to : undefined,
  );
}

export async function adminOverviewHandler(req: Request, res: Response): Promise<void> {
  const { start, end } = getRange(req);
  const data = await getAdminAnalyticsOverview(start, end);
  res.json({ success: true, data });
}

export async function adminTrafficHandler(req: Request, res: Response): Promise<void> {
  const { start, end } = getRange(req);
  const data = await getTrafficAndDeviceBreakdown(start, end);
  res.json({ success: true, data });
}

export async function adminContentAnalyticsHandler(req: Request, res: Response): Promise<void> {
  const { start, end } = getRange(req);
  const data = await getContentAnalytics(start, end);
  res.json({ success: true, data });
}

export async function adminResumeAnalyticsHandler(req: Request, res: Response): Promise<void> {
  const { start, end } = getRange(req);
  const data = await getResumeAnalytics(start, end);
  res.json({ success: true, data });
}

export async function adminVisitorsHandler(req: Request, res: Response): Promise<void> {
  const { page, pageSize, skip, take } = getPagination(req, 20);
  const { items, total } = await listAnonymousVisitors(skip, take);
  res.json({
    success: true,
    data: items,
    pagination: buildPaginationMeta(page, pageSize, total),
  });
}

export async function adminVisitorDetailHandler(req: Request, res: Response): Promise<void> {
  const data = await getVisitorJourney(String(req.params.id));
  res.json({ success: true, data });
}

export async function adminSessionDetailHandler(req: Request, res: Response): Promise<void> {
  const data = await getSessionJourney(String(req.params.id));
  res.json({ success: true, data });
}

export async function adminAnalyticsExportHandler(req: Request, res: Response): Promise<void> {
  const { start, end } = getRange(req);
  const csv = await exportAnalyticsCsv(start, end);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="portfolio-analytics.csv"');
  res.send(csv);
}
