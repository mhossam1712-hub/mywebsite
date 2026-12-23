import { hasAdvertisingConsent, hasAnalyticsConsent } from '@/lib/consent';
import { isHealthSensitiveRoute } from '@/lib/privacy-routes';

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
// name), selected medical services, symptoms, notes, eye-test results, or prefilled wa.me URLs.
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
 * - Supports both GTM (pushes plain event objects onto window.dataLayer) and direct gtag.
 * - Never sends enhanced-conversion user_data, prefilled WhatsApp URLs, or medical parameters.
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
    window.dataLayer.push(['event', eventName, safeParams]);
  }
}

function canFireMetaOnCurrentPage(): boolean {
  if (typeof window === 'undefined') return false;
  if (!hasAdvertisingConsent()) return false;
  if (isHealthSensitiveRoute(window.location.pathname)) return false;
  return typeof window.fbq === 'function';
}

export function trackWhatsAppIntent(placement = 'general'): void {
  trackCompliantEvent('whatsapp_intent_click', {
    channel: 'whatsapp',
    placement,
  });

  // Never fire advertising pixels on health-sensitive routes (forms, eye-tests, medical services).
  if (canFireMetaOnCurrentPage()) {
    window.fbq?.('track', 'Contact');
  }
}

export function trackPhoneIntent(placement = 'general'): void {
  trackCompliantEvent('phone_click', {
    channel: 'phone',
    placement,
  });

  if (canFireMetaOnCurrentPage()) {
    window.fbq?.('track', 'Contact');
  }
}

export function trackContactInquirySubmitted(): void {
  trackCompliantEvent('contact_inquiry_submitted', {
    channel: 'contact_form',
    placement: 'contact_page',
  });
}
