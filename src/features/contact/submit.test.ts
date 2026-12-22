import { describe, expect, it, vi } from 'vitest';
import { submitContact, validateContact } from './submit';

const good = { name: 'Ann', email: 'a@b.co', message: 'Hello there' };

describe('validateContact', () => {
  it('flags missing fields', () => {
    expect(validateContact({ ...good, name: ' ' })).toMatch(/name/i);
    expect(validateContact({ ...good, email: 'nope' })).toMatch(/email/i);
    expect(validateContact({ ...good, message: 'hi' })).toMatch(/message/i);
    expect(validateContact(good)).toBeNull();
  });
});

describe('submitContact', () => {
  it('does not call the network when the honeypot is filled', async () => {
    const f = vi.fn();
    const r = await submitContact({ ...good, botcheck: 'x' }, 'key', f as never);
    expect(r.ok).toBe(true);
    expect(f).not.toHaveBeenCalled();
  });
  it('errors without a key', async () => {
    expect((await submitContact(good, undefined)).ok).toBe(false);
  });
  it('posts and reports success or failure', async () => {
    const ok = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true }) });
    expect((await submitContact(good, 'k', ok as never)).ok).toBe(true);
    const bad = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ message: 'nope' }) });
    expect(await submitContact(good, 'k', bad as never)).toEqual({ ok: false, error: 'nope' });
    const boom = vi.fn().mockRejectedValue(new Error('x'));
    expect((await submitContact(good, 'k', boom as never)).ok).toBe(false);
  });
});
