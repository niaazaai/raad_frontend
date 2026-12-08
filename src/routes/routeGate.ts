import type { ProtectedRouteType } from "@/types/routes";
import ProtectedRoutes from "@/routes/ProtectedRoutes";

export interface RouteGate {
  permission?: string;
  anyPermission?: string[];
  anyRole?: string[];
}

function flatten(routes: ProtectedRouteType[]): ProtectedRouteType[] {
  return routes.flatMap((route) => [route, ...flatten(route.routes ?? [])]);
}

function matchesPath(pattern: string, pathname: string): boolean {
  const patternParts = pattern.split("/").filter(Boolean);
  const pathParts = pathname.split("/").filter(Boolean);
  if (patternParts.length !== pathParts.length) return false;
  return patternParts.every((part, index) => part.startsWith(":") || part === pathParts[index]);
}

export function gateForPath(pathname: string): RouteGate | null {
  const matches = flatten(ProtectedRoutes).filter((route) => matchesPath(route.path, pathname));
  if (matches.length === 0) return null;
  matches.sort((a, b) => b.path.length - a.path.length);
  const route = matches[0];
  return {
    permission: route.permission,
    anyPermission: route.anyPermission,
    anyRole: route.anyRole,
  };
}
