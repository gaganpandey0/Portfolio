import type { Request, Response } from 'express';
import { buildPaginationMeta, getPagination } from '../../lib/pagination.js';
import {
  deleteContactMessage,
  getContactMessage,
  listContactMessages,
  submitContactMessage,
  updateContactMessage,
} from './contact.service.js';

export async function publicContactSubmitHandler(req: Request, res: Response): Promise<void> {
  const data = await submitContactMessage(req.body);
  res.status(201).json({
    success: true,
    data,
    message: 'Your message has been sent. Thank you for reaching out.',
  });
}

export async function listMessagesAdminHandler(req: Request, res: Response): Promise<void> {
  const { page, pageSize, skip, take } = getPagination(req, 20);
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : undefined;
  const unreadOnly = req.query.unread === 'true';

  const result = await listContactMessages({ search, status, unreadOnly, skip, take });
  res.json({
    success: true,
    data: result.items,
    unreadCount: result.unreadCount,
    pagination: buildPaginationMeta(page, pageSize, result.total),
  });
}

export async function getMessageAdminHandler(req: Request, res: Response): Promise<void> {
  const msg = await getContactMessage(String(req.params.id));
  res.json({ success: true, data: msg });
}

export async function updateMessageAdminHandler(req: Request, res: Response): Promise<void> {
  const msg = await updateContactMessage(
    String(req.params.id),
    req.body,
    req.adminUser!.sub,
    req.requestId,
  );
  res.json({ success: true, data: msg });
}

export async function deleteMessageAdminHandler(req: Request, res: Response): Promise<void> {
  await deleteContactMessage(String(req.params.id), req.adminUser!.sub, req.requestId);
  res.json({ success: true, data: null, message: 'Message deleted' });
}
