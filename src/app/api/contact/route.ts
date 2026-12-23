import { NextRequest } from 'next/server';
import {
  LeadDeliveryError,
  hasHoneypotValue,
  isRateLimited,
  jsonError,
  jsonSuccess,
  jsonValidationError,
  readIdempotencyKey,
  readLeadPayload,
  saveLead,
  validateLeadIdentity,
  validateOptionalStringField,
  validateStringField,
} from '@/lib/lead-utils';

export async function POST(request: NextRequest) {
  const source = '/api/contact';

  if (isRateLimited(request, source)) {
    return jsonError('Too many requests', 429, undefined, 'RATE_LIMITED');
  }

  const { payload, response } = await readLeadPayload(request);

  if (response) return response;
  if (!payload) return jsonError('Invalid request body', 400, undefined, 'BAD_REQUEST');

  if (hasHoneypotValue(payload)) {
    return jsonSuccess('Contact request received');
  }

  const errors = validateLeadIdentity(payload);

  validateStringField(payload, 'subject', 'Subject', 160, errors);
  validateStringField(payload, 'message', 'Message', 5000, errors);
  validateOptionalStringField(payload, 'preferredContact', 'Preferred contact', 20, errors);

  if (
    typeof payload.preferredContact === 'string' &&
    payload.preferredContact &&
    !['email', 'phone'].includes(payload.preferredContact)
  ) {
    errors.preferredContact = 'Preferred contact is invalid';
  }

  if (Object.keys(errors).length > 0) {
    return jsonValidationError(errors);
  }

  // Explicitly whitelist allowed fields — never spread untrusted request keys.
  const whitelistedLead = {
    leadType: 'Contact form',
    name: String(payload.name).trim(),
    email: String(payload.email).trim(),
    phone: String(payload.phone).trim(),
    subject: String(payload.subject).trim(),
    message: String(payload.message).trim(),
    ...(typeof payload.preferredContact === 'string' && payload.preferredContact
      ? { preferredContact: payload.preferredContact }
      : {}),
  };

  try {
    const idempotencyKey = readIdempotencyKey(request);
    const { leadId } = await saveLead(source, whitelistedLead, { idempotencyKey });
    return jsonSuccess('Contact request received', { leadId });
  } catch (error) {
    if (error instanceof LeadDeliveryError) {
      return jsonError(error.message, error.status, undefined, error.code);
    }
    return jsonError(
      'Could not process your request. Please call or WhatsApp the clinic directly.',
      500,
      undefined,
      'INTERNAL_ERROR'
    );
  }
}
