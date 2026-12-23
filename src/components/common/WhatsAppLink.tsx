'use client';

import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { trackWhatsAppIntent } from '@/lib/analytics';

type WhatsAppLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  children: ReactNode;
  placement?: string;
};

// Fires a single consent-gated, non-health WhatsApp intent event on click,
// then lets the browser follow the wa.me link normally.
export function WhatsAppLink({
  href,
  children,
  onClick,
  placement = 'whatsapp_link',
  ...rest
}: WhatsAppLinkProps) {
  return (
    <a
      href={href}
      onClick={(event) => {
        trackWhatsAppIntent(placement);
        onClick?.(event);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
