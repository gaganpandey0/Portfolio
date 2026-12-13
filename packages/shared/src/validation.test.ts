import { describe, expect, it } from 'vitest';
import {
  analyticsEventSchema,
  contactSubmitSchema,
  isSafeUrl,
  sanitizeCsvCell,
} from './validation.js';

describe('shared validation helpers', () => {
  it('allows safe URLs and rejects javascript/data protocols', () => {
    expect(isSafeUrl('https://github.com/gaganpandey0')).toBe(true);
    expect(isSafeUrl('mailto:gaganpandey003@gmail.com')).toBe(true);
    expect(isSafeUrl('/projects/happy-home')).toBe(true);
    expect(isSafeUrl('//evil.com')).toBe(false);
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
  });

  it('neutralizes spreadsheet formula injection in CSV export cells', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(sanitizeCsvCell('+1+2')).toBe('"\'+1+2"');
    expect(sanitizeCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(sanitizeCsvCell('normal text')).toBe('"normal text"');
  });

  it('rejects contact submission when honeypot is filled', () => {
    const res = contactSubmitSchema.safeParse({
      name: 'Recruiter',
      email: 'hr@example.com',
      subject: 'Hello',
      message: 'Let us talk about a backend engineering role.',
      website: 'https://spam.example',
    });
    expect(res.success).toBe(false);
  });

  it('validates event metadata per allowlisted event type', () => {
    const valid = analyticsEventSchema.safeParse({
      clientEventId: '11111111-1111-4111-8111-111111111111',
      eventType: 'PROJECT_VIEW',
      pagePath: '/projects/happy-home',
      metadata: { slug: 'happy-home' },
    });
    expect(valid.success).toBe(true);

    const invalid = analyticsEventSchema.safeParse({
      clientEventId: '11111111-1111-4111-8111-111111111111',
      eventType: 'PROJECT_VIEW',
      pagePath: '/projects/happy-home',
      metadata: { unknownSecret: 'leaked' },
    });
    expect(invalid.success).toBe(false); // metadata is an allowlist at the analytics boundary
  });
});
