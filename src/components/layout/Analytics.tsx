'use client';

import Script from 'next/script';
import { useSyncExternalStore } from 'react';
import { Analytics as VercelAnalytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import {
  getConsentSnapshot,
  getServerConsentSnapshot,
  subscribeConsent,
} from '@/lib/consent';

const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-93E9P6WSJT';
const googleAdsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || 'AW-18201356226';
const googleTagId = gaMeasurementId || googleAdsId;
const gtmId = process.env.NEXT_PUBLIC_GTM_ID;
const clarityId = process.env.NEXT_PUBLIC_MICROSOFT_CLARITY_ID;

export function Analytics() {
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot
  );

  const analyticsAllowed = consent?.analytics === true;
  const adsAllowed = consent?.advertising === true;

  if (!analyticsAllowed) {
    return null;
  }

  return (
    <>
      {gtmId && (
        <Script id="google-tag-manager" strategy="afterInteractive">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${gtmId}');
          `}
        </Script>
      )}

      {/* Load direct gtag only when GTM is not configured to prevent duplicate pageviews & script bloat */}
      {!gtmId && googleTagId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${googleTagId}`}
            strategy="afterInteractive"
          />
          <Script id="google-gtag" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              window.gtag = window.gtag || gtag;
              gtag('js', new Date());
              gtag('set', 'allow_google_signals', false);
              gtag('set', 'allow_ad_personalization_signals', false);
              ${
                gaMeasurementId
                  ? `gtag('config', '${gaMeasurementId}', {
                anonymize_ip: true,
                send_page_view: true,
                allow_google_signals: false,
                allow_ad_personalization_signals: false
              });`
                  : ''
              }
              ${
                adsAllowed && googleAdsId
                  ? `gtag('config', '${googleAdsId}', {
                allow_enhanced_conversions: false
              });`
                  : ''
              }
            `}
          </Script>
        </>
      )}

      {clarityId && (
        <Script id="microsoft-clarity" strategy="lazyOnload">
          {`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "${clarityId}");
          `}
        </Script>
      )}
      <VercelAnalytics />
      <SpeedInsights />
    </>
  );
}
