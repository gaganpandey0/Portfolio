import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import type { DeviceType } from '@prisma/client';
import { type AnalyticsEventType, type TrafficSource, sanitizeCsvCell } from '@gp/shared';
import { UAParser } from 'ua-parser-js';
import { env } from '../../config/env.js';
import { ForbiddenError, NotFoundError } from '../../errors/AppError.js';
import { hashToken } from '../../middleware/auth.js';
import { prisma } from '../../lib/prisma.js';

export const COOKIE_CONSENT = 'gp_consent';
export const COOKIE_VISITOR = 'gp_visitor_id';
export const COOKIE_SESSION = 'gp_session_id';

const BOT_REGEX =
  /bot|crawler|spider|slurp|headless|phantom|lighthouse|wget|curl|python-requests|go-http-client/i;

export function isBotUserAgent(ua?: string): boolean {
  if (!ua) return true;
  return BOT_REGEX.test(ua);
}

export function sanitizeReferrer(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    // Strip query params to avoid storing sensitive tokens from URLs
    return `${parsed.origin}${parsed.pathname}`.slice(0, 512);
  } catch {
    return null;
  }
}

export function classifyTrafficSource(
  referrer: string | null,
  utmSource?: string | null,
  utmMedium?: string | null,
): TrafficSource {
  if (utmSource || utmMedium) return 'CAMPAIGN';
  if (!referrer) return 'DIRECT';
  const lower = referrer.toLowerCase();
  if (/google\.|bing\.|duckduckgo\.|yahoo\.|ecosia\.|baidu\./.test(lower)) return 'SEARCH';
  if (/linkedin\.|github\.|twitter\.|x\.com|reddit\.|facebook\.|instagram\.|t\.co/.test(lower)) {
    return 'SOCIAL';
  }
  return 'REFERRAL';
}

export function parseUserAgent(uaString?: string): {
  deviceType: DeviceType;
  browser: string;
  operatingSystem: string;
} {
  const parser = new UAParser(uaString ?? '');
  const device = parser.getDevice();
  const browser = parser.getBrowser();
  const os = parser.getOS();
  const deviceType: DeviceType =
    device.type === 'mobile' ? 'MOBILE' : device.type === 'tablet' ? 'TABLET' : 'DESKTOP';
  return {
    deviceType,
    browser: (browser.name ?? 'Unknown').slice(0, 60),
    operatingSystem: (os.name ?? 'Unknown').slice(0, 60),
  };
}

export async function initOrResumeSession(input: {
  rawVisitorToken?: string;
  rawSessionToken?: string;
  landingPage: string;
  referrer?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  userAgent?: string;
}) {
  const now = new Date();
  const timeoutMs = env.ANALYTICS_SESSION_TIMEOUT_MINUTES * 60 * 1000;

  let rawVisitorToken = input.rawVisitorToken;
  let visitor = rawVisitorToken
    ? await prisma.visitor.findUnique({
        where: { visitorTokenHash: hashToken(rawVisitorToken) },
      })
    : null;

  if (!visitor) {
    rawVisitorToken = crypto.randomBytes(32).toString('hex');
    visitor = await prisma.visitor.create({
      data: {
        visitorTokenHash: hashToken(rawVisitorToken),
        firstSeenAt: now,
        lastSeenAt: now,
      },
    });
  } else {
    await prisma.visitor.update({
      where: { id: visitor.id },
      data: { lastSeenAt: now },
    });
  }

  let rawSessionToken = input.rawSessionToken;
  let session = rawSessionToken
    ? await prisma.visitorSession.findUnique({
        where: { sessionTokenHash: hashToken(rawSessionToken) },
      })
    : null;

  const isExpired =
    !session ||
    session.visitorId !== visitor.id ||
    now.getTime() - session.lastActivityAt.getTime() > timeoutMs;

  if (isExpired) {
    if (session && !session.endedAt) {
      await prisma.visitorSession.update({
        where: { id: session.id },
        data: { endedAt: session.lastActivityAt },
      });
    }
    rawSessionToken = crypto.randomBytes(32).toString('hex');
    const cleanReferrer = sanitizeReferrer(input.referrer);
    const ua = parseUserAgent(input.userAgent);
    session = await prisma.visitorSession.create({
      data: {
        visitorId: visitor.id,
        sessionTokenHash: hashToken(rawSessionToken),
        startedAt: now,
        lastActivityAt: now,
        landingPage: input.landingPage,
        exitPage: input.landingPage,
        referrer: cleanReferrer,
        trafficSource: classifyTrafficSource(cleanReferrer, input.utmSource, input.utmMedium),
        utmSource: input.utmSource ?? null,
        utmMedium: input.utmMedium ?? null,
        utmCampaign: input.utmCampaign ?? null,
        deviceType: ua.deviceType,
        browser: ua.browser,
        operatingSystem: ua.operatingSystem,
      },
    });
  } else if (session) {
    await prisma.visitorSession.update({
      where: { id: session.id },
      data: { lastActivityAt: now },
    });
  }

  return {
    rawVisitorToken: rawVisitorToken!,
    rawSessionToken: rawSessionToken!,
    sessionId: session!.id,
    visitorId: visitor.id,
  };
}

export async function recordEventsBatch(
  rawSessionToken: string,
  events: Array<{
    clientEventId: string;
    eventType: AnalyticsEventType;
    pagePath: string;
    entityType?: string | null;
    entityId?: string | null;
    metadata?: Record<string, unknown>;
  }>,
) {
  const session = await prisma.visitorSession.findUnique({
    where: { sessionTokenHash: hashToken(rawSessionToken) },
  });
  if (!session) {
    throw new ForbiddenError('Valid analytics session required', 'SESSION_REQUIRED');
  }

  const now = new Date();
  const timeoutMs = env.ANALYTICS_SESSION_TIMEOUT_MINUTES * 60 * 1000;
  if (now.getTime() - session.lastActivityAt.getTime() > timeoutMs) {
    throw new ForbiddenError('Analytics session expired', 'SESSION_EXPIRED');
  }

  const lastPage = events[events.length - 1]?.pagePath ?? session.exitPage;

  await prisma.$transaction(async (tx) => {
    await tx.visitorEvent.createMany({
      data: events.map((evt) => ({
        clientEventId: evt.clientEventId,
        sessionId: session.id,
        eventType: evt.eventType,
        pagePath: evt.pagePath,
        entityType: evt.entityType ?? null,
        entityId: evt.entityId ?? null,
        metadataJson: (evt.metadata ?? {}) as Prisma.InputJsonValue,
      })),
      skipDuplicates: true,
    });
    await tx.visitorSession.update({
      where: { id: session.id },
      data: {
        lastActivityAt: now,
        ...(lastPage ? { exitPage: lastPage } : {}),
      },
    });
    await tx.visitor.update({
      where: { id: session.visitorId },
      data: { lastSeenAt: now },
    });
  });

  return { recorded: events.length };
}

export async function recordEngagementHeartbeat(
  rawSessionToken: string,
  pagePath: string,
  seconds: number,
) {
  const session = await prisma.visitorSession.findUnique({
    where: { sessionTokenHash: hashToken(rawSessionToken) },
  });
  if (!session) {
    throw new ForbiddenError('Valid analytics session required', 'SESSION_REQUIRED');
  }
  const safeSeconds = Math.min(60, Math.max(1, seconds));
  const now = new Date();
  await prisma.$transaction([
    prisma.visitorSession.update({
      where: { id: session.id },
      data: {
        lastActivityAt: now,
        exitPage: pagePath,
        engagementSeconds: { increment: safeSeconds },
      },
    }),
    prisma.visitor.update({
      where: { id: session.visitorId },
      data: { lastSeenAt: now },
    }),
  ]);
}

export async function deleteVisitorDataByToken(rawVisitorToken?: string) {
  if (!rawVisitorToken) return { deleted: false };
  const existing = await prisma.visitor.findUnique({
    where: { visitorTokenHash: hashToken(rawVisitorToken) },
  });
  if (!existing) return { deleted: false };
  await prisma.visitor.delete({ where: { id: existing.id } });
  return { deleted: true };
}

export function resolveDateRange(from?: string, to?: string): { start: Date; end: Date } {
  const end = to ? new Date(to) : new Date();
  const validEnd = Number.isNaN(end.getTime()) ? new Date() : end;
  const start = from ? new Date(from) : new Date(validEnd.getTime() - 30 * 24 * 60 * 60 * 1000);
  const validStart = Number.isNaN(start.getTime())
    ? new Date(validEnd.getTime() - 30 * 24 * 60 * 60 * 1000)
    : start;
  return { start: validStart, end: validEnd };
}

export async function getAdminAnalyticsOverview(start: Date, end: Date) {
  const durationMs = Math.max(1, end.getTime() - start.getTime());
  const prevStart = new Date(start.getTime() - durationMs);

  const [sessions, prevSessionCount, events, contactCount, unreadMessages, totalVisitorsAllTime] =
    await Promise.all([
      prisma.visitorSession.findMany({
        where: { startedAt: { gte: start, lte: end } },
        select: {
          id: true,
          visitorId: true,
          startedAt: true,
          engagementSeconds: true,
          trafficSource: true,
          deviceType: true,
          browser: true,
          operatingSystem: true,
          visitor: { select: { firstSeenAt: true } },
        },
      }),
      prisma.visitorSession.count({ where: { startedAt: { gte: prevStart, lt: start } } }),
      prisma.visitorEvent.findMany({
        where: { createdAt: { gte: start, lte: end } },
        select: { eventType: true, pagePath: true, createdAt: true, metadataJson: true },
      }),
      prisma.contactMessage.count({ where: { createdAt: { gte: start, lte: end } } }),
      prisma.contactMessage.count({ where: { isRead: false } }),
      prisma.visitor.count(),
    ]);

  const uniqueVisitorIds = new Set(sessions.map((s) => s.visitorId));
  let returningVisitors = 0;
  const countedReturning = new Set<string>();
  for (const s of sessions) {
    if (!countedReturning.has(s.visitorId) && s.visitor.firstSeenAt < start) {
      countedReturning.add(s.visitorId);
      returningVisitors++;
    }
  }

  const totalSessions = sessions.length;
  const totalEngagement = sessions.reduce((acc, s) => acc + s.engagementSeconds, 0);
  const avgEngagementSeconds = totalSessions ? Math.round(totalEngagement / totalSessions) : 0;

  const countByType = (type: AnalyticsEventType) =>
    events.filter((e) => e.eventType === type).length;

  // Daily series for charts
  const dailyMap = new Map<string, { date: string; sessions: number; pageViews: number }>();
  for (const s of sessions) {
    const key = s.startedAt.toISOString().slice(0, 10);
    const entry = dailyMap.get(key) ?? { date: key, sessions: 0, pageViews: 0 };
    entry.sessions++;
    dailyMap.set(key, entry);
  }
  for (const e of events) {
    if (e.eventType === 'PAGE_VIEW') {
      const key = e.createdAt.toISOString().slice(0, 10);
      const entry = dailyMap.get(key) ?? { date: key, sessions: 0, pageViews: 0 };
      entry.pageViews++;
      dailyMap.set(key, entry);
    }
  }
  const activitySeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  return {
    totalVisitorsAllTime,
    uniqueVisitors: uniqueVisitorIds.size,
    returningVisitors,
    returningPercentage:
      uniqueVisitorIds.size > 0 ? Math.round((returningVisitors / uniqueVisitorIds.size) * 100) : 0,
    totalSessions,
    previousPeriodSessions: prevSessionCount,
    pageViews: countByType('PAGE_VIEW'),
    avgEngagementSeconds,
    resumeViews: countByType('RESUME_VIEW'),
    resumeDownloads: countByType('RESUME_DOWNLOAD'),
    projectViews: countByType('PROJECT_VIEW'),
    caseStudyViews: countByType('CASE_STUDY_VIEW'),
    socialClicks: countByType('SOCIAL_LINK_CLICK'),
    contactMessages: contactCount,
    unreadMessages,
    activitySeries,
  };
}

export async function getTrafficAndDeviceBreakdown(start: Date, end: Date) {
  const sessions = await prisma.visitorSession.findMany({
    where: { startedAt: { gte: start, lte: end } },
    select: {
      trafficSource: true,
      referrer: true,
      deviceType: true,
      browser: true,
      operatingSystem: true,
    },
  });

  const tally = (values: string[]) => {
    const map = new Map<string, number>();
    for (const v of values) {
      map.set(v, (map.get(v) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  };

  return {
    sources: tally(sessions.map((s) => s.trafficSource)),
    referrers: tally(sessions.map((s) => s.referrer ?? 'Direct')).slice(0, 10),
    devices: tally(sessions.map((s) => s.deviceType)),
    browsers: tally(sessions.map((s) => s.browser)),
    operatingSystems: tally(sessions.map((s) => s.operatingSystem)),
  };
}

export async function getContentAnalytics(start: Date, end: Date) {
  const events = await prisma.visitorEvent.findMany({
    where: { createdAt: { gte: start, lte: end } },
    select: { eventType: true, pagePath: true, metadataJson: true, createdAt: true },
  });

  const rankBy = (type: AnalyticsEventType, keyFn: (e: (typeof events)[number]) => string) => {
    const map = new Map<string, number>();
    for (const e of events) {
      if (e.eventType !== type) continue;
      const key = keyFn(e);
      if (!key) continue;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([label, views]) => ({ label, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 15);
  };

  return {
    topPages: rankBy('PAGE_VIEW', (e) => e.pagePath),
    topProjects: rankBy('PROJECT_VIEW', (e) =>
      String((e.metadataJson as Record<string, unknown>)?.slug ?? e.pagePath),
    ),
    topCaseStudies: rankBy('CASE_STUDY_VIEW', (e) =>
      String((e.metadataJson as Record<string, unknown>)?.slug ?? e.pagePath),
    ),
    topArticles: rankBy('BLOG_VIEW', (e) =>
      String((e.metadataJson as Record<string, unknown>)?.slug ?? e.pagePath),
    ),
    topExperiences: rankBy('EXPERIENCE_EXPAND', (e) =>
      String((e.metadataJson as Record<string, unknown>)?.company ?? 'Experience'),
    ),
    topCertificates: rankBy('CERTIFICATE_VIEW', (e) =>
      String((e.metadataJson as Record<string, unknown>)?.title ?? 'Certificate'),
    ),
  };
}

export async function getResumeAnalytics(start: Date, end: Date) {
  const events = await prisma.visitorEvent.findMany({
    where: {
      createdAt: { gte: start, lte: end },
      eventType: { in: ['RESUME_VIEW', 'RESUME_DOWNLOAD'] },
    },
    select: { eventType: true, createdAt: true, metadataJson: true },
  });

  const views = events.filter((e) => e.eventType === 'RESUME_VIEW').length;
  const downloads = events.filter((e) => e.eventType === 'RESUME_DOWNLOAD').length;

  const byDay = new Map<string, { date: string; views: number; downloads: number }>();
  const bySource = new Map<string, number>();
  for (const e of events) {
    const date = e.createdAt.toISOString().slice(0, 10);
    const entry = byDay.get(date) ?? { date, views: 0, downloads: 0 };
    if (e.eventType === 'RESUME_VIEW') entry.views++;
    else entry.downloads++;
    byDay.set(date, entry);

    if (e.eventType === 'RESUME_DOWNLOAD') {
      const src = String((e.metadataJson as Record<string, unknown>)?.source ?? 'direct');
      bySource.set(src, (bySource.get(src) ?? 0) + 1);
    }
  }

  return {
    views,
    downloads,
    trend: Array.from(byDay.values()).sort((a, b) => a.date.localeCompare(b.date)),
    sources: Array.from(bySource.entries()).map(([source, count]) => ({ source, count })),
  };
}

export async function listAnonymousVisitors(skip: number, take: number) {
  const [visitors, total] = await Promise.all([
    prisma.visitor.findMany({
      orderBy: { lastSeenAt: 'desc' },
      skip,
      take,
      include: {
        sessions: {
          orderBy: { startedAt: 'desc' },
          take: 1,
          select: {
            id: true,
            deviceType: true,
            browser: true,
            operatingSystem: true,
            trafficSource: true,
            landingPage: true,
            engagementSeconds: true,
            startedAt: true,
          },
        },
        _count: { select: { sessions: true } },
      },
    }),
    prisma.visitor.count(),
  ]);

  const items = visitors.map((v) => ({
    id: v.id,
    pseudonym: `Visitor #${v.id.slice(0, 4).toUpperCase()}`,
    isReturning: v._count.sessions > 1,
    sessionCount: v._count.sessions,
    firstSeenAt: v.firstSeenAt,
    lastSeenAt: v.lastSeenAt,
    latestSession: v.sessions[0] ?? null,
  }));

  return { items, total };
}

export async function getVisitorJourney(visitorId: string) {
  const visitor = await prisma.visitor.findUnique({
    where: { id: visitorId },
    include: {
      sessions: {
        orderBy: { startedAt: 'desc' },
        include: {
          events: { orderBy: { createdAt: 'asc' } },
        },
      },
    },
  });
  if (!visitor) throw new NotFoundError('Visitor not found');

  return {
    id: visitor.id,
    pseudonym: `Visitor #${visitor.id.slice(0, 4).toUpperCase()}`,
    isReturning: visitor.sessions.length > 1,
    firstSeenAt: visitor.firstSeenAt,
    lastSeenAt: visitor.lastSeenAt,
    sessions: visitor.sessions,
  };
}

export async function getSessionJourney(sessionId: string) {
  const session = await prisma.visitorSession.findUnique({
    where: { id: sessionId },
    include: {
      visitor: { select: { id: true, firstSeenAt: true } },
      events: { orderBy: { createdAt: 'asc' } },
    },
  });
  if (!session) throw new NotFoundError('Session not found');
  return session;
}

export async function exportAnalyticsCsv(start: Date, end: Date): Promise<string> {
  const events = await prisma.visitorEvent.findMany({
    where: { createdAt: { gte: start, lte: end } },
    orderBy: { createdAt: 'desc' },
    take: 5000,
    include: {
      session: {
        select: {
          visitorId: true,
          trafficSource: true,
          deviceType: true,
          browser: true,
          operatingSystem: true,
        },
      },
    },
  });

  const headers = [
    'timestamp_utc',
    'visitor_pseudonym',
    'event_type',
    'page_path',
    'traffic_source',
    'device',
    'browser',
    'os',
  ];
  const lines = [headers.join(',')];
  for (const evt of events) {
    lines.push(
      [
        sanitizeCsvCell(evt.createdAt.toISOString()),
        sanitizeCsvCell(`Visitor #${evt.session.visitorId.slice(0, 4).toUpperCase()}`),
        sanitizeCsvCell(evt.eventType),
        sanitizeCsvCell(evt.pagePath),
        sanitizeCsvCell(evt.session.trafficSource),
        sanitizeCsvCell(evt.session.deviceType),
        sanitizeCsvCell(evt.session.browser),
        sanitizeCsvCell(evt.session.operatingSystem),
      ].join(','),
    );
  }
  return lines.join('\n');
}
