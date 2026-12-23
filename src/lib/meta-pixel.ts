import { hasAdvertisingConsent } from '@/lib/consent';

// Canonical casing for non-sensitive Meta events permitted under healthcare privacy rules.
const ALLOWED_STANDARD_EVENTS: Record<string, string> = {
  pageview: 'PageView',
  contact: 'Contact',
};

export function trackEvent(name: string): void {
  if (typeof window === 'undefined' || !hasAdvertisingConsent() || typeof window.fbq !== 'function') {
    return;
  }

  const canonical = ALLOWED_STANDARD_EVENTS[name.toLowerCase()];
  if (!canonical) return;

  // Never forward custom health/service/PII payload objects to Meta Pixel.
  window.fbq('track', canonical);
}
