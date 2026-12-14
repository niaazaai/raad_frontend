import { useLayoutEffect } from "react";
import { useLayoutStore } from "@/store/layout/layoutStore";

export type AppSurface = "marketing" | "portal";

/** `data-*` keys the marketing shell sets on `<html>` and must clear when leaving. */
const MARKETING_HTML_ATTRS = [
  "appearance",
  "motion",
  "scrolled",
  "pageVisible",
  "introUntil",
  "routeEnterAfter",
  "intro",
  "routeFamily",
  "themeTransition",
  "cinematic",
] as const;

/** URL prefixes for the IMS portal (admin, student app, auth, public course view). */
const PORTAL_PATH_PREFIXES = [
  "/dashboard",
  "/student",
  "/learn/",
  "/settings",
  "/login",
  "/verify-email",
  "/unauthorized",
  "/finance",
  "/reports/",
  "/users",
  "/roles",
  "/permissions",
  "/activity-log",
  "/classes",
  "/attendance",
  "/instructors",
  "/course/",
] as const;

function normalizePath(pathname: string): string {
  const path = pathname.split("?")[0].split("#")[0];
  if (path === "/") return "/";
  return path.replace(/\/+$/, "") || "/";
}

/** Exact staff URLs. Child paths such as /blogs/12 stay on the public website. */
const PORTAL_EXACT_PATHS = new Set(["/blogs", "/students"]);

let appSurfaceOverride: AppSurface | null = null;

export function setAppSurfaceOverride(surface: AppSurface | null): void {
  appSurfaceOverride = surface;
}

export function resolveAppSurface(pathname: string): AppSurface {
  const path = normalizePath(pathname);
  if (PORTAL_EXACT_PATHS.has(path)) return "portal";
  for (const prefix of PORTAL_PATH_PREFIXES) {
    const bare = prefix.replace(/\/$/, "");
    if (path === bare || path.startsWith(prefix)) {
      return "portal";
    }
  }
  return "marketing";
}

function reapplyPortalTheme(): void {
  const { theme, setTheme } = useLayoutStore.getState();
  setTheme(theme);
}

function clearMarketingDocumentState(): void {
  const html = document.documentElement;
  const leavingMarketing = html.dataset.appSurface === "marketing";
  delete html.dataset.appSurface;
  for (const key of MARKETING_HTML_ATTRS) {
    delete html.dataset[key];
  }
  html.style.colorScheme = "";
  document.body.style.fontFamily = "";
  document.body.style.fontSize = "";
  document.body.style.lineHeight = "";
  document.body.style.background = "";
  document.body.style.color = "";

  const main = document.querySelector("main");
  if (main) {
    main.removeAttribute("style");
    main.removeAttribute("tabindex");
  }

  if (leavingMarketing) {
    reapplyPortalTheme();
  }
}

/**
 * Only toggles the public website shell. Portal / admin routes leave no
 * `data-app-surface` attribute so IMS styles from index.css stay default.
 */
export function syncMarketingSurface(pathname: string): void {
  const surface = appSurfaceOverride ?? resolveAppSurface(pathname);
  if (surface === "marketing") {
    document.documentElement.dataset.appSurface = "marketing";
    return;
  }
  clearMarketingDocumentState();
}

/** @deprecated Use syncMarketingSurface via MarketingSurfaceSync */
export function applySurface(surface: AppSurface): void {
  if (surface === "marketing") {
    document.documentElement.dataset.appSurface = "marketing";
  } else {
    clearMarketingDocumentState();
  }
}

export function useMarketingSurface(enabled: boolean): void {
  useLayoutEffect(() => {
    if (enabled) {
      document.documentElement.dataset.appSurface = "marketing";
    } else {
      clearMarketingDocumentState();
    }
  }, [enabled]);
}