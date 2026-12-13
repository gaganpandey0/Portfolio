export type AnalyticsType =
  | 'PAGE_VIEW'
  | 'SECTION_VIEW'
  | 'EXPERIENCE_EXPAND'
  | 'PROJECT_VIEW'
  | 'PROJECT_FILTER'
  | 'CASE_STUDY_VIEW'
  | 'SKILL_VIEW'
  | 'BLOG_VIEW'
  | 'RESUME_VIEW'
  | 'RESUME_DOWNLOAD'
  | 'SOCIAL_LINK_CLICK'
  | 'CONTACT_SUBMIT_SUCCESS'
  | 'CERTIFICATE_VIEW'
  | 'COMMAND_PALETTE_OPEN'
  | 'TERMINAL_OPEN';

type EventInput = {
  eventType: AnalyticsType;
  pagePath: string;
  metadata?: Record<string, string | undefined>;
};
type QueuedEvent = EventInput & { clientEventId: string };

let consent: 'accepted' | 'rejected' | null = null;
let sessionReady = false;
let sessionStart: Promise<void> | null = null;
let queue: QueuedEvent[] = [];

export function readAnalyticsConsent(): 'accepted' | 'rejected' | null {
  const match = document.cookie.match(/(?:^|; )gp_consent=(accepted|rejected)(?:;|$)/);
  consent = match?.[1] === 'accepted' ? 'accepted' : match?.[1] === 'rejected' ? 'rejected' : null;
  return consent;
}

async function post(path: string, body: unknown) {
  return fetch(`/api/v1/analytics${path}`, {
    method: 'POST',
    credentials: 'same-origin',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function chooseAnalyticsConsent(accepted: boolean) {
  const response = await post('/consent', { analyticsAccepted: accepted });
  if (!response.ok) throw new Error('Cookie preference could not be saved.');
  consent = accepted ? 'accepted' : 'rejected';
  if (!accepted) {
    sessionReady = false;
    sessionStart = null;
    queue = [];
  }
  return consent;
}

export async function deleteVisitorAnalytics() {
  const response = await fetch('/api/v1/analytics/visitor-data', {
    method: 'DELETE',
    credentials: 'same-origin',
    keepalive: true,
  });
  if (!response.ok) throw new Error('Visitor data could not be deleted.');
  consent = 'rejected';
  sessionReady = false;
  sessionStart = null;
  queue = [];
}

async function flushEvents() {
  if (!sessionReady || consent !== 'accepted' || !queue.length) return;
  const batch = queue.splice(0, 25);
  try {
    const response = await post('/events', { events: batch });
    if (!response.ok) queue = [...batch, ...queue].slice(0, 25);
  } catch {
    queue = [...batch, ...queue].slice(0, 25);
  }
}

export function trackVisitorEvent(input: EventInput) {
  if (readAnalyticsConsent() !== 'accepted') return;
  queue.push({ ...input, clientEventId: crypto.randomUUID() });
  void flushEvents();
}

export function startVisitorSession() {
  if (readAnalyticsConsent() !== 'accepted' || sessionReady) return Promise.resolve();
  if (!sessionStart) {
    const query = new URLSearchParams(window.location.search);
    sessionStart = post('/session', {
      landingPage: window.location.pathname.slice(0, 256),
      referrer: document.referrer || null,
      utmSource: query.get('utm_source'),
      utmMedium: query.get('utm_medium'),
      utmCampaign: query.get('utm_campaign'),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Analytics session could not be initialized.');
        sessionReady = true;
        await flushEvents();
      })
      .catch(() => {
        sessionStart = null;
      });
  }
  return sessionStart;
}

export function sendVisitorHeartbeat(pagePath: string) {
  if (readAnalyticsConsent() !== 'accepted' || !sessionReady) return;
  void fetch('/api/v1/analytics/heartbeat', {
    method: 'POST',
    credentials: 'same-origin',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pagePath: pagePath.slice(0, 256), seconds: 30 }),
  });
}
