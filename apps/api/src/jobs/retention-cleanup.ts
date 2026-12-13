import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { prisma } from '../lib/prisma.js';

export async function runRetentionCleanup() {
  const now = new Date();
  const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const [deletedTokens, deletedEvents, deletedSessions, deletedVisitors, deletedMessages] =
    await Promise.all([
      prisma.refreshToken.deleteMany({
        where: {
          OR: [{ expiresAt: { lt: now } }, { revokedAt: { lt: daysAgo(30) } }],
        },
      }),
      prisma.visitorEvent.deleteMany({
        where: { createdAt: { lt: daysAgo(env.ANALYTICS_EVENT_RETENTION_DAYS) } },
      }),
      prisma.visitorSession.deleteMany({
        where: { lastActivityAt: { lt: daysAgo(env.ANALYTICS_SESSION_RETENTION_DAYS) } },
      }),
      prisma.visitor.deleteMany({
        where: { lastSeenAt: { lt: daysAgo(env.ANALYTICS_VISITOR_RETENTION_DAYS) } },
      }),
      prisma.contactMessage.deleteMany({
        where: { createdAt: { lt: daysAgo(env.CONTACT_MESSAGE_RETENTION_DAYS) } },
      }),
    ]);

  const summary = {
    deletedTokens: deletedTokens.count,
    deletedEvents: deletedEvents.count,
    deletedSessions: deletedSessions.count,
    deletedVisitors: deletedVisitors.count,
    deletedMessages: deletedMessages.count,
  };
  logger.info(summary, 'Retention cleanup completed');
  return summary;
}

if (
  import.meta.url === `file://${process.argv[1]}` ||
  process.argv[1]?.endsWith('retention-cleanup.ts')
) {
  runRetentionCleanup()
    .then(async () => {
      await prisma.$disconnect();
    })
    .catch(async (err) => {
      logger.error({ err }, 'Retention cleanup failed');
      await prisma.$disconnect();
      process.exit(1);
    });
}
