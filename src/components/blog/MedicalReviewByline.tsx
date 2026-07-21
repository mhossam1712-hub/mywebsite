type MedicalReviewBylineProps = {
  isArabic: boolean;
};

export function MedicalReviewByline({ isArabic }: MedicalReviewBylineProps) {
  return (
    <div
      className={`mt-8 flex items-start gap-3 rounded-lg border border-cyan-100 bg-cyan-50/60 px-4 py-3 text-sm dark:border-cyan-900/50 dark:bg-cyan-950/30 ${isArabic ? 'flex-row-reverse text-right' : ''}`}
    >
      <svg
        className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-300"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
        />
      </svg>
      <p className="text-slate-700 dark:text-gray-300">
        <span className="font-bold text-slate-950 dark:text-white">
          {isArabic ? 'مراجعة طبية بواسطة ' : 'Medically reviewed by '}
        </span>
        {isArabic ? 'د. محمد عبد الله' : 'Dr. Mohamed Abdalla'}
        {' · '}
        <span className="text-slate-500 dark:text-gray-400">
          {isArabic ? 'أخصائي طب وجراحة العيون، عيادة عبد الله للعيون' : 'Ophthalmologist, Abdalla Eye Clinic'}
        </span>
      </p>
    </div>
  );
}
