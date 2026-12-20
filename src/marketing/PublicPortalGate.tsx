import { lazy, Suspense, useEffect, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuthStore } from "@/store";
import { AuthStatus } from "@/data/enums";
import { PageLoader } from "@/components/ui";
import { useAuth } from "@/features/auth";
import Layout from "@/layouts/MainLayout";
import { setAppSurfaceOverride, syncMarketingSurface } from "@/lib/appSurface";

const StudentsPage = lazy(() => import("@/modules/Course/features/StudentsPage/StudentsPage"));
const BlogList = lazy(() => import("@/modules/Blog/features/BlogList/BlogList"));
const MarketingSiteLayout = lazy(() => import("./MarketingSiteLayout"));
const MarketingSubpage = lazy(() => import("./MarketingSubpage"));

type PublicPortalKind = "students" | "blogs";

const PERMISSION: Record<PublicPortalKind, string> = {
  students: "course.class_students.read",
  blogs: "blogs.read",
};

/** Guests see the public website. Staff who manage that area keep the existing tool. */
const PublicPortalGate = ({ kind }: { kind: PublicPortalKind }) => {
  const location = useLocation();
  const { user, status, hasPermission } = useAuth();
  const fetchUser = useAuthStore((state) => state.fetchUser);
  const pending = status === AuthStatus.LOADING || status === AuthStatus.IDLE;
  const showAdmin = Boolean(user) && hasPermission(PERMISSION[kind]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  useLayoutEffect(() => {
    if (pending) return;
    setAppSurfaceOverride(showAdmin ? "portal" : "marketing");
    syncMarketingSurface(location.pathname);
    return () => setAppSurfaceOverride(null);
  }, [pending, showAdmin, location.pathname]);

  if (pending) {
    return <PageLoader className="fixed inset-0 z-50 min-h-0" />;
  }

  if (showAdmin) {
    const Page = kind === "students" ? StudentsPage : BlogList;
    return (
      <Layout>
        <Suspense fallback={<PageLoader />}>
          <div className="page-transition">
            <Page />
          </div>
        </Suspense>
      </Layout>
    );
  }

  return (
    <Suspense fallback={<PageLoader className="fixed inset-0 z-50 min-h-0" />}>
      <MarketingSiteLayout>
        <MarketingSubpage />
      </MarketingSiteLayout>
    </Suspense>
  );
};

export default PublicPortalGate;
