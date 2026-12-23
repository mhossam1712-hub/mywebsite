'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  CONSENT_OPEN_EVENT,
  getConsentSnapshot,
  getServerConsentSnapshot,
  openConsentPreferences,
  subscribeConsent,
  writeStoredConsent,
} from '@/lib/consent';

const subscribeHydrated = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

type ConsentBannerProps = {
  locale: string;
};

const copy = {
  en: {
    title: 'Your privacy choices',
    body: 'We use essential cookies to run this site. With your permission, we also use optional analytics and advertising measurement (Google Analytics, Google Ads, Meta Pixel, Vercel Analytics) to understand visits. We never share health details, medical services, or contact data with advertising platforms.',
    acceptAll: 'Accept optional analytics & ads',
    essentialOnly: 'Essential only',
    privacyLink: 'Privacy Policy',
  },
  ar: {
    title: 'خيارات الخصوصية',
    body: 'نستخدم ملفات أساسية لتشغيل الموقع. وبموافقتك فقط، نستخدم أدوات قياس وتحليلات وإعلانات اختيارية (Google Analytics وGoogle Ads وMeta Pixel وVercel Analytics) لفهم الزيارات. لا نشارك أبداً بيانات صحية أو نوع الخدمة الطبية أو بيانات التواصل مع منصات الإعلانات.',
    acceptAll: 'قبول التحليلات والإعلانات الاختيارية',
    essentialOnly: 'الأساسية فقط',
    privacyLink: 'سياسة الخصوصية',
  },
} as const;

export function ConsentBanner({ locale }: ConsentBannerProps) {
  const isArabic = locale === 'ar';
  const t = isArabic ? copy.ar : copy.en;
  const hydrated = useSyncExternalStore(
    subscribeHydrated,
    getClientHydrated,
    getServerHydrated
  );
  const storedConsent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot
  );
  const [manualOpen, setManualOpen] = useState(false);

  useEffect(() => {
    const handleOpen = () => setManualOpen(true);
    window.addEventListener(CONSENT_OPEN_EVENT, handleOpen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, handleOpen);
  }, []);

  const visible = hydrated && (manualOpen || storedConsent === null);

  if (!visible) return null;

  const choose = (allowOptional: boolean) => {
    writeStoredConsent({ analytics: allowOptional, advertising: allowOptional });
    setManualOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-label={t.title}
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[120] mx-auto max-w-3xl rounded-xl border border-cyan-200 bg-white/95 p-4 shadow-2xl backdrop-blur dark:border-cyan-800 dark:bg-slate-950/95 sm:bottom-5 sm:p-5"
      dir={isArabic ? 'rtl' : 'ltr'}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="text-sm leading-6 text-slate-700 dark:text-slate-200">
          <p className="font-bold text-slate-950 dark:text-white">{t.title}</p>
          <p className="mt-1">
            {t.body}{' '}
            <Link
              href={`/${locale}/privacy`}
              className="font-semibold text-cyan-800 underline underline-offset-2 hover:text-cyan-950 dark:text-cyan-300 dark:hover:text-white"
            >
              {t.privacyLink}
            </Link>
            .
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => choose(false)}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            {t.essentialOnly}
          </button>
          <button
            type="button"
            onClick={() => choose(true)}
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-cyan-700 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-cyan-800 dark:bg-cyan-600 dark:hover:bg-cyan-500"
          >
            {t.acceptAll}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConsentPreferencesButton({ locale }: { locale: string }) {
  const isArabic = locale === 'ar';

  return (
    <button
      type="button"
      onClick={() => openConsentPreferences()}
      className="hover:text-white transition-colors underline-offset-4 hover:underline"
    >
      {isArabic ? 'إعدادات الخصوصية والملفات' : 'Privacy & Cookie Settings'}
    </button>
  );
}
