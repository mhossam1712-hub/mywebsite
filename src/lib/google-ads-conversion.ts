import { trackWhatsAppIntent } from '@/lib/analytics';

// Healthcare privacy safeguard: Do NOT fire Google Ads conversion events or send
// patient PII/health parameters on bare WhatsApp intent clicks. Delegate to the
// unified, consent-aware non-health intent tracker instead.
export function trackWhatsAppConversion(placement = 'general'): void {
  trackWhatsAppIntent(placement);
}
