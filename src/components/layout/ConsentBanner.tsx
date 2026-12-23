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
    body: 'We use essential storage to run this site. Optional analytics (Google Analytics, Vercel Analytics) and optional advertising measurement (Google Ads, Meta Pixel) stay off until you opt in. Advertising pixels and session replay are never loaded on medical service, form, or eye-test pages, and we never share health details or contact data with ad platforms.',
    essentialOnly: 'Essential only',
    analyticsOnly: 'Analytics only',
    acceptAll: 'Accept analytics & ads',
    privacyLink: 'Privacy Policy',
    currentLabel: 'Current setting:',
    statusEssential: 'Essential only',
    statusAnalytics: 'Analytics enabled (ads off)',
    statusAll: 'Analytics & ads enabled',
  },
  ar: {
    title: 'خيارات الخصوصية',
    body: 'نستخدم التخزين الأساسي لتشغيل الموقع. تبقى التحليلات الاختيارية (Google Analytics وVercel Analytics) وقياس الإعلانات الاختياري (Google Ads وMeta Pixel) متوقفة حتى توافق صراحةً. لا يتم تحميل بكسلات الإعلانات أو تسجيل الجلسات على صفحات الخدمات الطبية أو النماذج أو اختبارات النظر، ولا نشارك أي بيانات صحية أو بيانات تواصل مع منصات الإعلانات.',
    essentialOnly: 'الأساسية فقط',
    analyticsOnly: 'التحليلات فقط',
    acceptAll: 'قبول التحليلات والإعلانات',
    privacyLink: 'سياسة الخصوصية',
    currentLabel: 'الإعداد الحالي:',
    statusEssential: 'الأساسية فقط',
    statusAnalytics: 'التحليلات مفعّلة (الإعلانات متوقفة)',
    statusAll: 'التحليلات والإعلانات مفعّلة',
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

  const choose = (next: { analytics: boolean; advertising: boolean }) => {
    setManualOpen(false);
    writeStoredConsent(next);
  };

  const currentStatus =
    storedConsent === null
      ? null
      : storedConsent.analytics && storedConsent.advertising
        ? t.statusAll
        : storedConsent.analytics
          ? t.statusAnalytics
          : t.statusEssential;

  return (
    <div
      role="dialog"
      aria-label={t.title}
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[120] mx-auto max-w-4xl rounded-xl border border-cyan-200 bg-white/95 p-4 shadow-2xl backdrop-blur dark:border-cyan-800 dark:bg-slate-950/95 sm:bottom-5 sm:p-5"
      dir={isArabic ? 'rtl' : 'ltr'}
    >
      <div className="flex flex-col gap-4">
        <div className="text-sm leading-6 text-slate-700 dark:text-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold text-slate-950 dark:text-white">{t.title}</p>
            {currentStatus && (
              <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-xs font-semibold text-cyan-900 dark:bg-cyan-950 dark:text-cyan-200">
                {t.currentLabel} {currentStatus}
              </span>
            )}
          </div>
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
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => choose({ analytics: false, advertising: false })}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            {t.essentialOnly}
          </button>
          <button
            type="button"
            onClick={() => choose({ analytics: true, advertising: false })}
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-cyan-300 bg-cyan-50 px-4 py-2 text-xs font-bold text-cyan-950 transition-colors hover:bg-cyan-100 dark:border-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-100 dark:hover:bg-cyan-900"
          >
            {t.analyticsOnly}
          </button>
          <button
            type="button"
            onClick={() => choose({ analytics: true, advertising: true })}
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
