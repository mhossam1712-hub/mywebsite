import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { appendFile, mkdir } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

export type LeadPayload = Record<string, unknown>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^\+?[0-9\s()./-]{7,24}$/;
const maxPayloadBytes = 100 * 1024;
const rateLimitWindowMs = 10 * 60 * 1000;
const rateLimitMaxRequests = 8;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();
const honeypotFields = ['website', 'url', 'company', 'fax', 'address2', 'honeypot', 'hp'];

export function requiredString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0;
}

function stringLength(value: unknown, maxLength: number) {
  return typeof value === 'string' && value.trim().length <= maxLength;
}

export function isJsonObject(value: unknown): value is LeadPayload {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function validatePhone(value: unknown) {
  if (!requiredString(value)) return false;

  const phone = String(value).trim();
  const digits = phone.replace(/\D/g, '');

  return phonePattern.test(phone) && digits.length >= 7 && digits.length <= 15;
}

export function validateDateString(value: unknown) {
  if (!requiredString(value) || !/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    return false;
  }

  const [year, month, day] = String(value).split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const today = new Date();
  const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date >= todayUtc
  );
}

export function validateTimeSlot(value: unknown, allowedSlots: readonly string[]) {
  return requiredString(value) && allowedSlots.includes(String(value));
}

export function validateStringField(
  payload: LeadPayload,
  field: string,
  label: string,
  maxLength: number,
  errors: Record<string, string>
) {
  if (!requiredString(payload[field])) {
    errors[field] = `${label} is required`;
  } else if (!stringLength(payload[field], maxLength)) {
    errors[field] = `${label} is too long`;
  }
}

export function validateOptionalStringField(
  payload: LeadPayload,
  field: string,
  label: string,
  maxLength: number,
  errors: Record<string, string>
) {
  if (payload[field] === undefined || payload[field] === null || payload[field] === '') return;

  if (typeof payload[field] !== 'string' || !stringLength(payload[field], maxLength)) {
    errors[field] = `${label} is too long`;
  }
}

export function validateLeadIdentity(payload: LeadPayload) {
  const errors: Record<string, string> = {};

  validateStringField(payload, 'name', 'Name', 120, errors);
  if (!requiredString(payload.phone)) {
    errors.phone = 'Phone is required';
  } else if (!validatePhone(payload.phone)) {
    errors.phone = 'Phone is invalid';
  }
  if (!requiredString(payload.email)) {
    errors.email = 'Email is required';
  } else if (!emailPattern.test(String(payload.email))) {
    errors.email = 'Email is invalid';
  } else if (!stringLength(payload.email, 180)) {
    errors.email = 'Email is too long';
  }

  return errors;
}

function clientKey(request: NextRequest, source: string) {
  const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = request.headers.get('x-real-ip')?.trim();
  const sessionHint = request.cookies.get('abdalla_lead_session')?.value;
  const userAgent = request.headers.get('user-agent') ?? 'unknown';

  return `${source}:${forwardedFor || realIp || sessionHint || userAgent}`;
}

export function isRateLimited(request: NextRequest, source: string) {
  const now = Date.now();
  const key = clientKey(request, source);
  const current = rateLimitStore.get(key);

  for (const [storedKey, bucket] of rateLimitStore) {
    if (bucket.resetAt <= now) rateLimitStore.delete(storedKey);
  }

  if (!current || current.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + rateLimitWindowMs });
    return false;
  }

  current.count += 1;
  return current.count > rateLimitMaxRequests;
}

export async function readLeadPayload(request: NextRequest) {
  const contentLength = request.headers.get('content-length');

  if (contentLength && Number(contentLength) > maxPayloadBytes) {
    return {
      payload: null,
      response: jsonError('Payload too large', 413),
    };
  }

  let body: string;

  try {
    body = await request.text();
  } catch {
    return {
      payload: null,
      response: jsonError('Could not read request body', 400),
    };
  }

  if (Buffer.byteLength(body, 'utf8') > maxPayloadBytes) {
    return {
      payload: null,
      response: jsonError('Payload too large', 413),
    };
  }

  try {
    const parsed = JSON.parse(body) as unknown;

    if (!isJsonObject(parsed)) {
      return {
        payload: null,
        response: jsonError('Invalid request body', 400),
      };
    }

    return {
      payload: parsed,
      response: null,
    };
  } catch {
    return {
      payload: null,
      response: jsonError('Invalid JSON', 400),
    };
  }
}

export function hasHoneypotValue(payload: LeadPayload) {
  return honeypotFields.some((field) => requiredString(payload[field]));
}

const IDEMPOTENCY_KEY_PATTERN = /^[a-zA-Z0-9_-]{12,64}$/;
const DEDUP_TTL_MS = 15 * 60 * 1000;
const recentDeliveredLeads = new Map<
  string,
  { leadId: string; submittedAt: string; expiresAt: number }
>();

export type LeadErrorCode =
  | 'BAD_REQUEST'
  | 'PAYLOAD_TOO_LARGE'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'SERVICE_UNAVAILABLE'
  | 'DELIVERY_FAILED'
  | 'INTERNAL_ERROR';

export function readIdempotencyKey(request: NextRequest): string | undefined {
  const raw = request.headers.get('x-idempotency-key')?.trim();
  if (!raw || !IDEMPOTENCY_KEY_PATTERN.test(raw)) {
    return undefined;
  }
  return raw;
}

export class LeadDeliveryError extends Error {
  readonly status: number;
  readonly code: LeadErrorCode;

  constructor(message: string, status = 502, code: LeadErrorCode = 'DELIVERY_FAILED') {
    super(message);
    this.name = 'LeadDeliveryError';
    this.status = status;
    this.code = code;
  }
}

export interface SaveLeadOptions {
  idempotencyKey?: string;
  webhookUrl?: string;
  webhookSecret?: string;
  requireDurableWebhook?: boolean;
  maxAttempts?: number;
  baseBackoffMs?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === 'production' ||
    process.env.VERCEL === '1' ||
    process.env.VERCEL === 'true'
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function pruneDedupCache(now: number) {
  for (const [key, entry] of recentDeliveredLeads) {
    if (entry.expiresAt <= now) {
      recentDeliveredLeads.delete(key);
    }
  }
}

async function verifyWebhookAcceptance(response: Response): Promise<{ accepted: boolean; reason?: string; retryable: boolean }> {
  if (!response.ok) {
    const retryable = response.status >= 500 || response.status === 429;
    return {
      accepted: false,
      reason: `Webhook returned HTTP ${response.status}`,
      retryable,
    };
  }

  // Catch 2xx responses carrying an explicit application-level failure body.
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      const body = (await response.json()) as Record<string, unknown> | null;
      if (body && typeof body === 'object') {
        if (body.ok === false || body.success === false) {
          return {
            accepted: false,
            reason: 'Webhook returned 2xx with application-level failure',
            retryable: false,
          };
        }
      }
    } catch {
      // Non-parseable JSON on 2xx — treat as delivery uncertainty rather than silent drop.
      return {
        accepted: false,
        reason: 'Webhook returned invalid JSON body',
        retryable: true,
      };
    }
  }

  return { accepted: true, retryable: false };
}

async function forwardLeadWithRetry(
  lead: LeadPayload,
  leadId: string,
  source: string,
  options: {
    webhookUrl: string;
    webhookSecret?: string;
    maxAttempts: number;
    baseBackoffMs: number;
    timeoutMs: number;
    fetchImpl: typeof fetch;
  }
): Promise<void> {
  const { webhookUrl, webhookSecret, maxAttempts, baseBackoffMs, timeoutMs, fetchImpl } = options;
  let lastError = 'Lead delivery failed';

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Idempotency-Key': leadId,
        'X-Lead-Source': source,
      };
      if (webhookSecret) {
        headers.Authorization = `Bearer ${webhookSecret}`;
      }

      const response = await fetchImpl(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(lead),
        signal: AbortSignal.timeout(timeoutMs),
      });

      const verdict = await verifyWebhookAcceptance(response);
      if (verdict.accepted) {
        return;
      }

      lastError = verdict.reason ?? lastError;
      if (!verdict.retryable) {
        break;
      }
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'Network error';
    }

    if (attempt < maxAttempts) {
      await sleep(baseBackoffMs * 2 ** (attempt - 1));
    }
  }

  console.error('Clinic lead delivery failed:', {
    leadId,
    source,
    reason: lastError,
  });

  throw new LeadDeliveryError(
    'We could not deliver your request right now. Please call or message the clinic on WhatsApp directly.',
    502,
    'DELIVERY_FAILED'
  );
}

/**
 * Persists/forwards a whitelisted lead payload durably.
 * - Worst-case server retry budget defaults to 2 attempts × 5s + 400ms backoff (~10.4s),
 *   strictly bounded below the 15s browser client timeout so UI state matches durable outcome.
 * - Honors a validated client-supplied X-Idempotency-Key across user retries and deduplicates
 *   repeated deliveries of the same submission key.
 * - System metadata (id, source, submittedAt) is always written last and cannot be overwritten.
 * - Never logs patient PII or health details.
 */
export async function saveLead(
  source: string,
  whitelistedPayload: LeadPayload,
  options: SaveLeadOptions = {}
): Promise<{ leadId: string; submittedAt: string; deduplicated?: boolean }> {
  const now = Date.now();
  pruneDedupCache(now);

  const validClientKey =
    options.idempotencyKey && IDEMPOTENCY_KEY_PATTERN.test(options.idempotencyKey)
      ? options.idempotencyKey
      : undefined;
  const dedupKey = validClientKey ? `${source}:${validClientKey}` : undefined;

  if (dedupKey) {
    const existing = recentDeliveredLeads.get(dedupKey);
    if (existing && existing.expiresAt > now) {
      return {
        leadId: existing.leadId,
        submittedAt: existing.submittedAt,
        deduplicated: true,
      };
    }
  }

  const leadId = validClientKey ?? randomUUID();
  const submittedAt = new Date().toISOString();

  // Strip any system keys defensively and assign server-generated metadata last.
  const sanitized: LeadPayload = {};
  for (const [key, value] of Object.entries(whitelistedPayload)) {
    if (key === 'id' || key === 'source' || key === 'submittedAt') continue;
    if (value !== undefined) {
      sanitized[key] = value;
    }
  }

  const lead: LeadPayload = {
    ...sanitized,
    id: leadId,
    source,
    submittedAt,
  };

  const webhookUrl = (options.webhookUrl ?? process.env.LEADS_WEBHOOK_URL ?? '').trim();
  const webhookSecret = (options.webhookSecret ?? process.env.LEADS_WEBHOOK_SECRET ?? '').trim() || undefined;
  const requireDurableWebhook = options.requireDurableWebhook ?? isProductionRuntime();

  if (webhookUrl) {
    await forwardLeadWithRetry(lead, leadId, source, {
      webhookUrl,
      webhookSecret,
      maxAttempts: options.maxAttempts ?? 2,
      baseBackoffMs: options.baseBackoffMs ?? 400,
      timeoutMs: options.timeoutMs ?? 5000,
      fetchImpl: options.fetchImpl ?? fetch,
    });

    if (dedupKey) {
      recentDeliveredLeads.set(dedupKey, {
        leadId,
        submittedAt,
        expiresAt: now + DEDUP_TTL_MS,
      });
    }

    console.info('Clinic lead delivered:', {
      leadId,
      source,
      submittedAt,
      delivery: 'webhook',
    });

    return { leadId, submittedAt };
  }

  if (requireDurableWebhook) {
    console.error('Clinic lead rejected — LEADS_WEBHOOK_URL is not configured in production:', {
      leadId,
      source,
      submittedAt,
    });
    throw new LeadDeliveryError(
      'Online intake is temporarily unavailable. Please call or message the clinic on WhatsApp directly.',
      503,
      'SERVICE_UNAVAILABLE'
    );
  }

  // Local non-production development fallback only.
  const leadDirectory = process.env.LEADS_FILE_DIR || path.join(process.cwd(), 'data');
  const leadFile = path.join(leadDirectory, 'leads.jsonl');

  await mkdir(leadDirectory, { recursive: true });
  await appendFile(leadFile, `${JSON.stringify(lead)}\n`, 'utf8');

  if (dedupKey) {
    recentDeliveredLeads.set(dedupKey, {
      leadId,
      submittedAt,
      expiresAt: now + DEDUP_TTL_MS,
    });
  }

  console.info('Clinic lead stored locally (dev only):', {
    leadId,
    source,
    submittedAt,
    delivery: 'local-dev-file',
  });

  return { leadId, submittedAt };
}

export function jsonSuccess(message = 'Request received', extra?: Record<string, unknown>) {
  return NextResponse.json({ success: true, message, ...(extra ?? {}) });
}

export function jsonError(
  error: string,
  status = 400,
  errors?: Record<string, string>,
  code?: LeadErrorCode
) {
  return NextResponse.json(
    {
      success: false,
      error,
      ...(code ? { code } : {}),
      ...(errors ? { errors } : {}),
    },
    { status }
  );
}

export function jsonValidationError(errors: Record<string, string>) {
  return jsonError('Validation failed', 400, errors, 'VALIDATION_ERROR');
}
