/** Handles the contact form: checks the spam token, validates the fields, and emails the message. */

export type SendEmail = {
  send(message: {
    to: string;
    from: { email: string; name: string };
    replyTo: string;
    subject: string;
    text: string;
  }): Promise<unknown>;
};

export type ContactEnv = {
  EMAIL: SendEmail;
  TURNSTILE_SECRET: string;
  CONTACT_TO: string;
  CONTACT_FROM: string;
};

export type Fields = { name: string; email: string; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const LIMITS = { name: 100, email: 200, message: 5000 };

/** Returns the cleaned fields, or a message saying what is wrong. */
export function validate(input: Record<string, unknown>): Fields | string {
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  // Line breaks never belong in a name or address; they would only be used to forge headers.
  const name = str(input.name).replace(/[\r\n]+/g, ' ');
  const email = str(input.email).replace(/[\r\n]+/g, '');
  const message = str(input.message);
  if (!name) return 'Please enter your name.';
  if (name.length > LIMITS.name) return 'That name is too long.';
  if (!EMAIL_RE.test(email) || email.length > LIMITS.email) return 'Please enter a valid email address.';
  if (!message) return 'Please write a message.';
  if (message.length > LIMITS.message) return `Please keep the message under ${LIMITS.message} characters.`;
  return { name, email, message };
}

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export async function handleContact(request: Request, env: ContactEnv, fetchFn: typeof fetch = fetch): Promise<Response> {
  if (request.method !== 'POST') return json(405, { ok: false, error: 'Method not allowed.' });

  let input: Record<string, unknown>;
  try {
    input = (await request.json()) as Record<string, unknown>;
  } catch {
    return json(400, { ok: false, error: 'Bad request.' });
  }

  // Bots fill every field; people never see this one.
  if (typeof input.website === 'string' && input.website.trim() !== '') return json(200, { ok: true });

  const fields = validate(input);
  if (typeof fields === 'string') return json(400, { ok: false, error: fields });

  const token = typeof input.token === 'string' ? input.token : '';
  if (!token) return json(400, { ok: false, error: 'The spam check did not finish. Please try again.' });
  const verify = await fetchFn('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      secret: env.TURNSTILE_SECRET,
      response: token,
      remoteip: request.headers.get('cf-connecting-ip') ?? undefined,
    }),
  });
  const result = (await verify.json().catch(() => ({}))) as { success?: boolean };
  if (!result.success) return json(403, { ok: false, error: 'The spam check failed. Please refresh and try again.' });

  try {
    await env.EMAIL.send({
      to: env.CONTACT_TO,
      from: { email: env.CONTACT_FROM, name: 'mustafanazeer.com' },
      replyTo: fields.email,
      subject: `Website message from ${fields.name}`,
      text: `From: ${fields.name} <${fields.email}>\n\n${fields.message}\n`,
    });
  } catch (e) {
    console.error('contact send failed', e);
    return json(502, { ok: false, error: 'The message could not be sent. Please email me directly.' });
  }
  return json(200, { ok: true });
}
