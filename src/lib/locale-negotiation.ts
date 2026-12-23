import { DEFAULT_LOCALE, LOCALES, type Locale } from '@/i18n/config';

type ParsedPreference = {
  tag: string;
  primary: string;
  q: number;
  index: number;
};

function parseAcceptLanguage(header: string | null | undefined): ParsedPreference[] {
  if (!header) return [];

  const preferences: ParsedPreference[] = [];

  header.split(',').forEach((rawPart, index) => {
    const trimmed = rawPart.trim();
    if (!trimmed) return;

    const [rawTag, ...params] = trimmed.split(';').map((segment) => segment.trim());
    const tag = rawTag.toLowerCase();
    if (!tag || !/^(?:\*|[a-z]{2,3}(?:-[a-z0-9]{1,8})*)$/.test(tag)) return;

    let q = 1;
    for (const param of params) {
      const match = /^q=([0-9]+(?:\.[0-9]+)?)$/i.exec(param);
      if (match) {
        const parsed = Number(match[1]);
        if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
          return;
        }
        q = parsed;
      }
    }

    const primary = tag === '*' ? '*' : tag.split('-')[0];
    preferences.push({ tag, primary, q, index });
  });

  return preferences;
}

/**
 * Negotiates the best supported locale ('en' | 'ar') from an HTTP Accept-Language header
 * following RFC 9110 quality value (q-value) semantics.
 * - Explicitly excluded languages (q=0) are never selected.
 * - Higher q-values win regardless of header order (e.g. `ar;q=0.5, en;q=0.9` -> 'en').
 * - Ties preserve client order; defaults to DEFAULT_LOCALE ('en') when unspecified or tied.
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale {
  const preferences = parseAcceptLanguage(acceptLanguage);
  if (preferences.length === 0) return DEFAULT_LOCALE;

  const scores = new Map<Locale, { q: number; index: number }>();

  for (const locale of LOCALES) {
    // Specific tag matches take precedence over wildcard '*'
    const directMatches = preferences.filter((pref) => pref.primary === locale);

    if (directMatches.length > 0) {
      // If any direct match has q > 0, pick the highest q (earliest on tie).
      // If all direct matches have q === 0, the locale is explicitly disallowed.
      const bestDirect = directMatches.reduce((best, current) => {
        if (current.q > best.q) return current;
        if (current.q === best.q && current.index < best.index) return current;
        return best;
      });
      scores.set(locale, { q: bestDirect.q, index: bestDirect.index });
      continue;
    }

    const wildcard = preferences.find((pref) => pref.tag === '*');
    if (wildcard && wildcard.q > 0) {
      scores.set(locale, { q: wildcard.q, index: wildcard.index });
    }
  }

  let winner: Locale | null = null;
  let bestScore = { q: 0, index: Number.POSITIVE_INFINITY };

  for (const locale of LOCALES) {
    const score = scores.get(locale);
    if (!score || score.q <= 0) continue;

    if (
      score.q > bestScore.q ||
      (score.q === bestScore.q && score.index < bestScore.index)
    ) {
      winner = locale;
      bestScore = score;
    }
  }

  return winner ?? DEFAULT_LOCALE;
}
