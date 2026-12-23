import type { Metadata } from 'next';
import Link from 'next/link';
import { Card, CardBody } from '@/components/common/Card';
import { MobileBottomActionBar } from '@/components/common/MobileBottomActionBar';
import { ServiceIcon } from '@/components/common/ServiceIcon';
import { WhatsAppLink } from '@/components/common/WhatsAppLink';
import { CLINIC_BRANCHES, CLINIC_INFO } from '@/constants';
import { branchAreaName, whatsAppHref } from '@/lib/clinic';
import { getSiteUrl } from '@/lib/site-url';
import {
  absoluteUrl,
  canonicalUrl,
  createRouteMetadata,
  normalizeLocale,
  serializeStructuredData,
} from '@/lib/seo';
import { getLocalizedDoctors } from '@/utils/localized-content';

type PageProps = {
  params: Promise<{ lang: string }>;
};

const path = '/services/keratoconus-corneal-surgery';
const serviceId = 'service-11';

const seoText = {
  title: {
    en: 'Keratoconus & Corneal Surgery in Alexandria',
    ar: 'علاج القرنية المخروطية وجراحات القرنية في الإسكندرية',
  },
  description: {
    en: 'Keratoconus evaluation and corneal surgery consultation, including corneal transplant assessment, at Abdalla Eye Clinic in Alexandria, Egypt.',
    ar: 'تقييم القرنية المخروطية واستشارة جراحات القرنية بما في ذلك زراعة القرنية في عيادة عبد الله للعيون في الإسكندرية.',
  },
} as const;

const pageCopy = {
  en: {
    eyebrow: 'Corneal Care',
    title: 'Keratoconus and corneal surgery evaluation',
    intro:
      'Keratoconus causes the cornea to thin and change shape over time, affecting vision. At Abdalla Eye Clinic in Alexandria, a corneal evaluation reviews the shape, thickness, and condition of your cornea to guide treatment, including corneal cross-linking and corneal transplant when needed.',
    overviewTitle: 'What a Corneal Evaluation Covers',
    overview:
      'A corneal evaluation includes corneal topography (mapping the corneal surface), assessment of corneal thickness, progression monitoring for keratoconus, and a review of your vision and prescription history.',
    candidatesTitle: 'Who Should Be Evaluated',
    candidates: [
      'Patients diagnosed with or suspected of having keratoconus',
      'Patients with progressively worsening or irregular vision not fully corrected by glasses',
      'Patients whose cornea is damaged, scarred, or diseased and may need a corneal transplant',
      'International patients seeking a corneal surgery consultation while traveling to Alexandria',
    ],
    treatmentTitle: 'What May Be Discussed',
    treatmentItems: [
      'Corneal topography and progression monitoring',
      'Corneal cross-linking evaluation to address keratoconus progression',
      'Contact lens options for irregular corneas',
      'Corneal transplant evaluation for advanced or damaged corneas',
    ],
    internationalTitle: 'Planning a Visit From Outside Egypt',
    internationalText:
      'If you are traveling to Alexandria for a keratoconus or corneal surgery consultation, WhatsApp the clinic to coordinate your visit and ask any questions before you book.',
    doctorTitle: 'Ophthalmologists at Abdalla Eye Clinic',
    linksTitle: 'Plan Your Visit',
    appointment: 'Book a Consultation',
    doctors: 'Meet Our Doctors',
    contact: 'Contact the Clinic',
    whatsapp: 'WhatsApp the Clinic',
    branches: 'Alexandria Branches',
    branchLinkPrefix: 'Visit',
    ctaTitle: 'Need a keratoconus or corneal surgery evaluation?',
    ctaText: 'Book a consultation at Abdalla Eye Clinic in Alexandria for a corneal evaluation and treatment plan.',
  },
  ar: {
    eyebrow: 'رعاية القرنية',
    title: 'تقييم القرنية المخروطية وجراحات القرنية',
    intro:
      'تسبب القرنية المخروطية ترقق القرنية وتغير شكلها تدريجياً، مما يؤثر على النظر. في عيادة عبد الله للعيون بالإسكندرية، يراجع تقييم القرنية شكلها وسمكها وحالتها لتوجيه العلاج، بما في ذلك تثبيت القرنية المتصالب وزراعة القرنية عند الحاجة.',
    overviewTitle: 'ماذا يشمل تقييم القرنية',
    overview:
      'يشمل تقييم القرنية تصويراً طبوغرافياً لسطح القرنية، وتقييم سمك القرنية، ومتابعة تطور القرنية المخروطية، ومراجعة تاريخ النظر ومقاس النظارة.',
    candidatesTitle: 'من يحتاج إلى التقييم',
    candidates: [
      'من تم تشخيصه أو يشتبه في إصابته بالقرنية المخروطية',
      'من يعاني ضعفاً متزايداً أو عدم انتظام في النظر لا تصححه النظارة بالكامل',
      'من تعرضت قرنيته للتلف أو التندب أو المرض وقد يحتاج إلى زراعة قرنية',
      'المرضى القادمون من خارج مصر لاستشارة جراحات القرنية أثناء زيارة الإسكندرية',
    ],
    treatmentTitle: 'ما قد تتم مناقشته',
    treatmentItems: [
      'التصوير الطبوغرافي للقرنية ومتابعة تطورها',
      'تقييم تثبيت القرنية المتصالب لمعالجة تطور القرنية المخروطية',
      'خيارات العدسات اللاصقة للقرنية غير المنتظمة',
      'تقييم زراعة القرنية للحالات المتقدمة أو التالفة',
    ],
    internationalTitle: 'التخطيط لزيارة من خارج مصر',
    internationalText: 'إذا كنت تخطط للسفر إلى الإسكندرية لاستشارة القرنية المخروطية أو جراحات القرنية، تواصل مع العيادة عبر واتساب لتنسيق الزيارة والإجابة عن أي أسئلة قبل الحجز.',
    doctorTitle: 'أطباء العيون في عيادة عبد الله للعيون',
    linksTitle: 'خطط لزيارتك',
    appointment: 'احجز استشارة',
    doctors: 'تعرف على الأطباء',
    contact: 'تواصل مع العيادة',
    whatsapp: 'تواصل عبر واتساب',
    branches: 'فروع الإسكندرية',
    branchLinkPrefix: 'زيارة فرع',
    ctaTitle: 'تحتاج تقييم قرنية مخروطية أو جراحة قرنية؟',
    ctaText: 'احجز استشارة في عيادة عبد الله للعيون بالإسكندرية للحصول على تقييم للقرنية وخطة علاج.',
  },
} as const;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;

  return createRouteMetadata({
    lang,
    path,
    title: seoText.title,
    description: seoText.description,
  });
}

function buildCornealProcedureSchema(lang: string, siteUrl: string) {
  const locale = normalizeLocale(lang);
  const isArabic = locale === 'ar';
  const title = isArabic ? seoText.title.ar : seoText.title.en;
  const description = isArabic ? seoText.description.ar : seoText.description.en;

  return {
    '@context': 'https://schema.org',
    '@type': 'MedicalProcedure',
    '@id': `${absoluteUrl(siteUrl, canonicalUrl(locale, path))}#procedure`,
    name: title,
    alternateName: isArabic ? seoText.title.en : seoText.title.ar,
    description,
    url: absoluteUrl(siteUrl, canonicalUrl(locale, path)),
    inLanguage: locale,
    medicalSpecialty: 'Ophthalmology',
    procedureType: 'Keratoconus and corneal surgery evaluation',
    bodyLocation: isArabic ? 'القرنية' : 'Cornea',
    provider: {
      '@id': `${siteUrl}/#clinic`,
    },
  };
}

export default async function KeratoconusCornealSurgeryPage({ params }: PageProps) {
  const { lang } = await params;
  const locale = normalizeLocale(lang);
  const isArabic = locale === 'ar';
  const copy = pageCopy[locale];
  const siteUrl = getSiteUrl();
  const doctors = getLocalizedDoctors(locale);
  const procedureSchema = buildCornealProcedureSchema(locale, siteUrl);

  return (
    <>
      <div className="bg-gray-50 py-12 transition-colors duration-200 dark:bg-gray-900 md:py-20">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeStructuredData(procedureSchema) }}
        />

        <div className="mx-auto max-w-7xl px-4">
          <section className={`grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start ${isArabic ? 'text-right' : 'text-left'}`}>
            <div>
              <span className="eyebrow mb-5">{copy.eyebrow}</span>
              <h1 className="max-w-4xl text-4xl font-black leading-tight text-gray-950 dark:text-white md:text-6xl">
                {copy.title}
              </h1>
              <p className="mt-5 max-w-3xl text-lg leading-8 text-gray-700 dark:text-gray-300">
                {copy.intro}
              </p>
              <div className={`mt-7 flex flex-col gap-3 sm:flex-row ${isArabic ? 'sm:justify-end' : ''}`}>
                <Link
                  href={`/${locale}/appointments?serviceId=${serviceId}`}
                  className="inline-flex min-h-12 items-center justify-center rounded-lg bg-cyan-700 px-5 py-3 font-bold text-white shadow-sm transition-colors hover:bg-cyan-800"
                >
                  {copy.appointment}
                </Link>
                <Link
                  href={`/${locale}/doctors`}
                  className="inline-flex min-h-12 items-center justify-center rounded-lg border border-cyan-200 bg-white px-5 py-3 font-bold text-cyan-900 shadow-sm transition-colors hover:bg-cyan-50 dark:border-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-50 dark:hover:bg-cyan-900"
                >
                  {copy.doctors}
                </Link>
              </div>
            </div>

            <Card variant="elevated" className="lg:sticky lg:top-28">
              <CardBody>
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-lg bg-cyan-50 text-cyan-800 shadow-inner dark:bg-cyan-950/60 dark:text-cyan-200">
                  <ServiceIcon name="cataract" className="h-7 w-7" />
                </div>
                <h2 className="text-2xl font-bold text-gray-950 dark:text-white">{copy.linksTitle}</h2>
                <div className="mt-5 space-y-3">
                  <Link className="block font-bold text-cyan-700 hover:text-cyan-900 dark:text-cyan-300" href={`/${locale}/doctors`}>
                    {copy.doctors}
                  </Link>
                  <Link className="block font-bold text-cyan-700 hover:text-cyan-900 dark:text-cyan-300" href={`/${locale}/contact`}>
                    {copy.contact}
                  </Link>
                  <Link className="block font-bold text-cyan-700 hover:text-cyan-900 dark:text-cyan-300" href={`/${locale}/appointments?serviceId=${serviceId}`}>
                    {copy.appointment}
                  </Link>
                </div>
              </CardBody>
            </Card>
          </section>

          <section className="mt-12 grid gap-6 lg:grid-cols-[1fr_1fr]">
            <Card>
              <CardBody className={isArabic ? 'text-right' : 'text-left'}>
                <h2 className="text-3xl font-bold text-gray-950 dark:text-white">{copy.overviewTitle}</h2>
                <p className="mt-4 leading-7 text-gray-700 dark:text-gray-300">{copy.overview}</p>
              </CardBody>
            </Card>

            <Card variant="outlined">
              <CardBody className={isArabic ? 'text-right' : 'text-left'}>
                <h2 className="text-3xl font-bold text-gray-950 dark:text-white">{copy.candidatesTitle}</h2>
                <ul className="mt-5 space-y-3">
                  {copy.candidates.map((item) => (
                    <li key={item} className="flex gap-3 leading-7 text-gray-700 dark:text-gray-300">
                      <span className="mt-1 text-cyan-700 dark:text-cyan-300">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          </section>

          <section className="mt-12">
            <Card>
              <CardBody className={isArabic ? 'text-right' : 'text-left'}>
                <h2 className="text-3xl font-bold text-gray-950 dark:text-white">{copy.treatmentTitle}</h2>
                <ul className="mt-5 grid gap-3 md:grid-cols-2">
                  {copy.treatmentItems.map((item) => (
                    <li key={item} className="flex gap-3 leading-7 text-gray-700 dark:text-gray-300">
                      <span className="mt-1 text-cyan-700 dark:text-cyan-300">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          </section>

          <section className="mt-12 rounded-lg border border-cyan-100 bg-cyan-50/60 p-6 shadow-sm dark:border-cyan-900/60 dark:bg-cyan-950/20 md:p-8">
            <h2 className={`text-2xl font-bold text-gray-950 dark:text-white ${isArabic ? 'text-right' : 'text-left'}`}>
              {copy.internationalTitle}
            </h2>
            <p className={`mt-3 leading-7 text-gray-700 dark:text-gray-300 ${isArabic ? 'text-right' : 'text-left'}`}>
              {copy.internationalText}
            </p>
            <div className={`mt-5 flex flex-wrap gap-3 ${isArabic ? 'justify-end' : ''}`}>
              <WhatsAppLink
                href={whatsAppHref() ?? `mailto:${CLINIC_INFO.email}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center rounded-lg bg-emerald-600 px-5 py-3 font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
              >
                {copy.whatsapp}
              </WhatsAppLink>
              <Link
                href={`/${locale}/international-patients`}
                className="inline-flex min-h-12 items-center justify-center rounded-lg border border-cyan-200 bg-white px-5 py-3 font-bold text-cyan-900 shadow-sm transition-colors hover:bg-cyan-50 dark:border-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-50 dark:hover:bg-cyan-900"
              >
                {isArabic ? 'دليل المرضى الدوليين' : 'International Patients Guide'}
              </Link>
            </div>
          </section>

          <section className="mt-12">
            <h2 className={`text-3xl font-bold text-gray-950 dark:text-white ${isArabic ? 'text-right' : 'text-left'}`}>
              {copy.doctorTitle}
            </h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {doctors.map((doctor) => (
                <Card key={doctor.id}>
                  <CardBody className={isArabic ? 'text-right' : 'text-left'}>
                    <p className="font-black text-gray-950 dark:text-white">{doctor.name}</p>
                    <p className="text-sm font-semibold text-cyan-800 dark:text-cyan-200">{doctor.specialty}</p>
                    <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-300">{doctor.bio}</p>
                  </CardBody>
                </Card>
              ))}
            </div>
          </section>

          <section className="mt-12">
            <h2 className={`text-3xl font-bold text-gray-950 dark:text-white ${isArabic ? 'text-right' : 'text-left'}`}>
              {copy.branches}
            </h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {CLINIC_BRANCHES.map((branch) => (
                <Link
                  key={branch.slug}
                  href={`/${locale}/branches/${branch.slug}`}
                  className={`rounded-lg border border-cyan-100 bg-white p-5 shadow-sm transition-colors hover:border-cyan-300 hover:bg-cyan-50 dark:border-cyan-900/70 dark:bg-gray-950 dark:hover:bg-cyan-950/40 ${isArabic ? 'text-right' : 'text-left'}`}
                >
                  <p className="font-black text-gray-950 dark:text-white">
                    {copy.branchLinkPrefix} {branchAreaName(branch, locale)}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
                    {isArabic ? branch.addressAr : branch.address}
                  </p>
                </Link>
              ))}
            </div>
          </section>

          <section className={`mt-12 rounded-lg bg-cyan-700 p-6 text-white shadow-elegant md:p-8 ${isArabic ? 'text-right' : 'text-left'}`}>
            <h2 className="text-3xl font-black">{copy.ctaTitle}</h2>
            <p className="mt-3 max-w-3xl leading-7 text-cyan-50">{copy.ctaText}</p>
            <div className={`mt-6 flex flex-col gap-3 sm:flex-row ${isArabic ? 'sm:justify-end' : ''}`}>
              <Link
                href={`/${locale}/appointments?serviceId=${serviceId}`}
                className="inline-flex min-h-12 items-center justify-center rounded-lg bg-white px-5 py-3 font-bold text-cyan-950 shadow-sm transition-colors hover:bg-cyan-50"
              >
                {copy.appointment}
              </Link>
              <Link
                href={`/${locale}/contact`}
                className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/40 px-5 py-3 font-bold text-white transition-colors hover:bg-white/10"
              >
                {copy.contact}
              </Link>
            </div>
          </section>
        </div>
      </div>
      <MobileBottomActionBar locale={locale} />
    </>
  );
}
