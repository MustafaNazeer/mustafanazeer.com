/** Sends the contact form through /api/contact, with a Turnstile token loaded on first use. */

type Turnstile = {
  render(el: HTMLElement, opts: Record<string, unknown>): string;
  reset(id?: string): void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
    onTurnstileLoad?: () => void;
  }
}

export function initContact(): void {
  const form = document.getElementById('contact-form') as HTMLFormElement | null;
  if (!form) return;
  const status = form.querySelector<HTMLElement>('.status')!;
  const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const box = form.querySelector<HTMLElement>('.turnstile')!;
  let token = '';
  let widget: string | undefined;
  let loading: Promise<void> | null = null;

  function load(): Promise<void> {
    loading ??= new Promise<void>((resolve) => {
      window.onTurnstileLoad = () => {
        widget = window.turnstile!.render(box, {
          sitekey: form!.dataset.sitekey,
          appearance: 'interaction-only',
          callback: (t: string) => (token = t),
          'expired-callback': () => (token = ''),
          'error-callback': () => (token = ''),
        });
        resolve();
      };
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad&render=explicit';
      s.async = true;
      document.head.appendChild(s);
    });
    return loading;
  }

  // A finished message (an error or the sent note) goes away on its own after this long.
  const MESSAGE_MS = 10_000;
  let hide: ReturnType<typeof setTimeout> | undefined;

  function say(text: string, error = false, stay = false) {
    clearTimeout(hide);
    status.textContent = text;
    status.classList.toggle('error', error);
    if (text && !stay) hide = setTimeout(() => say(''), MESSAGE_MS);
  }

  async function waitForToken(ms: number) {
    const end = Date.now() + ms;
    while (!token && Date.now() < end) await new Promise((r) => setTimeout(r, 200));
    return token;
  }

  form.addEventListener('focusin', () => void load());
  // Typing means they have seen the error and are fixing it.
  form.addEventListener('input', () => {
    if (status.classList.contains('error')) say('');
  });

  // Closing the window clears any message under the form, so it is gone next time it opens.
  const win = form.closest<HTMLElement>('.win');
  if (win) {
    let wasOpen = win.classList.contains('open');
    new MutationObserver(() => {
      const open = win.classList.contains('open');
      if (wasOpen && !open) say('');
      wasOpen = open;
    }).observe(win, { attributes: true, attributeFilter: ['class'] });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (!data.name?.trim() || !data.email?.trim() || !data.message?.trim()) {
      say('Please fill in your name, email and message.', true);
      return;
    }
    if (!form.querySelector<HTMLInputElement>('input[name=email]')!.checkValidity()) {
      say('Please enter a valid email address.', true);
      return;
    }
    button.disabled = true;
    say('Sending...', false, true);
    try {
      await load();
      const t = await waitForToken(15000);
      if (!t) {
        say('The spam check did not finish. Please try again.', true);
        return;
      }
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...data, token: t }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && body.ok) {
        form.reset();
        say('Thanks, your message was sent. I will get back to you soon.');
      } else {
        say(body.error ?? 'Something went wrong. Please email me directly.', true);
      }
    } catch {
      say('Something went wrong. Please email me directly.', true);
    } finally {
      // A token works once, so get a fresh one for any next message.
      token = '';
      if (widget !== undefined) window.turnstile?.reset(widget);
      button.disabled = false;
    }
  });
}
