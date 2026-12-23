'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import {
  getConsentSnapshot,
  getServerConsentSnapshot,
  subscribeConsent,
} from '@/lib/consent';
import { isHealthSensitiveRoute } from '@/lib/privacy-routes';

const PIXEL_ID = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID;

export function MetaPixel() {
  const pathname = usePathname();
  const isFirstRun = useRef(true);
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot
  );

  const allowed = consent?.advertising === true;
  const isSensitive = isHealthSensitiveRoute(pathname);

  // Fire PageView on non-sensitive SPA route transitions ONLY when advertising consent is active.
  useEffect(() => {
    if (!PIXEL_ID || !allowed || isSensitive) return;

    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }

    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
      window.fbq('track', 'PageView');
    }
  }, [allowed, isSensitive, pathname]);

  // Never mount or initialize Meta Pixel on health-sensitive routes (services, blog articles, forms, eye-tests).
  if (!PIXEL_ID || !allowed || isSensitive) return null;

  return (
    <Script id="meta-pixel" strategy="afterInteractive">{`
      if (!window.__abdallaMetaLoaded) {
        window.__abdallaMetaLoaded = true;
        window.__abdallaTrackersLoaded = true;
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window,document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('consent', 'grant');
        fbq('dataProcessingOptions', ['LDU'], 0, 0);
        fbq('init','${PIXEL_ID}');
        fbq('track','PageView');
      }
    `}</Script>
  );
}
