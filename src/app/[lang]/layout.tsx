import type { Metadata } from 'next';
import { Cairo, Inter } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { ReactNode } from 'react';
import { Analytics } from '@/components/layout/Analytics';
import { ConsentBanner } from '@/components/layout/ConsentBanner';
import { MetaPixel } from '@/components/layout/MetaPixel';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { ThemeProvider } from '@/context/ThemeContext';
import { LOCALES, isValidLocale } from '@/i18n/config';
import { getSiteUrl } from '@/lib/site-url';
import {
  buildMedicalClinicSchema,
  createRootMetadata,
  serializeStructuredData,
} from '@/lib/seo';
import { getDirection } from '@/utils';
import '../../styles/globals.css';

// Disable unconditional layout-level preload so English pages do not preload Arabic
// Cairo font chunks and Arabic pages do not preload Inter; the active locale's font
// still loads immediately via its CSS variable on <html> with font-display: swap.
const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--font-inter',
});

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  display: 'swap',
  preload: false,
  variable: '--font-arabic',
});

const siteUrl = getSiteUrl();
const metadataBase = new URL('https://abdallaeyeclinic.com');
const googleVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
  'CCOzpuU40fiYJh7XR2BnGQmMRPnl_EN9hSaFjWhlP2U';
const bingVerification =
  process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ?? '';

// Inline script applied before React hydration to avoid a dark-mode flash.
// Must be a plain string with no template-literal interpolation so Next.js
// can emit it as a static <script> block in the SSR HTML.
const themeInitScript = `(function(){try{var t=localStorage.getItem('theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='dark'||(t===null&&d)){document.documentElement.classList.add('dark')}}catch(e){}})()`;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const base = createRootMetadata({
    lang,
    siteUrl,
    verification: {
      google: googleVerification,
      bing: bingVerification,
    },
  });

  return {
    ...base,
    metadataBase,
    other: {
      ...(base.other as Record<string, string> | undefined),
      'facebook-domain-verification': 'r5ysmgmg2y437ww6ru60d3qgjymm3c',
    },
  };
}

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

interface RootLayoutProps {
  children: ReactNode;
  params: Promise<unknown>;
}

export default async function RootLayout({
  children,
  params,
}: RootLayoutProps) {
  const { lang } = (await params) as { lang: string };

  if (!isValidLocale(lang)) {
    notFound();
  }

  setRequestLocale(lang);

  const messages = await getMessages();
  // Only serialize namespaces needed by Client Components (forms & shared inputs) to keep HTML lean.
  const clientMessages = {
    appointment: messages.appointment,
    contact: messages.contact,
    validation: messages.validation,
    common: messages.common,
  };
  const direction = getDirection(lang);
  const structuredData = buildMedicalClinicSchema(lang, siteUrl);
  const localeFontClass = lang === 'ar' ? cairo.variable : inter.variable;

  return (
    <html
      lang={lang}
      dir={direction}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={localeFontClass}
    >
      <head>
        {/* Blocking theme script — runs before React so no dark-mode flash */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <meta httpEquiv="content-language" content={lang} />
      </head>
      <body className="bg-medical-50 text-slate-900 antialiased transition-colors duration-300 dark:bg-gray-950 dark:text-gray-100">
        <ThemeProvider>
          <NextIntlClientProvider messages={clientMessages} locale={lang}>
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: serializeStructuredData(structuredData) }}
            />
            <Header locale={lang} />
            <Breadcrumbs />
            <main className="min-h-screen">{children}</main>
            <Footer locale={lang} />
            <ConsentBanner locale={lang} />
          </NextIntlClientProvider>
        </ThemeProvider>
        <Analytics />
        <MetaPixel />
      </body>
    </html>
  );
}
