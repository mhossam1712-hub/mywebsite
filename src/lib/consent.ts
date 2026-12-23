export const CONSENT_STORAGE_KEY = 'abdalla_privacy_consent_v1';
export const CONSENT_CHANGE_EVENT = 'abdalla:consent-change';
export const CONSENT_OPEN_EVENT = 'abdalla:consent-open';

const TRACKING_COOKIE_PREFIXES = ['_ga', '_gid', '_gat', '_gcl_', '_fbp', '_fbc', '_clck', '_clsk'];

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

export function clearTrackingCookies(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const cookieNames = document.cookie
    .split(';')
    .map((entry) => entry.trim().split('=')[0])
    .filter((name) => Boolean(name) && TRACKING_COOKIE_PREFIXES.some((prefix) => name.startsWith(prefix)));

  const hostname = window.location.hostname;
  const hostParts = hostname.split('.');
  const rootDomain = hostParts.length >= 2 ? `.${hostParts.slice(-2).join('.')}` : '';

  for (const name of cookieNames) {
    document.cookie = `${name}=; Max-Age=0; path=/; SameSite=Lax`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=${hostname}; SameSite=Lax`;
    if (rootDomain) {
      document.cookie = `${name}=; Max-Age=0; path=/; domain=${rootDomain}; SameSite=Lax`;
    }
  }
}

export function syncVendorConsentState(
  next: { analytics: boolean; advertising: boolean },
  previous: PrivacyConsent | null
): void {
  if (typeof window === 'undefined') return;

  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-93E9P6WSJT';
  const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || 'AW-18201356226';

  // Official Google Analytics kill-switch immediately halts hits in the current runtime.
  window[`ga-disable-${gaId}`] = !next.analytics;
  window[`ga-disable-${adsId}`] = !next.advertising;

  const consentPayload = {
    analytics_storage: next.analytics ? 'granted' : 'denied',
    ad_storage: next.advertising ? 'granted' : 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  };

  if (typeof window.gtag === 'function') {
    window.gtag('consent', 'update', consentPayload);
  }

  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({
      event: 'abdalla_consent_update',
      consent_analytics: next.analytics,
      consent_advertising: next.advertising,
    });
  }

  if (typeof window.fbq === 'function') {
    window.fbq('consent', next.advertising ? 'grant' : 'revoke');
  }

  if (typeof window.clarity === 'function') {
    window.clarity('consent', next.analytics);
  }

  const revokedAnalytics = previous?.analytics === true && !next.analytics;
  const revokedAdvertising = previous?.advertising === true && !next.advertising;

  if (revokedAnalytics || revokedAdvertising) {
    clearTrackingCookies();
    // Flush queued dataLayer commands if analytics is fully revoked.
    if (!next.analytics && Array.isArray(window.dataLayer)) {
      window.dataLayer.length = 0;
    }

    // If any third-party script already executed in this page lifetime, reload cleanly
    // so lingering third-party runtime listeners/timers cannot continue collecting.
    if (window.__abdallaTrackersLoaded) {
      window.location.reload();
    }
  }
}

export function writeStoredConsent(
  next: { analytics: boolean; advertising: boolean },
  options: { skipReload?: boolean } = {}
): PrivacyConsent {
  const previous = readStoredConsent();
  const consent: PrivacyConsent = {
    analytics: Boolean(next.analytics),
    advertising: Boolean(next.advertising),
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    cachedRawConsent = undefined;
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
    } catch {
      // Ignore storage quota or private-mode restrictions.
    }

    window.dispatchEvent(new CustomEvent<PrivacyConsent>(CONSENT_CHANGE_EVENT, { detail: consent }));

    if (options.skipReload) {
      const prevLoaded = window.__abdallaTrackersLoaded;
      window.__abdallaTrackersLoaded = false;
      syncVendorConsentState(consent, previous);
      window.__abdallaTrackersLoaded = prevLoaded;
    } else {
      syncVendorConsentState(consent, previous);
    }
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

// Stable snapshot cache for React useSyncExternalStore.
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

  const handleLocal = () => {
    cachedRawConsent = undefined;
    callback();
  };

  const handleCrossTab = (event: StorageEvent) => {
    if (event.key !== CONSENT_STORAGE_KEY) return;
    const prev = cachedParsedConsent;
    cachedRawConsent = undefined;
    const next = readStoredConsent() ?? DEFAULT_CONSENT;
    syncVendorConsentState(next, prev);
    callback();
  };

  window.addEventListener(CONSENT_CHANGE_EVENT, handleLocal);
  window.addEventListener('storage', handleCrossTab);

  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, handleLocal);
    window.removeEventListener('storage', handleCrossTab);
  };
}
