'use client';

import dynamic from 'next/dynamic';

function EyeTestsSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse px-4 py-8 md:py-12">
      <div className="grid gap-6 lg:grid-cols-[1fr_25rem]">
        <div className="rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-6 grid grid-cols-2 gap-2 md:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 rounded-lg bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
          <div className="h-72 rounded-lg bg-slate-100 dark:bg-slate-800/70" />
        </div>
        <div className="h-72 rounded-lg bg-slate-200/70 dark:bg-slate-800/70" />
      </div>
    </div>
  );
}

// ssr:false is only valid inside a Client Component — that's why this wrapper exists.
const EyeTestsClient = dynamic(() => import('./EyeTestsClient'), {
  ssr: false,
  loading: () => <EyeTestsSkeleton />,
});

export default function EyeTestsClientLoader({ locale }: { locale: string }) {
  return <EyeTestsClient locale={locale} />;
}
