import { boundedFetchJson } from '../../shared/boundedFetch.ts';

/**
 * One Upstash REST command, bounded: 3 s, 64 KB unless the caller sets a larger cap, no redirect.
 * A JSON answer that is non-2xx, empty or carries an error throws the caller's own failure. The body is
 * parsed before the status is read, so a non-JSON error page throws a SyntaxError, and one over the cap
 * throws network-response-limit, instead of that failure. Either way the command is refused.
 */
export async function upstashCommand(
  request: typeof fetch, url: string, token: string,
  command: readonly unknown[], failure: (status: number) => Error, maxBytes = 64 * 1024,
): Promise<unknown> {
  let answer: { status: number; value: unknown };
  try {
    answer = await boundedFetchJson(request, url, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(command),
    }, { timeoutMs: 3000, maxBytes });
  } catch (error) {
    // Only a fixed reason: a parse error's message quotes the body, a network error's names the host.
    const reason = error instanceof Error ? (/^[a-z-]+$/.test(error.message) ? error.message : error.name) : 'unknown';
    console.error('[luvani] upstash refused', { reason });
    throw error;
  }
  const { status, value } = answer;
  const body = value as { result?: unknown; error?: unknown } | null;
  if (status < 200 || status >= 300 || !body || body.error) {
    // Upstash's own words (a spent quota, a wrong token) cut before any quoted key or argument (F1618).
    const error = typeof body?.error === 'string' ? body.error.split(/["'`]/)[0]!.slice(0, 120) : undefined;
    console.error('[luvani] upstash refused', error === undefined ? { status } : { status, error });
    throw failure(status);
  }
  return body.result;
}
