const HEALTH_SENSITIVE_PATTERNS = [
  /^\/(?:en|ar)\/(?:appointments|contact|eye-tests|dashboard)(?:\/|$)/i,
  /^\/(?:en|ar)\/services\/.+/i,
  /^\/(?:en|ar)\/blog\/.+/i,
  /^\/(?:en|ar)\/international-patients(?:\/|$)/i,
];

/**
 * Classifies routes that involve clinical/medical conditions, procedure pages,
 * patient forms, or eye-screening tools. Advertising pixels and session replay
 * (Meta Pixel, Microsoft Clarity) are excluded from these routes by default,
 * and analytics pageviews strip URL paths/queries/titles to prevent health-context leakage.
 */
export function isHealthSensitiveRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return true;
  const cleanPath = pathname.split(/[?#]/, 1)[0] || '/';
  return HEALTH_SENSITIVE_PATTERNS.some((pattern) => pattern.test(cleanPath));
}

/**
 * Returns a sanitized, query-free, non-clinical path safe for analytics reporting.
 */
export function sanitizeAnalyticsPath(pathname: string | null | undefined): string {
  const cleanPath = (pathname ?? '/en').split(/[?#]/, 1)[0] || '/en';
  const locale = cleanPath.startsWith('/ar') ? 'ar' : 'en';

  if (isHealthSensitiveRoute(cleanPath)) {
    return `/${locale}/clinic-page`;
  }

  return cleanPath;
}
