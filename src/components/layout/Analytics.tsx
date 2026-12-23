'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { Analytics as VercelAnalytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import {
  getConsentSnapshot,
  getServerConsentSnapshot,
  subscribeConsent,
} from '@/lib/consent';
import { isHealthSensitiveRoute, sanitizeAnalyticsPath } from '@/lib/privacy-routes';

const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-93E9P6WSJT';
const googleAdsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || 'AW-18201356226';
const googleTagId = gaMeasurementId || googleAdsId;
const gtmId = process.env.NEXT_PUBLIC_GTM_ID;
const clarityId = process.env.NEXT_PUBLIC_MICROSOFT_CLARITY_ID;

export function Analytics() {
  const pathname = usePathname();
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot
  );

  const analyticsAllowed = consent?.analytics === true;
  const adsAllowed = consent?.advertising === true;
  const isSensitive = isHealthSensitiveRoute(pathname);

  // Dispatch sanitized, query-free manual pageviews on route changes ONLY when analytics consent is active.
  useEffect(() => {
    if (!analyticsAllowed || typeof window === 'undefined') return;

    const sanitizedPath = sanitizeAnalyticsPath(pathname);
    const sanitizedLocation = `${window.location.origin}${sanitizedPath}`;
    const sanitizedTitle = isSensitive ? 'Abdalla Eye Clinic' : document.title;

    window.dataLayer = window.dataLayer || [];

    if (gtmId) {
      window.dataLayer.push({
        event: 'sanitized_page_view',
        page_path: sanitizedPath,
        page_location: sanitizedLocation,
        page_title: sanitizedTitle,
        page_referrer: '',
      });
      return;
    }

    if (typeof window.gtag === 'function') {
      window.gtag('event', 'page_view', {
        page_path: sanitizedPath,
        page_location: sanitizedLocation,
        page_title: sanitizedTitle,
        page_referrer: '',
      });
    } else {
      window.dataLayer.push([
        'event',
        'page_view',
        {
          page_path: sanitizedPath,
          page_location: sanitizedLocation,
          page_title: sanitizedTitle,
          page_referrer: '',
        },
      ]);
    }
  }, [analyticsAllowed, isSensitive, pathname]);

  if (!analyticsAllowed) {
    return null;
  }

  return (
    <>
      {gtmId && (
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`
            if (!window.__abdallaGtmLoaded) {
              window.__abdallaGtmLoaded = true;
              window.__abdallaTrackersLoaded = true;
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              window.gtag = window.gtag || gtag;
              gtag('consent', 'default', {
                analytics_storage: 'denied',
                ad_storage: 'denied',
                ad_user_data: 'denied',
                ad_personalization: 'denied'
              });
              gtag('consent', 'update', {
                analytics_storage: 'granted',
                ad_storage: ${adsAllowed ? "'granted'" : "'denied'"},
                ad_user_data: 'denied',
                ad_personalization: 'denied'
              });
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','${gtmId}');
            }
          `}
        </Script>
      )}

      {/* Direct gtag only when GTM is not configured; uses Consent Mode v2 default-deny + sanitized manual pageviews */}
      {!gtmId && googleTagId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${googleTagId}`}
            strategy="afterInteractive"
          />
          <Script id="google-gtag" strategy="afterInteractive">
            {`
              if (!window.__abdallaGtagLoaded) {
                window.__abdallaGtagLoaded = true;
                window.__abdallaTrackersLoaded = true;
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                window.gtag = window.gtag || gtag;
                gtag('consent', 'default', {
                  analytics_storage: 'denied',
                  ad_storage: 'denied',
                  ad_user_data: 'denied',
                  ad_personalization: 'denied'
                });
                gtag('consent', 'update', {
                  analytics_storage: 'granted',
                  ad_storage: ${adsAllowed ? "'granted'" : "'denied'"},
                  ad_user_data: 'denied',
                  ad_personalization: 'denied'
                });
                gtag('js', new Date());
                gtag('set', 'allow_google_signals', false);
                gtag('set', 'allow_ad_personalization_signals', false);
                ${
                  gaMeasurementId
                    ? `gtag('config', '${gaMeasurementId}', {
                  anonymize_ip: true,
                  send_page_view: false,
                  allow_google_signals: false,
                  allow_ad_personalization_signals: false
                });`
                    : ''
                }
                ${
                  adsAllowed && googleAdsId
                    ? `gtag('config', '${googleAdsId}', {
                  send_page_view: false,
                  allow_enhanced_conversions: false
                });`
                    : ''
                }
              }
            `}
          </Script>
        </>
      )}

      {/* Exclude Clarity session replay completely from all health-sensitive pages & forms */}
      {clarityId && !isSensitive && (
        <Script id="microsoft-clarity" strategy="lazyOnload">
          {`
            if (!window.__abdallaClarityLoaded) {
              window.__abdallaClarityLoaded = true;
              window.__abdallaTrackersLoaded = true;
              (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
              })(window, document, "clarity", "script", "${clarityId}");
            }
          `}
        </Script>
      )}
      <VercelAnalytics />
      <SpeedInsights />
    </>
  );
}
