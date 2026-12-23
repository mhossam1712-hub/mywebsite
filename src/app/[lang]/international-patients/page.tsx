import type { Metadata } from 'next';
import Link from 'next/link';
import { Card, CardBody } from '@/components/common/Card';
import { MobileBottomActionBar } from '@/components/common/MobileBottomActionBar';
import { WhatsAppLink } from '@/components/common/WhatsAppLink';
import { CLINIC_BRANCHES } from '@/constants';
import { branchAreaName, whatsAppHref } from '@/lib/clinic';
import { getSiteUrl } from '@/lib/site-url';
import {
  buildFAQPageSchema,
  createRouteMetadata,
  normalizeLocale,
  serializeStructuredData,
} from '@/lib/seo';

type PageProps = {
  params: Promise<{ lang: string }>;
};

const path = '/international-patients';

const seoText = {
  title: {
    en: 'International Patients | Abdalla Eye Clinic, Alexandria',
    ar: 'المرضى الدوليون | عيادة عبد الله للعيون، الإسكندرية',
  },
  description: {
    en: 'Planning eye treatment in Alexandria, Egypt? Contact Abdalla Eye Clinic on WhatsApp, send your reports and scans, and get guidance on next steps before you travel.',
    ar: 'هل تخطط لعلاج العيون في الإسكندرية، مصر؟ تواصل مع عيادة عبد الله للعيون عبر واتساب، أرسل تقاريرك وفحوصاتك، واحصل على إرشادات حول الخطوات التالية قبل السفر.',
  },
} as const;

const treatmentCards = [
  { key: 'cataract', slugs: ['cataract-surgery'] },
  { key: 'glaucoma', slugs: ['glaucoma'] },
  { key: 'lasikSmile', slugs: ['lasik', 'smile'] },
  { key: 'keratoconus', slugs: ['keratoconus-corneal-surgery'] },
  { key: 'retina', slugs: ['retina', 'vitrectomy'] },
] as const;

const pageCopy = {
  en: {
    eyebrow: 'International Patients',
    h1: 'Ophthalmic Care in Alexandria, Egypt — for International Patients',
    heroText:
      "Abdalla Eye Clinic is based in Alexandria, Egypt, and welcomes patients from Saudi Arabia, the UAE, Kuwait, Qatar, Bahrain, Oman, Libya, and Sudan considering eye treatment here. Start by messaging the clinic on WhatsApp and sending your reports and scans — no need to travel before you've spoken with us.",
    heroCta: 'Send Your Reports & Scans on WhatsApp',
    journeyTitle: 'Your Path to Treatment, Step by Step',
    journey: [
      {
        title: 'Message the clinic on WhatsApp',
        text: 'Start a conversation directly with the clinic team.',
      },
      {
        title: 'Send any reports and scans you already have',
        text: 'Previous exams, prescriptions, or diagnostic imaging help the clinic understand your case.',
      },
      {
        title: 'Share the details of your case',
        text: "Describe your symptoms, history, and what you're looking for.",
      },
      {
        title: 'Receive initial guidance about your case and the recommended next steps',
        text: 'This is preliminary guidance based on what you share remotely, not a definitive diagnosis or treatment plan. A definitive diagnosis and treatment decision requires an in-person examination and, where appropriate, further investigations at the clinic.',
      },
      {
        title: 'Arrange your visit to Alexandria if needed',
        text: 'Once you have a clear picture of next steps, plan your consultation and treatment visit.',
      },
    ],
    doctorTitle: 'Who You’ll Be Treated By',
    doctors: [
      {
        name: 'Prof. Ahmed Hossam Abdalla',
        specialty: 'Professor of Ophthalmology, Founder of Abdalla Eye Clinic',
        bio: 'Extensive experience in cataract surgery, IOL selection, glaucoma diagnosis and management, LASIK candidacy assessment, and medical retinal care. Speaks Arabic and English.',
      },
      {
        name: 'Dr. Mohamed Hossam Abdalla',
        specialty: 'Ophthalmologist at Abdalla Eye Clinic',
        bio: 'Specialising in cataract surgery, refractive procedures, dry eye diagnosis and treatment, glaucoma monitoring, and paediatric eye care. He worked for two years in the United Kingdom as a consultant in glaucoma and cataract. Speaks Arabic and English.',
      },
    ],
    treatmentsTitle: 'Procedures for International Patients',
    treatmentsIntro:
      'Each treatment page has full clinical detail. This page focuses on how the international-patient process works — contact, share your case, get guidance, then plan your visit.',
    treatmentNames: {
      cataract: 'Cataract & Premium IOL',
      glaucoma: 'Glaucoma',
      lasikSmile: 'LASIK & SMILE',
      keratoconus: 'Keratoconus & Cornea',
      retina: 'Retina & Vitrectomy',
    },
    locationTitle: 'Abdalla Eye Clinic, Alexandria',
    hours: 'Open Saturday–Wednesday, 12:00 PM – 9:00 PM.',
    branchLinkPrefix: 'Visit',
    faqTitle: 'Common Questions from International Patients',
    faqs: [
      {
        question: 'Do I need to travel to Egypt to get a diagnosis?',
        answer:
          'You can start remotely — message the clinic on WhatsApp and send your reports and scans to get initial guidance. A definitive diagnosis and treatment decision requires an in-person examination and, where appropriate, further tests at the clinic in Alexandria.',
      },
      {
        question: 'What should I send before contacting the clinic?',
        answer:
          "Any existing medical reports, eye scans, prescriptions, or previous diagnoses you have. If you don't have any, you can still message the clinic to discuss your situation.",
      },
      {
        question: "Does sending my reports guarantee I'll be accepted for treatment?",
        answer:
          'No. Sending your reports lets the clinic give you initial guidance on next steps. Whether a specific treatment is appropriate for you can only be confirmed after an in-person examination.',
      },
      {
        question: 'How do I book a consultation as an international patient?',
        answer: 'Start on WhatsApp. The clinic team will guide you from there toward arranging a visit if appropriate.',
      },
    ],
    finalCtaTitle: 'Ready to Start?',
    finalCtaText: 'Send your reports and scans on WhatsApp and hear back from the clinic about your next steps.',
    finalCtaButton: 'Message the Clinic on WhatsApp',
    whatsappMessage:
      "Hello, I'm an international patient interested in eye treatment at Abdalla Eye Clinic in Alexandria. I'm contacting you from the international patients page. I'd like to share my case and any reports I have.",
  },
  ar: {
    eyebrow: 'المرضى الدوليون',
    h1: 'رعاية طبية لعيون المرضى الدوليين في الإسكندرية، مصر',
    heroText:
      'عيادة عبد الله للعيون تقع في الإسكندرية، مصر، وتستقبل مرضى من السعودية والإمارات والكويت وقطر والبحرين وعُمان وليبيا والسودان ممن يفكرون في العلاج هنا. ابدأ بالتواصل مع العيادة عبر واتساب وأرسل تقاريرك وفحوصاتك — لا حاجة للسفر قبل التحدث معنا.',
    heroCta: 'أرسل تقاريرك وفحوصاتك عبر واتساب',
    journeyTitle: 'رحلتك نحو العلاج، خطوة بخطوة',
    journey: [
      {
        title: 'تواصل معنا عبر واتساب',
        text: 'ابدأ حديثًا مباشرًا مع فريق العيادة.',
      },
      {
        title: 'أرسل التقارير والفحوصات المتوفرة لديك',
        text: 'أي فحوصات سابقة أو وصفات طبية أو صور تشخيصية تساعد العيادة على فهم حالتك.',
      },
      {
        title: 'شارك تفاصيل حالتك مع فريق العيادة',
        text: 'صف الأعراض والتاريخ المرضي وما تبحث عنه.',
      },
      {
        title: 'احصل على إرشادات مبدئية حول الخطوات التالية',
        text: 'هذه إرشادات أولية بناءً على ما تشاركه عن بُعد، وليست تشخيصًا نهائيًا أو خطة علاج محددة. يتطلب التشخيص النهائي وقرار العلاج فحصًا شخصيًا في العيادة، وقد يتطلب فحوصات إضافية عند الحاجة.',
      },
      {
        title: 'رتّب موعد زيارتك إلى الإسكندرية عند الحاجة',
        text: 'بعد أن تتضح لك الخطوات التالية، يمكنك تنظيم زيارتك للاستشارة والعلاج.',
      },
    ],
    doctorTitle: 'من سيتولى رعايتك',
    doctors: [
      {
        name: 'أ.د. أحمد حسام عبد الله',
        specialty: 'أستاذ طب وجراحة العيون، ومؤسس عيادة عبد الله للعيون',
        bio: 'خبرة واسعة في جراحة المياه البيضاء، واختيار العدسات داخل العين، وتشخيص وعلاج الجلوكوما (المياه الزرقاء)، وتقييم الترشح لعملية الليزك، ورعاية الشبكية الطبية. يتحدث العربية والإنجليزية.',
      },
      {
        name: 'د. محمد حسام عبد الله',
        specialty: 'طبيب عيون في عيادة عبد الله للعيون',
        bio: 'متخصص في جراحة المياه البيضاء، وعمليات تصحيح الإبصار، وتشخيص وعلاج جفاف العين، ومتابعة الجلوكوما، ورعاية عيون الأطفال. عمل لمدة عامين في المملكة المتحدة كاستشاري للمياه الزرقاء والمياه البيضاء. يتحدث العربية والإنجليزية.',
      },
    ],
    treatmentsTitle: 'العلاجات المتاحة للمرضى الدوليين',
    treatmentsIntro:
      'كل صفحة علاج تحتوي على التفاصيل الطبية الكاملة. هذه الصفحة تركّز على كيفية سير رحلة المريض الدولي — التواصل، مشاركة حالتك، الحصول على إرشادات، ثم تنظيم زيارتك.',
    treatmentNames: {
      cataract: 'المياه البيضاء والعدسات المتطورة',
      glaucoma: 'الجلوكوما (المياه الزرقاء)',
      lasikSmile: 'الليزك وسمايل',
      keratoconus: 'القرنية المخروطية والقرنية',
      retina: 'الشبكية واستئصال الجسم الزجاجي',
    },
    locationTitle: 'عيادة عبد الله للعيون، الإسكندرية',
    hours: 'مواعيد العمل: السبت إلى الأربعاء، من الساعة 12:00 ظهرًا حتى 9:00 مساءً.',
    branchLinkPrefix: 'زيارة فرع',
    faqTitle: 'أسئلة شائعة من المرضى الدوليين',
    faqs: [
      {
        question: 'هل أحتاج للسفر إلى مصر للحصول على تشخيص؟',
        answer:
          'يمكنك البدء عن بُعد — تواصل مع العيادة عبر واتساب وأرسل تقاريرك وفحوصاتك للحصول على إرشادات مبدئية. يتطلب التشخيص النهائي وقرار العلاج فحصًا شخصيًا، وقد يتطلب فحوصات إضافية في العيادة بالإسكندرية.',
      },
      {
        question: 'ماذا يجب أن أرسله قبل التواصل مع العيادة؟',
        answer:
          'أي تقارير طبية أو فحوصات للعين أو وصفات طبية أو تشخيصات سابقة لديك. إذا لم يكن لديك أي منها، يمكنك التواصل مع العيادة مباشرة لمناقشة حالتك.',
      },
      {
        question: 'هل إرسال تقاريري يضمن قبولي للعلاج؟',
        answer:
          'لا. إرسال تقاريرك يتيح للعيادة تقديم إرشادات مبدئية حول الخطوات التالية. لا يمكن تأكيد مدى مناسبة علاج معين لحالتك إلا بعد فحص شخصي.',
      },
      {
        question: 'كيف أحجز استشارة كمريض دولي؟',
        answer: 'ابدأ عبر واتساب. سيقوم فريق العيادة بإرشادك من هناك نحو تنظيم الزيارة إذا كانت مناسبة.',
      },
    ],
    finalCtaTitle: 'جاهز للبدء؟',
    finalCtaText: 'أرسل تقاريرك وفحوصاتك عبر واتساب واحصل على رد من العيادة حول خطواتك التالية.',
    finalCtaButton: 'تواصل مع العيادة عبر واتساب',
    whatsappMessage:
      'مرحبًا، أنا مريض دولي مهتم بعلاج العيون في عيادة عبد الله للعيون بالإسكندرية. أتواصل معكم من صفحة المرضى الدوليين. أود مشاركة حالتي وأي تقارير متوفرة لدي.',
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

const slugLinkLabels = {
  en: {
    'cataract-surgery': 'Cataract Surgery',
    glaucoma: 'Glaucoma Treatment',
    lasik: 'LASIK Surgery',
    smile: 'SMILE Vision Correction',
    'keratoconus-corneal-surgery': 'Keratoconus & Corneal Surgery',
    retina: 'Retina Care',
    vitrectomy: 'Vitrectomy',
  },
  ar: {
    'cataract-surgery': 'جراحة المياه البيضاء',
    glaucoma: 'علاج الجلوكوما',
    lasik: 'جراحة الليزك',
    smile: 'تصحيح النظر بتقنية سمايل',
    'keratoconus-corneal-surgery': 'القرنية المخروطية وجراحات القرنية',
    retina: 'علاج الشبكية',
    vitrectomy: 'استئصال الجسم الزجاجي',
  },
} as const;

export default async function InternationalPatientsPage({ params }: PageProps) {
  const { lang } = await params;
  const locale = normalizeLocale(lang);
  const isArabic = locale === 'ar';
  const copy = pageCopy[locale];
  const siteUrl = getSiteUrl();
  const whatsappHref = whatsAppHref(copy.whatsappMessage);

  const faqSchema = buildFAQPageSchema({
    faqs: copy.faqs.map((faq, index) => ({
      id: `intl-faq-${index}`,
      question: faq.question,
      answer: faq.answer,
      category: 'international-patients',
    })),
    locale,
    siteUrl,
    path,
  });

  return (
    <>
      <div className="bg-gray-50 py-12 transition-colors duration-200 dark:bg-gray-900 md:py-20">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeStructuredData(faqSchema) }}
        />

        <div className="mx-auto max-w-7xl px-4">
          {/* Hero */}
          <section className={isArabic ? 'text-right' : 'text-left'}>
            <span className="eyebrow mb-5">{copy.eyebrow}</span>
            <h1 className="max-w-4xl text-4xl font-black leading-tight text-gray-950 dark:text-white md:text-6xl">
              {copy.h1}
            </h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-gray-700 dark:text-gray-300">{copy.heroText}</p>
            <div className={`mt-7 flex ${isArabic ? 'justify-end' : ''}`}>
              {whatsappHref && (
                <WhatsAppLink
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center justify-center rounded-lg bg-emerald-600 px-6 py-3 font-bold text-white shadow-sm transition-colors hover:bg-emerald-700"
                >
                  {copy.heroCta}
                </WhatsAppLink>
              )}
            </div>
          </section>

          {/* Patient journey */}
          <section className="mt-12">
            <Card>
              <CardBody className={isArabic ? 'text-right' : 'text-left'}>
                <h2 className="text-3xl font-bold text-gray-950 dark:text-white">{copy.journeyTitle}</h2>
                <ol className="mt-6 space-y-5">
                  {copy.journey.map((step, index) => (
                    <li key={step.title} className="flex gap-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-700 text-sm font-black text-white">
                        {index + 1}
                      </span>
                      <div>
                        <p className="font-bold text-gray-950 dark:text-white">{step.title}</p>
                        <p className="mt-1 leading-7 text-gray-700 dark:text-gray-300">{step.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </CardBody>
            </Card>
          </section>

          {/* Doctor credibility */}
          <section className="mt-12">
            <h2 className={`text-3xl font-bold text-gray-950 dark:text-white ${isArabic ? 'text-right' : 'text-left'}`}>
              {copy.doctorTitle}
            </h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {copy.doctors.map((doctor) => (
                <Card key={doctor.name}>
                  <CardBody className={isArabic ? 'text-right' : 'text-left'}>
                    <p className="font-black text-gray-950 dark:text-white">{doctor.name}</p>
                    <p className="text-sm font-semibold text-cyan-800 dark:text-cyan-200">{doctor.specialty}</p>
                    <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-300">{doctor.bio}</p>
                  </CardBody>
                </Card>
              ))}
            </div>
          </section>

          {/* Treatments */}
          <section className="mt-12">
            <h2 className={`text-3xl font-bold text-gray-950 dark:text-white ${isArabic ? 'text-right' : 'text-left'}`}>
              {copy.treatmentsTitle}
            </h2>
            <p className={`mt-3 max-w-3xl leading-7 text-gray-700 dark:text-gray-300 ${isArabic ? 'text-right' : 'text-left'}`}>
              {copy.treatmentsIntro}
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {treatmentCards.map((card) => (
                <div
                  key={card.key}
                  className={`rounded-lg border border-cyan-100 bg-white p-5 shadow-sm dark:border-cyan-900/70 dark:bg-gray-950 ${isArabic ? 'text-right' : 'text-left'}`}
                >
                  <p className="font-black text-gray-950 dark:text-white">{copy.treatmentNames[card.key]}</p>
                  <div className={`mt-3 flex flex-wrap gap-x-4 gap-y-2 ${isArabic ? 'justify-end' : ''}`}>
                    {card.slugs.map((slug) => (
                      <Link
                        key={slug}
                        href={`/${locale}/services/${slug}`}
                        className="inline-flex items-center gap-1 text-sm font-bold text-cyan-700 hover:text-cyan-900 hover:underline dark:text-cyan-300 dark:hover:text-white"
                      >
                        <span>{slugLinkLabels[locale][slug]}</span>
                        <span aria-hidden="true">{isArabic ? '←' : '→'}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Location */}
          <section className="mt-12">
            <h2 className={`text-3xl font-bold text-gray-950 dark:text-white ${isArabic ? 'text-right' : 'text-left'}`}>
              {copy.locationTitle}
            </h2>
            <p className={`mt-2 leading-7 text-gray-700 dark:text-gray-300 ${isArabic ? 'text-right' : 'text-left'}`}>
              {copy.hours}
            </p>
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

          {/* FAQ */}
          <section className="mt-12">
            <h2 className={`text-3xl font-bold text-gray-950 dark:text-white ${isArabic ? 'text-right' : 'text-left'}`}>
              {copy.faqTitle}
            </h2>
            <div className="mt-6 space-y-4">
              {copy.faqs.map((faq) => (
                <details
                  key={faq.question}
                  className={`rounded-lg border border-cyan-100 bg-white p-5 shadow-sm dark:border-cyan-900/70 dark:bg-gray-950 ${isArabic ? 'text-right' : 'text-left'}`}
                >
                  <summary className="cursor-pointer font-bold text-gray-950 dark:text-white">
                    {faq.question}
                  </summary>
                  <p className="mt-3 leading-7 text-gray-700 dark:text-gray-300">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>

          {/* Final CTA */}
          <section className={`mt-12 rounded-lg bg-cyan-700 p-6 text-white shadow-elegant md:p-8 ${isArabic ? 'text-right' : 'text-left'}`}>
            <h2 className="text-3xl font-black">{copy.finalCtaTitle}</h2>
            <p className="mt-3 max-w-3xl leading-7 text-cyan-50">{copy.finalCtaText}</p>
            <div className={`mt-6 flex ${isArabic ? 'justify-end' : ''}`}>
              {whatsappHref && (
                <WhatsAppLink
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center justify-center rounded-lg bg-white px-6 py-3 font-bold text-cyan-950 shadow-sm transition-colors hover:bg-cyan-50"
                >
                  {copy.finalCtaButton}
                </WhatsAppLink>
              )}
            </div>
          </section>
        </div>
      </div>
      <MobileBottomActionBar locale={locale} />
    </>
  );
}
