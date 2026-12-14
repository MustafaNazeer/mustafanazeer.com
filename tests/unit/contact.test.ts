import { describe, it, expect, vi } from 'vitest';
import { handleContact, validate, type ContactEnv } from '../../worker/contact';

const env = (send = vi.fn().mockResolvedValue({})): ContactEnv & { EMAIL: { send: typeof send } } => ({
  EMAIL: { send },
  TURNSTILE_SECRET: 'secret',
  CONTACT_TO: 'to@example.com',
  CONTACT_FROM: 'contact@example.com',
});
const post = (body: unknown) =>
  new Request('https://x/api/contact', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) });
const verifier = (success: boolean) => vi.fn().mockResolvedValue(new Response(JSON.stringify({ success })));
const good = { name: 'Ada', email: 'ada@example.com', message: 'Hello there', token: 't' };

describe('validate', () => {
  it('accepts and trims good input', () => {
    expect(validate({ name: ' Ada ', email: 'ada@example.com', message: ' hi ' })).toEqual({
      name: 'Ada', email: 'ada@example.com', message: 'hi',
    });
  });
  it('rejects missing or bad fields', () => {
    expect(validate({ email: 'a@b.co', message: 'x' })).toMatch(/name/);
    expect(validate({ name: 'A', email: 'nope', message: 'x' })).toMatch(/email/);
    expect(validate({ name: 'A', email: 'a@b.co', message: '  ' })).toMatch(/message/);
    expect(validate({ name: 'A', email: 'a@b.co', message: 'x'.repeat(5001) })).toMatch(/5000/);
  });
  it('strips line breaks from the name so headers cannot be forged', () => {
    expect(validate({ name: 'A\r\nBcc: x@y.z', email: 'a@b.co', message: 'x' })).toMatchObject({ name: 'A Bcc: x@y.z' });
  });
});

describe('handleContact', () => {
  it('sends the email when the spam check passes', async () => {
    const e = env();
    const res = await handleContact(post(good), e, verifier(true));
    expect(res.status).toBe(200);
    expect(e.EMAIL.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'to@example.com', replyTo: 'ada@example.com', subject: 'Website message from Ada' }),
    );
  });
  it('refuses when the spam check fails', async () => {
    const e = env();
    const res = await handleContact(post(good), e, verifier(false));
    expect(res.status).toBe(403);
    expect(e.EMAIL.send).not.toHaveBeenCalled();
  });
  it('refuses without a token, without calling the checker', async () => {
    const f = verifier(true);
    const res = await handleContact(post({ ...good, token: '' }), env(), f);
    expect(res.status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });
  it('quietly drops bot submissions that fill the hidden field', async () => {
    const e = env();
    const res = await handleContact(post({ ...good, website: 'spam.com' }), e, verifier(true));
    expect(res.status).toBe(200);
    expect(e.EMAIL.send).not.toHaveBeenCalled();
  });
  it('rejects bad JSON, invalid fields and non POST requests', async () => {
    expect((await handleContact(post('{'), env(), verifier(true))).status).toBe(400);
    expect((await handleContact(post({ ...good, email: 'x' }), env(), verifier(true))).status).toBe(400);
    expect((await handleContact(new Request('https://x/api/contact'), env(), verifier(true))).status).toBe(405);
  });
  it('reports a send failure', async () => {
    const res = await handleContact(post(good), env(vi.fn().mockRejectedValue(new Error('x'))), verifier(true));
    expect(res.status).toBe(502);
  });
});
