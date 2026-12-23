import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import { MobileBottomActionBar } from '@/components/common/MobileBottomActionBar';
import { createRouteMetadata, serializeStructuredData } from '@/lib/seo';
import { buildPhysiciansPageSchema } from '@/lib/schema';
import { getDoctorImageAlt, getLocalizedDoctors } from '@/utils/localized-content';

type PageProps = {
  params: Promise<{ lang: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;

  return createRouteMetadata({ lang, path: '/doctors', route: 'doctors' });
}

export default async function DoctorsPage({ params }: PageProps) {
  const { lang } = await params;
  const t = await getTranslations({ locale: lang, namespace: 'doctors' });
  const doctors = getLocalizedDoctors(lang);
  const physiciansSchema = buildPhysiciansPageSchema(lang);

  return (
    <>
    <div className="py-12 md:py-24 bg-white dark:bg-gray-800 transition-colors duration-200">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeStructuredData(physiciansSchema) }}
      />
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">{t('title')}</h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">{t('subtitle')}</p>
        </div>

        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
          {doctors.map((doctor) => (
            <Card key={doctor.id} variant="elevated">
              <CardHeader>
                <div className="relative w-full aspect-square overflow-hidden rounded-lg mb-4 bg-gray-100 dark:bg-gray-800">
                  <Image
                    src={doctor.image}
                    alt={getDoctorImageAlt(doctor.id, doctor.name, lang)}
                    fill
                    loading="lazy"
                    sizes="(min-width: 768px) 384px, calc(100vw - 80px)"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{doctor.name}</h2>
                <p className="text-sm text-cyan-700 dark:text-cyan-300 font-medium mt-1">{doctor.specialty}</p>
              </CardHeader>
              <CardBody>
                <div className="space-y-3 text-sm mb-4">
                  {doctor.experience > 0 && (
                    <div>
                      <p className="text-gray-600 dark:text-gray-300 font-semibold">{t('experience')}:</p>
                      <p className="text-gray-700 dark:text-gray-300">
                        {lang === 'ar' ? `${doctor.experience} سنة` : `${doctor.experience} years`}
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-gray-600 dark:text-gray-300 font-semibold">{t('languages')}:</p>
                    <p className="text-gray-700 dark:text-gray-300">{doctor.languages.join(', ')}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 dark:text-gray-300 font-semibold">
                      {lang === 'ar' ? 'المؤهل:' : 'Qualification:'}
                    </p>
                    <p className="text-gray-700 dark:text-gray-300 text-xs">{doctor.qualification}</p>
                  </div>
                  <p className="text-gray-700 dark:text-gray-300 italic pt-2">{doctor.bio}</p>
                </div>

                <Link
                  href={`/${lang}/appointments`}
                  className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-cyan-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-cyan-800 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 dark:bg-cyan-600 dark:hover:bg-cyan-500 dark:focus:ring-offset-gray-950"
                >
                  {lang === 'ar' ? 'احجز مع الطبيب' : `Book with ${doctor.name.split(' ')[0]}`}
                </Link>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
    </div>
    <MobileBottomActionBar locale={lang} />
    </>
  );
}
