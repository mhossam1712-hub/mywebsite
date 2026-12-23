'use client';

import { useEffect, useRef, useState } from 'react';

type MapEmbedProps = {
  src: string;
  title: string;
  label: string;
  address: string;
  directionsUrl?: string;
  locale: string;
  className?: string;
};

export function MapEmbed({
  src,
  title,
  label,
  address,
  directionsUrl,
  locale,
  className = 'relative aspect-[16/9] w-full',
}: MapEmbedProps) {
  const [loaded, setLoaded] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const isArabic = locale === 'ar';

  // Transfer keyboard focus to the newly mounted map region when the trigger button unmounts.
  useEffect(() => {
    if (loaded) {
      mapContainerRef.current?.focus();
    }
  }, [loaded]);

  if (loaded) {
    return (
      <div
        ref={mapContainerRef}
        tabIndex={-1}
        role="region"
        aria-label={title}
        className={`${className} overflow-hidden bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 dark:bg-slate-800`}
      >
        <iframe
          src={src}
          width="100%"
          height="100%"
          style={{ border: 0, position: 'absolute', inset: 0 }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title={title}
        />
      </div>
    );
  }

  return (
    <div
      className={`${className} flex flex-col items-center justify-center gap-3 overflow-hidden bg-[radial-gradient(circle_at_20%_20%,rgba(8,145,178,0.16),transparent_60%),linear-gradient(135deg,#ecfeff_0%,#f1f5f9_100%)] p-5 text-center dark:bg-[radial-gradient(circle_at_20%_20%,rgba(8,145,178,0.22),transparent_60%),linear-gradient(135deg,#0f172a_0%,#1e293b_100%)]`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-700/10 text-cyan-800 dark:bg-cyan-400/15 dark:text-cyan-200">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-6-5.686-6-10a6 6 0 1 1 12 0c0 4.314-6 10-6 10Z" />
          <circle cx="12" cy="11" r="2.2" />
        </svg>
      </div>
      <div className="max-w-sm">
        <p className="text-sm font-bold text-slate-900 dark:text-white">{label}</p>
        <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{address}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setLoaded(true)}
          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-cyan-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-cyan-800 dark:bg-cyan-600 dark:hover:bg-cyan-500"
        >
          {isArabic ? 'عرض الخريطة التفاعلية' : 'Load Interactive Map'}
        </button>
        {directionsUrl && (
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-cyan-200 bg-white px-3.5 py-2 text-xs font-bold text-cyan-900 transition-colors hover:bg-cyan-50 dark:border-cyan-800 dark:bg-slate-900 dark:text-cyan-100 dark:hover:bg-cyan-950"
          >
            {isArabic ? 'افتح في خرائط Google' : 'Open in Google Maps'}
          </a>
        )}
      </div>
    </div>
  );
}
