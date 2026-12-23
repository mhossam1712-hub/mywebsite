import type { Metadata } from 'next';
import Image from 'next/image';
import { setRequestLocale } from 'next-intl/server';
import { MobileBottomActionBar } from '@/components/common/MobileBottomActionBar';
import { isValidLocale } from '@/i18n/config';
import { createRouteMetadata, normalizeLocale } from '@/lib/seo';
import EyeTestsClientLoader from './EyeTestsClientLoader';

type PageProps = {
  params: Promise<{ lang: string }>;
};

const heroCopy = {
  en: {
    eyebrow: 'Professional online screening',
    title: 'Interactive eye screening checks',
    intro:
      'These checks are designed for online use: color discrimination, central vision distortion, contrast sensitivity, near vision, and symptom triage. They improve screening quality without pretending to replace a calibrated clinic exam.',
    urgent:
      'Seek urgent eye care now for sudden vision loss, severe eye pain, new flashes or floaters, trauma, or a curtain-like shadow.',
    calibrationTitle: 'Before you start',
    calibration: [
      'Use a bright screen in a well-lit room.',
      'Wear your usual glasses or contact lenses.',
      'Test one eye at a time when the instruction says so.',
      'Do not use results to delay medical care.',
    ],
    imageAlt: 'Ophthalmologist performing an eye examination at Abdalla Eye Clinic in Alexandria',
  },
  ar: {
    eyebrow: 'فحص أولي احترافي على الموقع',
    title: 'فحوصات عيون تفاعلية',
    intro:
      'هذه الفحوصات مناسبة للاستخدام على الموقع: تمييز الألوان، تشوه الرؤية المركزية، حساسية التباين، الرؤية القريبة، وفرز الأعراض. الهدف تحسين جودة الفحص الأولي دون اعتباره بديلاً عن فحص العيادة.',
    urgent:
      'اطلب رعاية عيون عاجلة عند فقدان مفاجئ للنظر، ألم شديد، ومضات أو عوائم جديدة، إصابة، أو ظل يشبه الستارة.',
    calibrationTitle: 'قبل البدء',
    calibration: [
      'استخدم شاشة ساطعة في غرفة جيدة الإضاءة.',
      'ارتد النظارة أو العدسات المعتادة.',
      'اختبر كل عين وحدها عندما يطلب منك ذلك.',
      'لا تستخدم النتيجة لتأجيل الرعاية الطبية.',
    ],
    imageAlt: 'طبيب عيون يجري فحصاً للعين في عيادة عبد الله للعيون بالإسكندرية',
  },
} as const;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;

  return createRouteMetadata({
    lang: isValidLocale(lang) ? lang : 'en',
    path: '/eye-tests',
    route: 'eyeTests',
  });
}

export default async function EyeTestsPage({ params }: PageProps) {
  const { lang } = await params;
  const locale = normalizeLocale(lang);

  if (isValidLocale(lang)) {
    setRequestLocale(lang);
  }

  const t = heroCopy[locale];

  return (
    <>
      <div className="bg-slate-50 transition-colors duration-300 dark:bg-slate-950">
        {/* Server-rendered hero so crawlers and users immediately receive the H1, intro, and medical disclaimer */}
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div className="absolute inset-0">
            <Image
              src="/assets/images/hero-ophthalmologist.webp"
              alt={t.imageAlt}
              fill
              priority
              sizes="100vw"
              className="object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(2,6,23,0.96),rgba(2,6,23,0.78)_48%,rgba(2,6,23,0.36))]" />
          </div>
          <div className="relative mx-auto grid min-h-[28rem] max-w-7xl items-center gap-8 px-4 py-12 lg:grid-cols-[1fr_28rem] lg:py-16">
            <div>
              <span className="eyebrow mb-5 border-white/20 bg-white/12 text-cyan-50">{t.eyebrow}</span>
              <h1 className="max-w-4xl text-4xl font-black leading-tight md:text-6xl">{t.title}</h1>
              <p className="mt-5 max-w-3xl text-lg leading-8 text-cyan-50/86">{t.intro}</p>
              <div className="mt-7 rounded-lg border border-amber-300/30 bg-amber-300/12 p-4 text-sm font-semibold leading-6 text-amber-50">
                {t.urgent}
              </div>
            </div>
            <div className="rounded-lg border border-white/15 bg-white/12 p-5 backdrop-blur-md">
              <h2 className="text-xl font-bold">{t.calibrationTitle}</h2>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-cyan-50/88">
                {t.calibration.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="mt-1 h-2 w-2 flex-none rounded-full bg-cyan-300" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <EyeTestsClientLoader locale={locale} />
      </div>
      <MobileBottomActionBar locale={locale} />
    </>
  );
}
