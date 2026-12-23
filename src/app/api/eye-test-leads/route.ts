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
  ['nearLeftScoreText', 'Near left score text', 80],
  ['nearRightScoreText', 'Near right score text', 80],
  ['nearInterpretation', 'Near interpretation', 2000],
] as const;

const SCORE_FIELDS = [
  'colorScore',
  'totalIshiharaScore',
  'amslerScore',
  'contrastScore',
  'symptomRiskScore',
  'nearLeftScore',
  'nearRightScore',
] as const;

const NEAR_CATEGORY_FIELDS = ['nearLeftCategory', 'nearRightCategory'] as const;
const VALID_NEAR_CATEGORIES = new Set(['good', 'mild', 'poor']);

const BOOLEAN_FIELDS = ['symptomsReviewed', 'allTestsCompleted'] as const;
const ARRAY_FIELDS = ['amslerFindings', 'symptoms'] as const;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function validateLineLetterMap(value: unknown): Record<string, string[]> | null {
  if (!isPlainObject(value)) return null;
  const entries = Object.entries(value);
  if (entries.length > 20) return null;

  const clean: Record<string, string[]> = {};
  for (const [lineKey, letters] of entries) {
    if (lineKey.length > 12 || !Array.isArray(letters) || letters.length > 20) {
      return null;
    }
    const cleanLetters: string[] = [];
    for (const letter of letters) {
      if (typeof letter !== 'string' || letter.length === 0 || letter.length > 8) {
        return null;
      }
      cleanLetters.push(letter);
    }
    clean[lineKey] = cleanLetters;
  }

  return clean;
}

function validateNearAnswers(
  value: unknown
): { left: Record<string, string[]>; right: Record<string, string[]> } | null {
  if (!isPlainObject(value)) return null;
  const left = validateLineLetterMap(value.left);
  const right = validateLineLetterMap(value.right);
  if (!left || !right) return null;
  return { left, right };
}

function validateNearCompletedEyes(value: unknown): { left: boolean; right: boolean } | null {
  if (!isPlainObject(value)) return null;
  if (typeof value.left !== 'boolean' || typeof value.right !== 'boolean') return null;
  return { left: value.left, right: value.right };
}

function validateNearPlateSet(value: unknown): Record<
  'left' | 'right',
  Record<'en' | 'ar', Record<string, string[]>>
> | null {
  if (!isPlainObject(value)) return null;
  if (!isPlainObject(value.left) || !isPlainObject(value.right)) return null;

  const leftEn = validateLineLetterMap(value.left.en);
  const leftAr = validateLineLetterMap(value.left.ar);
  const rightEn = validateLineLetterMap(value.right.en);
  const rightAr = validateLineLetterMap(value.right.ar);

  if (!leftEn || !leftAr || !rightEn || !rightAr) return null;

  return {
    left: { en: leftEn, ar: leftAr },
    right: { en: rightEn, ar: rightAr },
  };
}

export async function POST(request: NextRequest) {
  const source = '/api/eye-test-leads';

  if (isRateLimited(request, source)) {
    return jsonError('Too many requests', 429, undefined, 'RATE_LIMITED');
  }

  const { payload, response } = await readLeadPayload(request);

  if (response) return response;
  if (!payload) return jsonError('Invalid request body', 400, undefined, 'BAD_REQUEST');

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

  for (const field of NEAR_CATEGORY_FIELDS) {
    if (
      payload[field] !== undefined &&
      (typeof payload[field] !== 'string' || !VALID_NEAR_CATEGORIES.has(payload[field]))
    ) {
      errors[field] = `${field} is invalid`;
    }
  }

  for (const field of BOOLEAN_FIELDS) {
    if (payload[field] !== undefined && typeof payload[field] !== 'boolean') {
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
    (!isPlainObject(payload.ishiharaAnswers) ||
      Object.keys(payload.ishiharaAnswers).length > 40 ||
      !Object.entries(payload.ishiharaAnswers).every(
        ([k, v]) => k.length <= 20 && (typeof v === 'string' || typeof v === 'number') && String(v).length <= 20
      ))
  ) {
    errors.ishiharaAnswers = 'Ishihara answers are invalid';
  }

  const validNearAnswers =
    payload.nearAnswers !== undefined ? validateNearAnswers(payload.nearAnswers) : undefined;
  if (payload.nearAnswers !== undefined && !validNearAnswers) {
    errors.nearAnswers = 'Near answers are invalid';
  }

  const validNearCompletedEyes =
    payload.nearCompletedEyes !== undefined
      ? validateNearCompletedEyes(payload.nearCompletedEyes)
      : undefined;
  if (payload.nearCompletedEyes !== undefined && !validNearCompletedEyes) {
    errors.nearCompletedEyes = 'Near completed eyes is invalid';
  }

  const validNearPlateSet =
    payload.nearPlateSet !== undefined ? validateNearPlateSet(payload.nearPlateSet) : undefined;
  if (payload.nearPlateSet !== undefined && !validNearPlateSet) {
    errors.nearPlateSet = 'Near plate set is invalid';
  }

  if (Object.keys(errors).length > 0) {
    return jsonValidationError(errors);
  }

  // Explicitly whitelist every validated field across all 5 eye tests — never spread untrusted request keys.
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

  for (const field of NEAR_CATEGORY_FIELDS) {
    if (typeof payload[field] === 'string') {
      whitelistedLead[field] = payload[field];
    }
  }

  for (const field of BOOLEAN_FIELDS) {
    if (typeof payload[field] === 'boolean') {
      whitelistedLead[field] = payload[field];
    }
  }

  for (const field of ARRAY_FIELDS) {
    if (Array.isArray(payload[field])) {
      whitelistedLead[field] = (payload[field] as string[]).map((item) => item.trim());
    }
  }

  if (isPlainObject(payload.ishiharaAnswers)) {
    whitelistedLead.ishiharaAnswers = Object.fromEntries(
      Object.entries(payload.ishiharaAnswers).map(([k, v]) => [k, String(v)])
    );
  }

  if (validNearAnswers) {
    whitelistedLead.nearAnswers = validNearAnswers;
  }

  if (validNearCompletedEyes) {
    whitelistedLead.nearCompletedEyes = validNearCompletedEyes;
  }

  if (validNearPlateSet) {
    whitelistedLead.nearPlateSet = validNearPlateSet;
  }

  try {
    const idempotencyKey = readIdempotencyKey(request);
    const { leadId } = await saveLead(source, whitelistedLead, { idempotencyKey });
    return jsonSuccess('Eye test lead received', { leadId });
  } catch (error) {
    if (error instanceof LeadDeliveryError) {
      return jsonError(error.message, error.status, undefined, error.code);
    }
    return jsonError(
      'Could not save your screening details. Please call or WhatsApp the clinic directly.',
      500,
      undefined,
      'INTERNAL_ERROR'
    );
  }
}
