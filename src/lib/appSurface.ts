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

/** Stylesheet identity fragments that belong to the public website, not the IMS portal. */
const MARKETING_STYLE_MARKERS = [
  "MarketingSiteLayout",
  "marketing-styles",
  "register-account",
  "Register-",
  "/marketing/",
  "raad-motion-tokens",
] as const;

/** The IMS portal stylesheet, in Vite dev and in the production build. */
const PORTAL_STYLE_MARKERS = ["assets/css/index.css", "/assets/index-"] as const;

function normalizePath(pathname: string): string {
  const path = pathname.split("?")[0].split("#")[0];
  if (path === "/") return "/";
  return path.replace(/\/+$/, "") || "/";
}

/** Exact staff URLs. Child paths such as /blogs/12 stay on the public website. */
const PORTAL_EXACT_PATHS = new Set(["/blogs", "/students"]);

let appSurfaceOverride: AppSurface | null = null;
let marketingStyleObserver: MutationObserver | null = null;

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

function marketingStyleIdentity(node: Element): string {
  const href = node instanceof HTMLLinkElement ? node.getAttribute("href") ?? "" : "";
  const viteId = node.getAttribute("data-vite-dev-id") ?? "";
  return `${href} ${viteId} ${node.id}`;
}

function isStylesheetNode(node: Element): node is HTMLLinkElement | HTMLStyleElement {
  if (node instanceof HTMLStyleElement) return true;
  if (!(node instanceof HTMLLinkElement)) return false;
  return node.rel === "stylesheet" || node.relList.contains("stylesheet");
}

function isPortalStyleNode(node: Element): boolean {
  const identity = marketingStyleIdentity(node);
  return PORTAL_STYLE_MARKERS.some((marker) => identity.includes(marker));
}

function isMarketingStyleNode(node: Element): boolean {
  if (!isStylesheetNode(node)) return false;
  const identity = marketingStyleIdentity(node);
  return MARKETING_STYLE_MARKERS.some((marker) => identity.includes(marker));
}

function applyMarketingStylesheetState(enabled: boolean): void {
  const nodes = document.querySelectorAll('link[rel="stylesheet"], style');
  for (const node of nodes) {
    if (!isStylesheetNode(node)) continue;

    if (enabled) {
      node.disabled = false;
      continue;
    }

    if (isPortalStyleNode(node)) {
      node.disabled = false;
      continue;
    }

    if (isMarketingStyleNode(node)) {
      node.disabled = true;
    }
  }
}

/**
 * Marketing CSS is a lazy chunk. After SPA navigation it stays in the document
 * and unlayered rules beat portal Tailwind utilities until a full refresh.
 * Disable those sheets on portal routes, and catch late-loaded chunks.
 */
export function setMarketingStylesheetsEnabled(enabled: boolean): void {
  applyMarketingStylesheetState(enabled);

  if (enabled) {
    marketingStyleObserver?.disconnect();
    marketingStyleObserver = null;
    return;
  }

  if (marketingStyleObserver || typeof MutationObserver === "undefined") {
    return;
  }

  marketingStyleObserver = new MutationObserver(() => {
    applyMarketingStylesheetState(false);
  });
  marketingStyleObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["href", "rel", "disabled"],
  });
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

  setMarketingStylesheetsEnabled(false);

  if (leavingMarketing) {
    reapplyPortalTheme();
  }
}

function enableMarketingSurface(): void {
  document.documentElement.dataset.appSurface = "marketing";
  setMarketingStylesheetsEnabled(true);
}

/**
 * Only toggles the public website shell. Portal / admin routes leave no
 * `data-app-surface` attribute so IMS styles from index.css stay default.
 */
export function syncMarketingSurface(pathname: string): void {
  const surface = appSurfaceOverride ?? resolveAppSurface(pathname);
  if (surface === "marketing") {
    enableMarketingSurface();
    return;
  }
  clearMarketingDocumentState();
}

/** @deprecated Use syncMarketingSurface via MarketingSurfaceSync */
export function applySurface(surface: AppSurface): void {
  if (surface === "marketing") {
    enableMarketingSurface();
  } else {
    clearMarketingDocumentState();
  }
}

export function useMarketingSurface(enabled: boolean): void {
  useLayoutEffect(() => {
    if (enabled) {
      enableMarketingSurface();
    } else {
      clearMarketingDocumentState();
    }
  }, [enabled]);
}
