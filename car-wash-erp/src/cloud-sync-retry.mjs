const TRANSIENT_POSTGRES_CODES = new Set([
  '57014', // statement timeout
  '55P03', // lock not available
  '40P01', // deadlock detected
  '40001', // serialization failure
  '08000',
  '08003',
  '08006',
  'ECONNRESET',
  'ETIMEDOUT',
  'ECONNREFUSED'
]);

export function isTransientCloudError(error) {
  const code = String(error?.code || error?.status || '');
  const message = String(error?.message || error || '');
  return TRANSIENT_POSTGRES_CODES.has(code)
    || /statement timeout|lock timeout|deadlock|serialization failure|connection reset|connection closed|socket hang up|network error|fetch failed|timed out/i.test(message);
}

/**
 * Retries only transient transport/database failures. Callers must reuse the
 * same idempotency key / stable record IDs for every attempt.
 *
 * Supabase normally resolves RPC errors as { data, error }; network adapters
 * may also reject. Both paths are handled without retrying validation/RLS
 * errors or changing the submitted payload.
 */
export async function retryTransientRpc(request, options = {}) {
  if (typeof request !== 'function') throw new TypeError('An RPC request callback is required.');
  const attempts = Math.max(1, Math.min(4, Math.trunc(Number(options.attempts) || 3)));
  const baseDelayMs = Math.max(0, Math.min(5000, Number(options.baseDelayMs) || 450));
  const sleep = typeof options.sleep === 'function'
    ? options.sleep
    : milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await request();
      if (!response?.error || !isTransientCloudError(response.error) || attempt === attempts - 1) {
        return response;
      }
    } catch (error) {
      if (!isTransientCloudError(error) || attempt === attempts - 1) throw error;
    }
    await sleep(baseDelayMs * (attempt + 1));
  }
  return null;
}
