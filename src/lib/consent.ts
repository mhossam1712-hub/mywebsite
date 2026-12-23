export const CONSENT_STORAGE_KEY = 'abdalla_privacy_consent_v1';
export const CONSENT_CHANGE_EVENT = 'abdalla:consent-change';
export const CONSENT_OPEN_EVENT = 'abdalla:consent-open';

export interface PrivacyConsent {
  analytics: boolean;
  advertising: boolean;
  updatedAt: string;
}

export const DEFAULT_CONSENT: PrivacyConsent = {
  analytics: false,
  advertising: false,
  updatedAt: '',
};

export function readStoredConsent(): PrivacyConsent | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<PrivacyConsent>;
    if (typeof parsed.analytics !== 'boolean' || typeof parsed.advertising !== 'boolean') {
      return null;
    }

    return {
      analytics: parsed.analytics,
      advertising: parsed.advertising,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return null;
  }
}

export function writeStoredConsent(next: { analytics: boolean; advertising: boolean }): PrivacyConsent {
  const consent: PrivacyConsent = {
    analytics: Boolean(next.analytics),
    advertising: Boolean(next.advertising),
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
    } catch {
      // Ignore storage quota or private-mode restrictions.
    }

    window.dispatchEvent(new CustomEvent<PrivacyConsent>(CONSENT_CHANGE_EVENT, { detail: consent }));
  }

  return consent;
}

export function hasAnalyticsConsent(): boolean {
  return readStoredConsent()?.analytics === true;
}

export function hasAdvertisingConsent(): boolean {
  return readStoredConsent()?.advertising === true;
}

export function openConsentPreferences(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CONSENT_OPEN_EVENT));
}

// Stable snapshot cache for React useSyncExternalStore (avoids infinite re-renders
// from fresh object identities and avoids setState inside useEffect).
let cachedRawConsent: string | null | undefined;
let cachedParsedConsent: PrivacyConsent | null = null;

export function getConsentSnapshot(): PrivacyConsent | null {
  if (typeof window === 'undefined') return null;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    raw = null;
  }

  if (raw === cachedRawConsent) {
    return cachedParsedConsent;
  }

  cachedRawConsent = raw;
  cachedParsedConsent = readStoredConsent();
  return cachedParsedConsent;
}

export function getServerConsentSnapshot(): PrivacyConsent | null {
  return null;
}

export function subscribeConsent(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handler = () => {
    cachedRawConsent = undefined;
    callback();
  };

  window.addEventListener(CONSENT_CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);

  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
