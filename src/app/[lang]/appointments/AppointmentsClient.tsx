'use client';

import { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/common/Button';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import { Input, Select, Textarea } from '@/components/common/Input';
import { APPOINTMENT_TIME_SLOTS, CLINIC_BRANCHES, CLINIC_INFO } from '@/constants';
import { trackPhoneIntent, trackWhatsAppIntent } from '@/lib/analytics';
import {
  appointmentEmailFallbackHref,
  branchAppointmentName,
  phoneHref,
  whatsAppHref,
} from '@/lib/clinic';
import { getLocalizedServices } from '@/utils/localized-content';

interface AppointmentsClientProps {
  locale: string;
  initialServiceId?: string;
}

interface AppointmentFormData {
  name: string;
  phone: string;
  branch: string;
  serviceId: string;
  date: string;
  time?: string;
  message?: string;
}

function getCairoTodayDate(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function buildAppointmentMessage(data: AppointmentFormData, branchName: string, serviceName: string, locale: string) {
  const isArabic = locale === 'ar';
  const message = isArabic
    ? [
        'طلب حجز موعد جديد',
        `الاسم: ${data.name}`,
        `الهاتف: ${data.phone}`,
        `الفرع: ${branchName}`,
        `الخدمة: ${serviceName}`,
        `التاريخ المفضل: ${data.date}`,
        data.time ? `الوقت المفضل: ${data.time}` : null,
        data.message ? `الرسالة: ${data.message}` : null,
      ]
    : [
        'New appointment request',
        `Name: ${data.name}`,
        `Phone: ${data.phone}`,
        `Branch: ${branchName}`,
        `Service: ${serviceName}`,
        `Preferred date: ${data.date}`,
        data.time ? `Preferred time: ${data.time}` : null,
        data.message ? `Message: ${data.message}` : null,
      ];

  return message.filter(Boolean).join('\n');
}

function buildAppointmentUrl(message: string) {
  return whatsAppHref(message) ?? appointmentEmailFallbackHref(message);
}

export default function AppointmentsClient({ locale, initialServiceId }: AppointmentsClientProps) {
  const t = useTranslations();
  const services = useMemo(() => getLocalizedServices(locale), [locale]);
  const selectedServiceId = services.some((service) => service.id === initialServiceId) ? initialServiceId : undefined;
  const today = useMemo(() => getCairoTodayDate(), []);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<AppointmentFormData>({
    defaultValues: {
      serviceId: selectedServiceId,
      branch: CLINIC_BRANCHES[0]?.slug,
    },
  });
  const [submitStatus, setSubmitStatus] = useState<{
    type: 'ready' | 'error' | null;
    message: string;
    appointmentUrl?: string;
    emailFallbackUrl?: string;
  }>({ type: null, message: '' });

  const onSubmit = (data: AppointmentFormData) => {
    setSubmitStatus({ type: null, message: '' });
    try {
      const branch = CLINIC_BRANCHES.find((item) => item.slug === data.branch);
      const branchName = branch ? branchAppointmentName(branch, locale) : data.branch;
      const serviceName = services.find((service) => service.id === data.serviceId)?.name ?? data.serviceId;
      const appointmentMessage = buildAppointmentMessage(data, branchName, serviceName, locale);
      const appointmentUrl = buildAppointmentUrl(appointmentMessage);
      const emailFallbackUrl = appointmentEmailFallbackHref(appointmentMessage);

      // Fire only a consent-gated, non-health WhatsApp handoff intent event.
      // Never send patient phone numbers, service names, or ad conversions before real booking confirmation.
      trackWhatsAppIntent('appointment_form');

      // Note: window.open(..., 'noopener,noreferrer') returns null in modern browsers even when the tab opens,
      // so always keep the direct WhatsApp, Call, and Email actions prominently visible without claiming a popup block.
      window.open(appointmentUrl, '_blank', 'noopener,noreferrer');

      setSubmitStatus({
        type: 'ready',
        message: t('appointment.success'),
        appointmentUrl,
        emailFallbackUrl,
      });
      reset();
    } catch {
      setSubmitStatus({
        type: 'error',
        message: t('appointment.error'),
      });
    }
  };

  const isArabic = locale === 'ar';

  if (submitStatus.type === 'ready') {
    return (
      <div className="pb-12 md:pb-24 bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
        <div className="max-w-2xl mx-auto px-4 pt-6">
          <Card>
            <CardBody>
              <div className="flex flex-col items-center gap-6 py-6 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                  <svg className="h-8 w-8 text-emerald-700 dark:text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-950 dark:text-white">
                    {isArabic
                      ? 'خطوة أخيرة: أرسل رسالة واتساب لطلب موعدك'
                      : 'Almost done: send your WhatsApp message'}
                  </h2>
                  <p className="mt-2 text-slate-600 dark:text-gray-300">
                    {submitStatus.message}
                  </p>
                </div>

                {/* Clear status notice: request is not sent or confirmed until sent in WhatsApp */}
                <div className="w-full rounded-lg border border-amber-200 bg-amber-50 p-4 text-start dark:border-amber-900/60 dark:bg-amber-950/30">
                  <p className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                    {isArabic
                      ? 'لم يتم إرسال أو تأكيد موعدك بعد. يرجى فتح واتساب والضغط على «إرسال» ليقوم فريق العيادة بتأكيد الموعد والفرع معك.'
                      : 'Your request is not sent or confirmed yet. Open WhatsApp and press Send so our clinic team can reply and confirm your appointment.'}
                  </p>
                  <p className="mt-2 text-xs font-medium text-amber-900 dark:text-amber-200">
                    {isArabic
                      ? 'إذا لم يفتح واتساب تلقائياً، اضغط على الزر أدناه لفتح الرسالة الجاهزة أو تواصل معنا بالهاتف أو البريد الإلكتروني.'
                      : 'If WhatsApp did not open automatically, use the button below to open your pre-filled message, or reach us by phone or email.'}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {submitStatus.appointmentUrl && (
                      <a
                        href={submitStatus.appointmentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                      >
                        {isArabic ? 'فتح واتساب لإرسال الطلب' : 'Open WhatsApp to Send Request'}
                      </a>
                    )}
                    <a
                      href={`tel:${phoneHref(CLINIC_INFO.phone)}`}
                      onClick={() => trackPhoneIntent('appointment_fallback')}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg border border-cyan-200 bg-white px-4 py-2.5 text-sm font-bold text-cyan-900 transition-colors hover:bg-cyan-50 dark:border-cyan-800 dark:bg-slate-900 dark:text-cyan-100"
                    >
                      {isArabic ? `اتصال: ${CLINIC_INFO.phone}` : `Call ${CLINIC_INFO.phone}`}
                    </a>
                    {submitStatus.emailFallbackUrl && (
                      <a
                        href={submitStatus.emailFallbackUrl}
                        className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {isArabic ? 'إرسال بالبريد الإلكتروني' : 'Send via Email'}
                      </a>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSubmitStatus({ type: null, message: '' })}
                  className="text-sm font-semibold text-cyan-700 underline underline-offset-4 hover:text-cyan-900 dark:text-cyan-300"
                >
                  {isArabic ? 'تعديل أو تجهيز طلب آخر' : 'Prepare another request'}
                </button>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-12 md:pb-24 bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
      <div className="max-w-2xl mx-auto px-4 pt-6">
        {/* Trust signals & honest WhatsApp handoff explanation */}
        <div className="mb-6 rounded-lg border border-cyan-100 bg-cyan-50/80 px-4 py-3 dark:border-cyan-900/60 dark:bg-cyan-950/20">
          <p className="text-sm font-medium text-cyan-900 dark:text-cyan-100">
            {isArabic
              ? 'مفتوح السبت–الأربعاء، ١٢ ظهرًا – ٩ مساءً (توقيت القاهرة) · فرعان في الإسكندرية (سموحة ومحطة الرمل) · يتم تجهيز رسالة واتساب لتأكيد الحجز مباشرة مع العيادة'
              : 'Open Sat–Wed, 12PM–9PM (Cairo time) · Two branches in Alexandria (Smouha & Raml Station) · Prepares a WhatsApp message to request and confirm your appointment directly with the clinic'}
          </p>
        </div>

        <Card>
          <CardHeader
            subtitle={t('appointment.form_subtitle')}
          />
          <CardBody>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate data-clarity-mask="true">
              {submitStatus.type === 'error' && (
                <div className="p-4 rounded-lg transition-colors duration-200 bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200">
                  {submitStatus.message}
                </div>
              )}

              <Input
                label={t('appointment.name')}
                autoComplete="name"
                {...register('name', {
                  required: t('validation.name_required'),
                })}
                error={errors.name?.message}
              />

              <Input
                type="tel"
                label={t('appointment.phone')}
                autoComplete="tel"
                inputMode="tel"
                {...register('phone', {
                  required: t('validation.phone_required'),
                  validate: (value) => value.replace(/\D/g, '').length >= 7 || t('validation.phone_invalid'),
                })}
                error={errors.phone?.message}
              />

              <Select
                label={t('appointment.branch')}
                options={CLINIC_BRANCHES.map((branch) => ({
                  value: branch.slug,
                  label: branchAppointmentName(branch, locale),
                }))}
                {...register('branch', {
                  required: t('validation.branch_required'),
                })}
                error={errors.branch?.message}
              />

              <Select
                label={t('appointment.service')}
                options={services.map((svc) => ({
                  value: svc.id,
                  label: svc.name,
                }))}
                {...register('serviceId', {
                  required: t('validation.service_required'),
                })}
                error={errors.serviceId?.message}
              />

              <Input
                type="date"
                label={t('appointment.date')}
                min={today}
                {...register('date', {
                  required: t('validation.date_required'),
                  validate: (value) => value >= today || t('validation.date_invalid'),
                })}
                error={errors.date?.message}
              />

              <Select
                label={`${t('appointment.time')} ${isArabic ? '(اختياري)' : '(optional)'}`}
                options={[
                  { value: '', label: isArabic ? 'أي وقت متاح' : 'Any available time' },
                  ...APPOINTMENT_TIME_SLOTS.map((time) => ({ value: time, label: time })),
                ]}
                {...register('time')}
                error={errors.time?.message}
              />

              <Textarea
                label={t('appointment.message')}
                rows={4}
                {...register('message', {
                  maxLength: {
                    value: 500,
                    message: t('validation.message_too_long'),
                  },
                })}
                placeholder={t('appointment.message_placeholder')}
                error={errors.message?.message}
              />

              <div className="space-y-2">
                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  isLoading={isSubmitting}
                >
                  {t('appointment.submit')}
                </Button>
                <p className="text-center text-xs leading-5 text-slate-600 dark:text-slate-400">
                  {isArabic
                    ? 'بالضغط على «متابعة إلى واتساب» يتم فتح رسالة جاهزة على جهازك فقط — لا يتم إرسال أو تأكيد الحجز حتى تضغط إرسال في واتساب.'
                    : 'Clicking "Continue to WhatsApp" prepares a message on your device — your appointment is not sent or confirmed until you press Send in WhatsApp.'}
                </p>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
