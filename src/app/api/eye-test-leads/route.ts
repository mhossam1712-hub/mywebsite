import { NextRequest } from 'next/server';
import {
  LeadDeliveryError,
  hasHoneypotValue,
  isRateLimited,
  jsonError,
  jsonSuccess,
  jsonValidationError,
  readLeadPayload,
  saveLead,
  validateLeadIdentity,
  validateOptionalStringField,
} from '@/lib/lead-utils';

const OPTIONAL_STRING_FIELDS = [
  ['locale', 'Locale', 5],
  ['summary', 'Summary', 2000],
  ['colorResultCategory', 'Color result category', 40],
  ['deficiencyPattern', 'Deficiency pattern', 120],
  ['amslerEye', 'Amsler eye', 20],
  ['amslerInterpretation', 'Amsler interpretation', 2000],
  ['contrast', 'Contrast', 20],
  ['contrastInterpretation', 'Contrast interpretation', 2000],
  ['symptomsInterpretation', 'Symptoms interpretation', 2000],
] as const;

const SCORE_FIELDS = [
  'colorScore',
  'totalIshiharaScore',
  'amslerScore',
  'contrastScore',
  'symptomRiskScore',
] as const;

const ARRAY_FIELDS = ['amslerFindings', 'symptoms'] as const;

export async function POST(request: NextRequest) {
  const source = '/api/eye-test-leads';

  if (isRateLimited(request, source)) {
    return jsonError('Too many requests', 429);
  }

  const { payload, response } = await readLeadPayload(request);

  if (response) return response;
  if (!payload) return jsonError('Invalid request body', 400);

  if (hasHoneypotValue(payload)) {
    return jsonSuccess('Eye test lead received');
  }

  const errors = validateLeadIdentity(payload);

  for (const [field, label, maxLen] of OPTIONAL_STRING_FIELDS) {
    validateOptionalStringField(payload, field, label, maxLen, errors);
  }

  if (typeof payload.locale === 'string' && payload.locale && !['en', 'ar'].includes(payload.locale)) {
    errors.locale = 'Locale is invalid';
  }

  for (const field of SCORE_FIELDS) {
    if (
      payload[field] !== undefined &&
      (typeof payload[field] !== 'number' || !Number.isFinite(payload[field]) || payload[field] < 0 || payload[field] > 100)
    ) {
      errors[field] = `${field} is invalid`;
    }
  }

  for (const field of ARRAY_FIELDS) {
    if (
      payload[field] !== undefined &&
      (!Array.isArray(payload[field]) ||
        payload[field].length > 20 ||
        !payload[field].every((item) => typeof item === 'string' && item.length <= 80))
    ) {
      errors[field] = `${field} is invalid`;
    }
  }

  if (
    payload.ishiharaAnswers !== undefined &&
    (typeof payload.ishiharaAnswers !== 'object' ||
      payload.ishiharaAnswers === null ||
      Array.isArray(payload.ishiharaAnswers) ||
      Object.keys(payload.ishiharaAnswers).length > 40 ||
      !Object.entries(payload.ishiharaAnswers as Record<string, unknown>).every(
        ([k, v]) => k.length <= 20 && (typeof v === 'string' || typeof v === 'number') && String(v).length <= 20
      ))
  ) {
    errors.ishiharaAnswers = 'Ishihara answers are invalid';
  }

  if (Object.keys(errors).length > 0) {
    return jsonValidationError(errors);
  }

  // Explicitly whitelist every field — never spread untrusted request keys.
  const whitelistedLead: Record<string, unknown> = {
    leadType: 'Interactive eye test',
    name: String(payload.name).trim(),
    email: String(payload.email).trim(),
    phone: String(payload.phone).trim(),
  };

  for (const [field] of OPTIONAL_STRING_FIELDS) {
    if (typeof payload[field] === 'string' && payload[field].trim()) {
      whitelistedLead[field] = payload[field].trim();
    }
  }

  for (const field of SCORE_FIELDS) {
    if (typeof payload[field] === 'number') {
      whitelistedLead[field] = payload[field];
    }
  }

  for (const field of ARRAY_FIELDS) {
    if (Array.isArray(payload[field])) {
      whitelistedLead[field] = (payload[field] as string[]).map((item) => item.trim());
    }
  }

  if (payload.ishiharaAnswers && typeof payload.ishiharaAnswers === 'object') {
    whitelistedLead.ishiharaAnswers = Object.fromEntries(
      Object.entries(payload.ishiharaAnswers as Record<string, string | number>).map(([k, v]) => [k, String(v)])
    );
  }

  try {
    const { leadId } = await saveLead(source, whitelistedLead);
    return jsonSuccess('Eye test lead received', { leadId });
  } catch (error) {
    if (error instanceof LeadDeliveryError) {
      return jsonError(error.message, error.status);
    }
    return jsonError('Could not save your screening details. Please call or WhatsApp the clinic directly.', 500);
  }
}
