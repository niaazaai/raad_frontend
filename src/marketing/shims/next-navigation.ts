import {
  useLocation,
  useNavigate,
  useSearchParams as useRouterSearchParams,
  type NavigateFunction,
} from "react-router-dom";

export function usePathname(): string {
  return useLocation().pathname;
}

export { useNavigate };
export type { NavigateFunction };

/** Next-compatible: returns URLSearchParams only (not the React Router tuple). */
export function useSearchParams(): URLSearchParams {
  const [params] = useRouterSearchParams();
  return params;
}

export function useRouter() {
  const navigate = useNavigate();
  return {
    push: (href: string) => {
      navigate(href);
    },
    prefetch: (_href: string) => {
      /* SPA prefetch not required */
    },
  };
}

/** Legacy Next.js helpers — RoutePage uses <Navigate> instead. */
export function redirect(_to: string): never {
  throw new Error("redirect() is not supported; use <Navigate to=\"…\" replace /> in RoutePage.");
}

export function notFound(): never {
  throw new Error("notFound() is not supported; render the not-found page from RoutePage.");
}