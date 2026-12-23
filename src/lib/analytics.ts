import { hasAdvertisingConsent, hasAnalyticsConsent } from '@/lib/consent';

export type AnalyticsEventName =
  | 'whatsapp_intent_click'
  | 'phone_click'
  | 'contact_inquiry_submitted';

export type GenericAnalyticsParams = {
  placement?: string;
  channel?: 'whatsapp' | 'phone' | 'contact_form';
};

// Healthcare privacy safeguard: ONLY non-sensitive, generic interaction parameters are
// ever dispatched to analytics/advertising tools. Never send patient PII (phone, email,
// name), selected medical services, symptoms, notes, or eye-test results.
function sanitizeParams(params?: GenericAnalyticsParams): Record<string, string> {
  const clean: Record<string, string> = {};

  if (params?.placement && /^[a-z0-9_-]{1,48}$/i.test(params.placement)) {
    clean.placement = params.placement;
  }

  if (params?.channel) {
    clean.channel = params.channel;
  }

  return clean;
}

function isGtmConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GTM_ID);
}

/**
 * Unified, consent-aware analytics dispatcher.
 * - Requires explicit opt-in analytics consent before queuing or sending any event.
 * - Supports both GTM (pushes plain event objects onto window.dataLayer so events
 *   are never silently dropped when GTM doesn't expose window.gtag) and direct gtag
 *   (uses window.gtag or queues onto window.dataLayer in gtag's command format so
 *   early clicks prior to script load are preserved).
 * - Never sends enhanced-conversion user_data or healthcare/service details.
 */
export function trackCompliantEvent(
  eventName: AnalyticsEventName,
  params?: GenericAnalyticsParams
): void {
  if (typeof window === 'undefined') return;
  if (!hasAnalyticsConsent()) return;

  const safeParams = sanitizeParams(params);
  window.dataLayer = window.dataLayer || [];

  if (isGtmConfigured()) {
    window.dataLayer.push({
      event: eventName,
      ...safeParams,
    });
    return;
  }

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, safeParams);
  } else {
    // Queue in gtag's standard arguments-array format so gtag.js processes it on load.
    window.dataLayer.push(['event', eventName, safeParams]);
  }
}

export function trackWhatsAppIntent(placement = 'general'): void {
  trackCompliantEvent('whatsapp_intent_click', {
    channel: 'whatsapp',
    placement,
  });

  // Only fire a generic non-health Meta Contact event when advertising consent is explicitly granted.
  // Never fire 'Lead' or Google Ads conversion before verified clinic booking/delivery.
  if (typeof window !== 'undefined' && hasAdvertisingConsent() && typeof window.fbq === 'function') {
    window.fbq('track', 'Contact');
  }
}

export function trackPhoneIntent(placement = 'general'): void {
  trackCompliantEvent('phone_click', {
    channel: 'phone',
    placement,
  });

  if (typeof window !== 'undefined' && hasAdvertisingConsent() && typeof window.fbq === 'function') {
    window.fbq('track', 'Contact');
  }
}

export function trackContactInquirySubmitted(): void {
  trackCompliantEvent('contact_inquiry_submitted', {
    channel: 'contact_form',
    placement: 'contact_page',
  });
}
