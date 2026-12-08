import {CONSENT_KEY, APPEARANCE_KEY, parseConsent, rememberedTheme, type Consent} from './consent-policy';

type Preferences = {theme: string; consent: Consent | null; storageError: boolean};
const serverSnapshot: Preferences = {theme: 'motion', consent: null, storageError: false};
let snapshot: Preferences | undefined;
const listeners = new Set<() => void>();
function read(): Preferences {
  try {
    const consent = parseConsent(localStorage.getItem(CONSENT_KEY));
    return {consent, theme: rememberedTheme(consent, consent?.preferences ? localStorage.getItem(APPEARANCE_KEY) : null), storageError: false};
  } catch { return {...serverSnapshot, storageError: true}; }
}
function notify() { listeners.forEach(listener => listener()); }
export const getServerPreferences = () => serverSnapshot;
export function getPreferences() { return snapshot ??= read(); }
export function subscribePreferences(listener: () => void) {
  listeners.add(listener);
  const changed = (event: StorageEvent) => {
    if (event.key === null || event.key === CONSENT_KEY || event.key === APPEARANCE_KEY) { snapshot = read(); notify(); }
  };
  window.addEventListener('storage', changed);
  // Revoke a stale optional record even if consent was removed in another tab.
  try { if (!getPreferences().consent?.preferences) localStorage.removeItem(APPEARANCE_KEY); } catch { /* read() already exposes storage failure */ }
  return () => { listeners.delete(listener); window.removeEventListener('storage', changed); };
}
export function savePreferences(theme: string, consent: Consent | null) {
  let storageError = false;
  try {
    if (consent) localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
    if (consent?.preferences) localStorage.setItem(APPEARANCE_KEY, theme);
    else localStorage.removeItem(APPEARANCE_KEY);
  } catch { storageError = true; }
  snapshot = {theme, consent, storageError}; notify();
}
