import { useEffect } from "react";

export type AppSurface = "lms" | "marketing";

const MARKETING_HTML_ATTRS = [
  "appearance",
  "motion",
  "scrolled",
  "pageVisible",
  "introUntil",
  "routeEnterAfter",
] as const;

function applySurface(surface: AppSurface): void {
  const html = document.documentElement;
  html.dataset.appSurface = surface;
  if (surface === "lms") {
    for (const key of MARKETING_HTML_ATTRS) {
      delete html.dataset[key];
    }
    html.style.colorScheme = "";
    document.body.style.fontFamily = "";
    document.body.style.fontSize = "";
    document.body.style.lineHeight = "";
    document.body.style.background = "";
    document.body.style.color = "";
  }
}

export function useAppSurface(surface: AppSurface): void {
  useEffect(() => {
    applySurface(surface);
    return () => {
      if (document.documentElement.dataset.appSurface === surface) {
        delete document.documentElement.dataset.appSurface;
      }
    };
  }, [surface]);
}