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

const path = '/services/smile';
const serviceId = 'service-10';

const seoText = {
  title: {
    en: 'SMILE Vision Correction in Alexandria',
    ar: 'تصحيح النظر بتقنية سمايل في الإسكندرية',
  },
  description: {
    en: 'SMILE vision correction consultation and candidacy assessment at Abdalla Eye Clinic in Alexandria, Egypt.',
    ar: 'استشارة وتقييم ملاءمة تصحيح النظر بتقنية سمايل في عيادة عبد الله للعيون في الإسكندرية.',
  },
} as const;

const pageCopy = {
  en: {
    eyebrow: 'Refractive Surgery',
    title: 'SMILE vision correction consultation',
    intro:
      'SMILE (refractive lenticule extraction) is a laser-based vision correction procedure. At Abdalla Eye Clinic in Alexandria, a consultation determines whether SMILE, LASIK, or another approach is the right fit for your eyes.',
    overviewTitle: 'What the Consultation Covers',
    overview:
      'A refractive consultation reviews your prescription, corneal thickness and shape, pupil size, tear film, and overall eye health to determine candidacy for laser vision correction, including SMILE.',
    candidatesTitle: 'Who This Consultation Is For',
    candidates: [
      'Adults considering laser vision correction for myopia or astigmatism',
      'Patients who want to understand whether they are a SMILE candidate',
      'Patients comparing SMILE against other refractive options such as LASIK',
      'International patients planning a vision-correction visit to Alexandria',
    ],
    processTitle: 'How the Process Works',
    processItems: [
      'Initial consultation and full eye examination',
      'Candidacy assessment specific to SMILE',
      'Discussion of the recommended procedure for your eyes',
      'Pre-procedure planning if you proceed',
      'Post-procedure follow-up care',
    ],
    internationalTitle: 'Planning a Visit From Outside Egypt',
    internationalText:
      'If you are traveling to Alexandria for a SMILE consultation, WhatsApp the clinic to coordinate your visit and ask any questions before you book.',
    doctorTitle: 'Ophthalmologists at Abdalla Eye Clinic',
    linksTitle: 'Plan Your Visit',
    appointment: 'Book a Consultation',
    doctors: 'Meet Our Doctors',
    contact: 'Contact the Clinic',
    whatsapp: 'WhatsApp the Clinic',
    branches: 'Alexandria Branches',
    branchLinkPrefix: 'Visit',
    ctaTitle: 'Considering SMILE vision correction?',
    ctaText: 'Book a consultation at Abdalla Eye Clinic in Alexandria to find out if SMILE is right for you.',
  },
  ar: {
    eyebrow: 'جراحات تصحيح الإبصار',
    title: 'استشارة تصحيح النظر بتقنية سمايل',
    intro:
      'سمايل (استئصال العدسة الانكسارية) إجراء لتصحيح النظر باستخدام الليزر. في عيادة عبد الله للعيون بالإسكندرية، تحدد الاستشارة ما إذا كانت تقنية سمايل أو الليزك أو طريقة أخرى هي الأنسب لعينيك.',
    overviewTitle: 'ماذا تشمل الاستشارة',
    overview:
      'تشمل استشارة تصحيح الإبصار مراجعة مقاس النظر، وسمك وشكل القرنية، وحجم حدقة العين، وطبقة الدموع، والصحة العامة للعين لتحديد مدى ملاءمة جراحة تصحيح النظر بالليزر، بما في ذلك سمايل.',
    candidatesTitle: 'لمن هذه الاستشارة',
    candidates: [
      'البالغون الذين يفكرون في تصحيح النظر بالليزر لقصر النظر أو الاستجماتيزم',
      'من يرغب في معرفة مدى ملاءمته لتقنية سمايل',
      'من يقارن بين سمايل وخيارات أخرى مثل الليزك',
      'المرضى القادمون من خارج مصر لتخطيط زيارة لتصحيح النظر في الإسكندرية',
    ],
    processTitle: 'خطوات الإجراء',
    processItems: [
      'استشارة أولية وفحص شامل للعين',
      'تقييم مدى الملاءمة لتقنية سمايل',
      'مناقشة الإجراء المناسب لعينيك',
      'التخطيط لما قبل الإجراء عند الموافقة',
      'متابعة بعد الإجراء',
    ],
    internationalTitle: 'التخطيط لزيارة من خارج مصر',
    internationalText: 'إذا كنت تخطط للسفر إلى الإسكندرية لاستشارة سمايل، تواصل مع العيادة عبر واتساب لتنسيق الزيارة والإجابة عن أي أسئلة قبل الحجز.',
    doctorTitle: 'أطباء العيون في عيادة عبد الله للعيون',
    linksTitle: 'خطط لزيارتك',
    appointment: 'احجز استشارة',
    doctors: 'تعرف على الأطباء',
    contact: 'تواصل مع العيادة',
    whatsapp: 'تواصل عبر واتساب',
    branches: 'فروع الإسكندرية',
    branchLinkPrefix: 'زيارة فرع',
    ctaTitle: 'تفكر في تصحيح النظر بتقنية سمايل؟',
    ctaText: 'احجز استشارة في عيادة عبد الله للعيون بالإسكندرية لمعرفة ما إذا كانت سمايل مناسبة لك.',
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

function buildSmileProcedureSchema(lang: string, siteUrl: string) {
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
    procedureType: 'Refractive vision correction consultation',
    bodyLocation: isArabic ? 'القرنية' : 'Cornea',
    provider: {
      '@id': `${siteUrl}/#clinic`,
    },
  };
}

export default async function SmilePage({ params }: PageProps) {
  const { lang } = await params;
  const locale = normalizeLocale(lang);
  const isArabic = locale === 'ar';
  const copy = pageCopy[locale];
  const siteUrl = getSiteUrl();
  const doctors = getLocalizedDoctors(locale);
  const procedureSchema = buildSmileProcedureSchema(locale, siteUrl);
  const whatsappUrl = whatsAppHref();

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
                  <ServiceIcon name="lasik" className="h-7 w-7" />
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
                <h2 className="text-3xl font-bold text-gray-950 dark:text-white">{copy.processTitle}</h2>
                <ol className="mt-5 grid gap-3 md:grid-cols-2">
                  {copy.processItems.map((item, index) => (
                    <li key={item} className="flex gap-3 leading-7 text-gray-700 dark:text-gray-300">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cyan-700 text-sm font-black text-white">
                        {index + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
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
                href={whatsappUrl ?? `mailto:${CLINIC_INFO.email}`}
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
