import { profile } from '../src/data/profile';
import { introFields, introReply } from '../src/lib/intro';

/** GET /api/me: the home intro as three plain lines, exactly the reply the hero shows for `curl mustafanazeer.com/api/me`. */
export function handleMe(request: Request): Response {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed\n', { status: 405, headers: { allow: 'GET, HEAD' } });
  }
  return new Response(`${introReply(introFields(profile.intro)).join('\n')}\n`, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': 'public, max-age=300',
    },
  });
}
