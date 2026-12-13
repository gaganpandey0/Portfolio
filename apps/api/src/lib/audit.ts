import { randomUUID } from 'node:crypto';
import type { AuditEntityType, Prisma } from '@prisma/client';
import { prisma } from './prisma.js';

export interface AuditInput {
  userId?: string | null;
  action: string;
  entityType: AuditEntityType;
  entityId?: string | null;
  description: string;
  changes?: Record<string, unknown> | null;
  requestId?: string;
}

export async function recordAuditLog(
  input: AuditInput,
  tx?: Prisma.TransactionClient,
): Promise<void> {
  const db = tx ?? prisma;
  await db.auditLog.create({
    data: {
      userId: input.userId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      description: input.description,
      changesJson: (input.changes as Prisma.InputJsonValue | undefined) ?? undefined,
      requestId: input.requestId ?? randomUUID(),
    },
  });
}
