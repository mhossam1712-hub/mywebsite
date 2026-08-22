const GOOGLE_ADS_ID = 'AW-18201356226';

// Fires a plain named event (reaches GA4, since the same gtag() call stack is
// configured with both the GA4 measurement ID and this Google Ads ID -- see
// components/layout/Analytics.tsx) plus the explicit Ads conversion event,
// matching the pattern already used for appointment_booked in
// AppointmentsClient.tsx.
export function trackWhatsAppConversion(): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;

  window.gtag('event', 'whatsapp_click', {
    event_category: 'contact',
    event_label: 'whatsapp',
  });
  window.gtag('event', 'conversion', {
    send_to: `${GOOGLE_ADS_ID}/${process.env.NEXT_PUBLIC_GOOGLE_ADS_WHATSAPP_CONVERSION_LABEL ?? '-udsCP72hOYcEMLPiudD'}`,
  });
}
