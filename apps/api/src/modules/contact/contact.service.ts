import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';
import { NotFoundError } from '../../errors/AppError.js';
import { recordAuditLog } from '../../lib/audit.js';
import { logger } from '../../lib/logger.js';
import { prisma } from '../../lib/prisma.js';

async function sendOwnerNotification(msg: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  if (!env.smtpConfigured || !env.CONTACT_NOTIFICATION_EMAIL) {
    logger.warn(
      'Contact notification email skipped: SMTP or CONTACT_NOTIFICATION_EMAIL is not configured',
    );
    return;
  }
  try {
    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    });
    await transporter.sendMail({
      from: env.SMTP_FROM || env.SMTP_USER,
      to: env.CONTACT_NOTIFICATION_EMAIL,
      replyTo: { name: msg.name, address: msg.email },
      subject: `[Portfolio Contact] ${msg.subject}`,
      text: `From: ${msg.name} <${msg.email}>\nSubject: ${msg.subject}\n\n${msg.message}`,
    });
  } catch (err) {
    // Email notification failure must never discard a persisted message.
    logger.warn({ err }, 'Contact notification email failed');
  }
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const created = await prisma.contactMessage.create({
    data: {
      name: input.name,
      email: input.email,
      subject: input.subject,
      message: input.message,
      status: 'NEW',
      isRead: false,
    },
  });
  void sendOwnerNotification(input);
  return { id: created.id, createdAt: created.createdAt };
}

export async function listContactMessages(params: {
  search?: string;
  status?: string;
  unreadOnly?: boolean;
  skip: number;
  take: number;
}) {
  const where = {
    ...(params.status ? { status: params.status as never } : {}),
    ...(params.unreadOnly ? { isRead: false } : {}),
    ...(params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: 'insensitive' as const } },
            { email: { contains: params.search, mode: 'insensitive' as const } },
            { subject: { contains: params.search, mode: 'insensitive' as const } },
            { message: { contains: params.search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [items, total, unreadCount] = await Promise.all([
    prisma.contactMessage.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: params.skip,
      take: params.take,
    }),
    prisma.contactMessage.count({ where }),
    prisma.contactMessage.count({ where: { isRead: false } }),
  ]);

  return { items, total, unreadCount };
}

export async function getContactMessage(id: string) {
  const msg = await prisma.contactMessage.findUnique({ where: { id } });
  if (!msg) throw new NotFoundError('Contact message not found');
  return msg;
}

export async function updateContactMessage(
  id: string,
  data: { status?: 'NEW' | 'READ' | 'REPLIED' | 'ARCHIVED'; isRead?: boolean },
  userId: string,
  requestId?: string,
) {
  const existing = await prisma.contactMessage.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Contact message not found');

  const nextIsRead =
    data.isRead !== undefined
      ? data.isRead
      : data.status && data.status !== 'NEW'
        ? true
        : existing.isRead;

  const nextStatus =
    data.status !== undefined
      ? data.status
      : data.isRead === true && existing.status === 'NEW'
        ? 'READ'
        : data.isRead === false && existing.status === 'READ'
          ? 'NEW'
          : existing.status;

  const updated = await prisma.contactMessage.update({
    where: { id },
    data: { status: nextStatus, isRead: nextIsRead },
  });

  await recordAuditLog({
    userId,
    action: 'UPDATE_CONTACT_MESSAGE',
    entityType: 'CONTACT_MESSAGE',
    entityId: id,
    description: `Updated message from ${existing.email} (${nextStatus})`,
    requestId,
  });

  return updated;
}

export async function deleteContactMessage(id: string, userId: string, requestId?: string) {
  const existing = await prisma.contactMessage.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Contact message not found');
  await prisma.contactMessage.delete({ where: { id } });
  await recordAuditLog({
    userId,
    action: 'DELETE_CONTACT_MESSAGE',
    entityType: 'CONTACT_MESSAGE',
    entityId: id,
    description: `Deleted message from ${existing.email}`,
    requestId,
  });
}
