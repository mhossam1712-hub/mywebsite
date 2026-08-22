'use client';

import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { trackEvent } from '@/lib/meta-pixel';
import { trackWhatsAppConversion } from '@/lib/google-ads-conversion';

type WhatsAppLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  children: ReactNode;
};

// Fires the existing Meta Pixel 'Contact' event and a Google Ads/GA4 WhatsApp
// conversion on click, then lets the browser follow the wa.me link normally
// (target="_blank" means there's no navigation race, unlike same-tab links).
export function WhatsAppLink({ href, children, onClick, ...rest }: WhatsAppLinkProps) {
  return (
    <a
      href={href}
      onClick={(event) => {
        trackEvent('Contact');
        trackWhatsAppConversion();
        onClick?.(event);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
