/** Public URL helpers (build-time defaults + current browser host). */
import { securePublicUrl } from "./url-policy";

export { securePublicUrl } from "./url-policy";

function viteEnv(name: string): string | undefined {
  const value = import.meta.env[name];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function resolveSiteOrigin(): string | undefined {
  const raw = viteEnv("VITE_APP_URL");
  if (!raw) return undefined;
  try {
    return securePublicUrl(raw, "VITE_APP_URL", true);
  } catch {
    return undefined;
  }
}

function resolvePortalUrl(envName: string, fallbackPath: string): string {
  const raw = viteEnv(envName);
  if (!raw) return fallbackPath;
  if (raw.startsWith("/")) return raw;
  try {
    return securePublicUrl(raw, envName) ?? fallbackPath;
  } catch {
    return fallbackPath;
  }
}

export const configuredSiteOrigin = resolveSiteOrigin();

/** Prefer `window.location.origin` when the app is served on its public host. */
export function activeSiteOrigin(): string {
  if (typeof window !== "undefined" && window.location.origin) {
    return window.location.origin;
  }
  return configuredSiteOrigin ?? "https://raad.af";
}

/** Same-host paths unless VITE_PORTAL_* overrides (no domain split by default). */
export const portalLoginUrl = resolvePortalUrl("VITE_PORTAL_LOGIN_URL", "/login");
export const portalRegisterUrl = resolvePortalUrl("VITE_PORTAL_REGISTER_URL", "/register");