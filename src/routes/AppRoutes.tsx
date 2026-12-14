import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Suspense, lazy } from "react";
import ProtectedRoutes from "./ProtectedRoutes";
import { AuthWrapper, ProtectedRoute, canAccessRoute, useAuth } from "@/features/auth";
import Layout from "@/layouts/MainLayout";
import { PageLoader } from "@/components/ui";

// Auth pages
const LoginPage = lazy(() => import("@/pages/auth/Login"));
const RegisterPage = lazy(() => import("@/pages/auth/Register"));
const VerifyEmailPage = lazy(() => import("@/pages/auth/VerifyEmail"));
const VerifyEmailSuccessPage = lazy(() => import("@/pages/auth/VerifyEmailSuccess"));
const VerifyEmailExpiredPage = lazy(() => import("@/pages/auth/VerifyEmailExpired"));

const CourseViewPage = lazy(() => import("@/modules/Course/features/CourseViewPage/CourseViewPage"));
const MarketingSiteLayout = lazy(() => import("@/marketing/MarketingSiteLayout"));
const MarketingHome = lazy(() => import("@/marketing/MarketingHome"));
const MarketingSubpage = lazy(() => import("@/marketing/MarketingSubpage"));
const PublicPortalGate = lazy(() => import("@/marketing/PublicPortalGate"));

// Error pages
const NotFoundPage = lazy(() => import("@/pages/errors/NotFound"));
const UnauthorizedPage = lazy(() => import("@/pages/errors/Unauthorized"));

const AppRoutes = () => {
  const location = useLocation();
  const auth = useAuth();
  const fallback = <PageLoader />;

  return (
    <Routes location={location}>
      <Route
        path="/students"
        element={
          <Suspense fallback={<PageLoader />}>
            <PublicPortalGate kind="students" />
          </Suspense>
        }
      />
      <Route
        path="/blogs"
        element={
          <Suspense fallback={<PageLoader />}>
            <PublicPortalGate kind="blogs" />
          </Suspense>
        }
      />

      {/* Protected routes: AuthWrapper + Layout wrap only this branch */}
      <Route
        element={
          <AuthWrapper>
            <Layout />
          </AuthWrapper>
        }
      >
        {ProtectedRoutes.filter((route) => route.path !== "/students" && route.path !== "/blogs").map((route, routeIndex) => {
          const routeKey = `protected-${routeIndex}-${route.path}`;
          const allowed = canAccessRoute(route, auth);
          const content = (
            <Suspense fallback={route.componentLoader || fallback}>
              <ProtectedRoute
                permission={route.permission}
                anyPermission={route.anyPermission}
                anyRole={route.anyRole}
              >
                {allowed ? <div className="page-transition">{route.component}</div> : null}
              </ProtectedRoute>
            </Suspense>
          );
          return <Route key={routeKey} path={route.path} element={content} />;
        })}
      </Route>

      {/* Auth routes (no layout) */}
      <Route
        path="/login"
        element={
          <Suspense fallback={<PageLoader />}>
            <LoginPage />
          </Suspense>
        }
      />
      <Route
        path="/verify-email"
        element={
          <Suspense fallback={<PageLoader />}>
            <VerifyEmailPage />
          </Suspense>
        }
      />
      <Route
        path="/verify-email/success"
        element={
          <Suspense fallback={<PageLoader />}>
            <VerifyEmailSuccessPage />
          </Suspense>
        }
      />
      <Route
        path="/verify-email/expired"
        element={
          <Suspense fallback={<PageLoader />}>
            <VerifyEmailExpiredPage />
          </Suspense>
        }
      />

      {/* LMS public catalog (dynamic) — outside marketing chrome */}
      <Route path="/explore-courses" element={<Navigate to="/courses/finance" replace />} />
      <Route
        path="/course/courses/:courseId/view"
        element={
          <Suspense fallback={<PageLoader />}>
            <CourseViewPage />
          </Suspense>
        }
      />

      {/* Public website pages */}
      <Route
        element={
          <Suspense fallback={<PageLoader />}>
            <MarketingSiteLayout />
          </Suspense>
        }
      >
        <Route
          index
          element={
            <Suspense fallback={<PageLoader />}>
              <MarketingHome />
            </Suspense>
          }
        />
        <Route
          path="register"
          element={
            <Suspense fallback={<PageLoader />}>
              <RegisterPage />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <Suspense fallback={<PageLoader />}>
              <MarketingSubpage />
            </Suspense>
          }
        />
      </Route>

      {/* Redirects */}
      <Route path="/home" element={<Navigate to="/dashboard" replace />} />

      {/* Error Pages */}
      <Route
        path="/unauthorized"
        element={
          <Suspense fallback={<PageLoader />}>
            <UnauthorizedPage />
          </Suspense>
        }
      />
      <Route
        path="*"
        element={
          <Suspense fallback={<PageLoader />}>
            <NotFoundPage />
          </Suspense>
        }
      />
    </Routes>
  );
};

export default AppRoutes;
