import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { negotiateLocale } from '@/lib/locale-negotiation';

// Negotiate locale from Accept-Language (with RFC 9110 q-value handling) so visitors
// land on /ar or /en in a single redirect hop without affecting [lang] layouts.
export default async function RootPage() {
  const requestHeaders = await headers();
  const locale = negotiateLocale(requestHeaders.get('accept-language'));

  redirect(`/${locale}`);
}
