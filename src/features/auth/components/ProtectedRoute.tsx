import { ReactNode, memo } from "react";
import { PageLoader } from "@/components/ui";
import { useAuth } from "../hooks/useAuth";
import { canAccessRoute } from "../canAccessRoute";
import PermissionDeniedCard from "./PermissionDeniedCard";

interface ProtectedRouteProps {
  children: ReactNode;
  permission?: string;
  anyPermission?: string[];
  anyRole?: string[];
  fallback?: ReactNode;
}

/**
 * Renders children only when every listed gate passes.
 * Denied routes never mount the feature tree (no lazy load / no queries).
 */
const ProtectedRoute = ({
  children,
  permission,
  anyPermission,
  anyRole,
  fallback,
}: ProtectedRouteProps) => {
  const auth = useAuth();
  if (auth.isLoading || (auth.isAuthenticated && auth.user?.roles == null)) {
    return <PageLoader className="min-h-[40vh]" />;
  }
  const allowed = canAccessRoute({ permission, anyPermission, anyRole }, auth);

  if (!allowed) {
    return fallback || <PermissionDeniedCard />;
  }

  return <>{children}</>;
};

export default memo(ProtectedRoute);
