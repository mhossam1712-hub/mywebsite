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

const path = '/services/vitrectomy';
const serviceId = 'service-12';

const seoText = {
  title: {
    en: 'Vitrectomy Surgery in Alexandria',
    ar: 'جراحة استئصال الجسم الزجاجي في الإسكندرية',
  },
  description: {
    en: 'Vitrectomy surgery consultation for retinal and vitreous conditions at Abdalla Eye Clinic in Alexandria, Egypt.',
    ar: 'استشارة جراحة استئصال الجسم الزجاجي لأمراض الشبكية والجسم الزجاجي في عيادة عبد الله للعيون في الإسكندرية.',
  },
} as const;

const pageCopy = {
  en: {
    eyebrow: 'Retina & Vitreous Surgery',
    title: 'Vitrectomy consultation for retinal and vitreous conditions',
    intro:
      'Vitrectomy is a surgical procedure to treat certain retinal and vitreous conditions. At Abdalla Eye Clinic in Alexandria, a retinal evaluation determines whether vitrectomy or another approach is appropriate for your eye.',
    overviewTitle: 'What the Evaluation Covers',
    overview:
      'A retinal and vitreous evaluation includes retinal imaging, assessment of the vitreous, and review of your symptoms and vision history to determine the most appropriate treatment, including vitrectomy when indicated.',
    candidatesTitle: 'Who This Consultation Is For',
    candidates: [
      'Patients with retinal detachment or suspected retinal tears',
      'Patients with vitreous hemorrhage or significant floaters affecting vision',
      'Patients with complex diabetic retinopathy requiring surgical evaluation',
      'International patients seeking a retina and vitrectomy consultation while traveling to Alexandria',
    ],
    treatmentTitle: 'What May Be Discussed',
    treatmentItems: [
      'Retinal and vitreous imaging and evaluation',
      'Vitrectomy surgery evaluation for retinal and vitreous conditions',
      'Diabetic retinopathy assessment',
      'Post-operative retinal follow-up planning',
    ],
    internationalTitle: 'Planning a Visit From Outside Egypt',
    internationalText:
      'If you are traveling to Alexandria for a vitrectomy or retina consultation, WhatsApp the clinic to coordinate your visit and ask any questions before you book.',
    doctorTitle: 'Ophthalmologists at Abdalla Eye Clinic',
    linksTitle: 'Plan Your Visit',
    appointment: 'Book a Consultation',
    doctors: 'Meet Our Doctors',
    contact: 'Contact the Clinic',
    whatsapp: 'WhatsApp the Clinic',
    branches: 'Alexandria Branches',
    branchLinkPrefix: 'Visit',
    ctaTitle: 'Need a vitrectomy or retina evaluation?',
    ctaText: 'Book a consultation at Abdalla Eye Clinic in Alexandria for a retinal and vitreous evaluation.',
  },
  ar: {
    eyebrow: 'جراحات الشبكية والجسم الزجاجي',
    title: 'استشارة استئصال الجسم الزجاجي لأمراض الشبكية والجسم الزجاجي',
    intro:
      'استئصال الجسم الزجاجي إجراء جراحي لعلاج بعض أمراض الشبكية والجسم الزجاجي. في عيادة عبد الله للعيون بالإسكندرية، يحدد تقييم الشبكية ما إذا كانت هذه الجراحة أو طريقة أخرى مناسبة لحالتك.',
    overviewTitle: 'ماذا يشمل التقييم',
    overview:
      'يشمل تقييم الشبكية والجسم الزجاجي تصوير الشبكية، وتقييم الجسم الزجاجي، ومراجعة الأعراض وتاريخ النظر لتحديد العلاج الأنسب، بما في ذلك استئصال الجسم الزجاجي عند الحاجة.',
    candidatesTitle: 'لمن هذه الاستشارة',
    candidates: [
      'المرضى المصابون بانفصال الشبكية أو المشتبه في وجود تمزق بها',
      'من يعاني نزيفاً في الجسم الزجاجي أو عوائم كثيفة تؤثر على النظر',
      'مرضى اعتلال الشبكية السكري المتقدم الذين يحتاجون تقييماً جراحياً',
      'المرضى القادمون من خارج مصر لاستشارة الشبكية واستئصال الجسم الزجاجي أثناء زيارة الإسكندرية',
    ],
    treatmentTitle: 'ما قد تتم مناقشته',
    treatmentItems: [
      'تصوير وتقييم الشبكية والجسم الزجاجي',
      'تقييم جراحة استئصال الجسم الزجاجي لأمراض الشبكية والجسم الزجاجي',
      'تقييم اعتلال الشبكية السكري',
      'التخطيط لمتابعة الشبكية بعد الجراحة',
    ],
    internationalTitle: 'التخطيط لزيارة من خارج مصر',
    internationalText: 'إذا كنت تخطط للسفر إلى الإسكندرية لاستشارة استئصال الجسم الزجاجي أو الشبكية، تواصل مع العيادة عبر واتساب لتنسيق الزيارة والإجابة عن أي أسئلة قبل الحجز.',
    doctorTitle: 'أطباء العيون في عيادة عبد الله للعيون',
    linksTitle: 'خطط لزيارتك',
    appointment: 'احجز استشارة',
    doctors: 'تعرف على الأطباء',
    contact: 'تواصل مع العيادة',
    whatsapp: 'تواصل عبر واتساب',
    branches: 'فروع الإسكندرية',
    branchLinkPrefix: 'زيارة فرع',
    ctaTitle: 'تحتاج تقييم استئصال الجسم الزجاجي أو الشبكية؟',
    ctaText: 'احجز استشارة في عيادة عبد الله للعيون بالإسكندرية لتقييم الشبكية والجسم الزجاجي.',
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

function buildVitrectomyProcedureSchema(lang: string, siteUrl: string) {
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
    procedureType: 'Vitrectomy surgery evaluation',
    bodyLocation: isArabic ? 'الشبكية والجسم الزجاجي' : 'Retina and vitreous',
    provider: {
      '@id': `${siteUrl}/#clinic`,
    },
  };
}

export default async function VitrectomyPage({ params }: PageProps) {
  const { lang } = await params;
  const locale = normalizeLocale(lang);
  const isArabic = locale === 'ar';
  const copy = pageCopy[locale];
  const siteUrl = getSiteUrl();
  const doctors = getLocalizedDoctors(locale);
  const procedureSchema = buildVitrectomyProcedureSchema(locale, siteUrl);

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
                  <ServiceIcon name="retina" className="h-7 w-7" />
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
