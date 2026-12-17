import { beforeEach, describe, expect, it, vi } from 'vitest';

const { sendMailMock, createTransportMock, prismaCreateMock, warnMock, mockEnv } = vi.hoisted(
  () => ({
    sendMailMock: vi.fn(),
    createTransportMock: vi.fn(),
    prismaCreateMock: vi.fn(),
    warnMock: vi.fn(),
    mockEnv: {
      SMTP_HOST: 'smtp.example.com',
      SMTP_PORT: 587,
      SMTP_SECURE: false,
      SMTP_USER: 'smtp-user',
      SMTP_PASSWORD: 'smtp-password',
      SMTP_FROM: 'Portfolio <noreply@example.com>',
      CONTACT_NOTIFICATION_EMAIL: 'owner@example.com' as string | undefined,
      smtpConfigured: true,
    },
  }),
);

vi.mock('nodemailer', () => ({
  default: { createTransport: createTransportMock.mockReturnValue({ sendMail: sendMailMock }) },
}));

vi.mock('../src/config/env.js', () => ({ env: mockEnv }));
vi.mock('../src/lib/logger.js', () => ({ logger: { warn: warnMock } }));
vi.mock('../src/lib/prisma.js', () => ({
  prisma: { contactMessage: { create: prismaCreateMock } },
}));

import { submitContactMessage } from '../src/modules/contact/contact.service.js';

const sample = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  subject: 'Collaboration',
  message: 'Would love to discuss an engineering role.',
};

describe('contact notification mail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEnv.smtpConfigured = true;
    mockEnv.SMTP_FROM = 'Portfolio <noreply@example.com>';
    mockEnv.CONTACT_NOTIFICATION_EMAIL = 'owner@example.com';
    prismaCreateMock.mockResolvedValue({
      id: 'msg-1',
      createdAt: new Date('2026-01-01T00:00:00Z'),
    });
    sendMailMock.mockResolvedValue({ messageId: '1' });
  });

  it('sends notification mail with SMTP_FROM and replyTo', async () => {
    await submitContactMessage(sample);
    await Promise.resolve();

    expect(createTransportMock).toHaveBeenCalledWith({
      host: 'smtp.example.com',
      port: 587,
      secure: false,
      auth: { user: 'smtp-user', pass: 'smtp-password' },
    });
    expect(sendMailMock).toHaveBeenCalledWith({
      from: 'Portfolio <noreply@example.com>',
      to: 'owner@example.com',
      replyTo: { name: 'Ada Lovelace', address: 'ada@example.com' },
      subject: '[Portfolio Contact] Collaboration',
      text: 'From: Ada Lovelace <ada@example.com>\nSubject: Collaboration\n\nWould love to discuss an engineering role.',
    });
  });

  it('keeps contact submission successful if mail delivery fails', async () => {
    sendMailMock.mockRejectedValueOnce(new Error('SMTP down'));

    const res = await submitContactMessage(sample);
    await vi.waitFor(() => expect(warnMock).toHaveBeenCalledTimes(1));

    expect(res.id).toBe('msg-1');
  });

  it('warns and skips sending when SMTP is not configured', async () => {
    mockEnv.smtpConfigured = false;

    await submitContactMessage(sample);

    expect(createTransportMock).not.toHaveBeenCalled();
    expect(warnMock).toHaveBeenCalledTimes(1);
  });
});
