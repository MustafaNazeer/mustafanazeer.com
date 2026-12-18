import { handleContact, type ContactEnv } from './contact';
import { handleMe } from './me';

type Env = ContactEnv & { ASSETS: { fetch(request: Request): Promise<Response> } };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/contact') return handleContact(request, env);
    if (url.pathname === '/api/me') return handleMe(request);
    return env.ASSETS.fetch(request);
  },
};
