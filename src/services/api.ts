import type { ApiResponse } from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '/api';
// Strictly greater than the server's worst-case retry budget (2 × 5s + 400ms = 10.4s)
// so the browser does not prematurely abort while a server retry is still in flight.
const REQUEST_TIMEOUT_MS = 15000;

function apiUrl(path: string) {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

async function postApi<T>(
  url: string,
  data: unknown,
  options?: { idempotencyKey?: string }
): Promise<ApiResponse<T>> {
  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (options?.idempotencyKey) {
      headers['X-Idempotency-Key'] = options.idempotencyKey;
    }

    const response = await fetch(apiUrl(url), {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
      signal: controller.signal,
    });

    const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;

    if (body && typeof body.success === 'boolean') {
      return body;
    }

    return {
      success: response.ok,
      code: response.ok ? undefined : response.status === 429 ? 'RATE_LIMITED' : 'DELIVERY_FAILED',
      error: response.ok ? undefined : 'Request failed',
    };
  } catch (error) {
    const isTimeout = error instanceof DOMException && error.name === 'AbortError';
    return {
      success: false,
      code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
      error: isTimeout
        ? 'Request timed out'
        : error instanceof Error ? error.message : 'Unknown error occurred',
    };
  } finally {
    globalThis.clearTimeout(timeout);
  }
}

export const contactService = {
  sendContactForm: (data: unknown, idempotencyKey?: string) =>
    postApi('/contact', data, { idempotencyKey }),
};
