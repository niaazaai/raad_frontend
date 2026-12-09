import { useEffect } from "react";
import { useAppSurface } from "@/lib/appSurface";
import { Outlet } from "react-router-dom";
import { useLayoutStore } from "@/store";
import { useLocaleStore, applyAdminLocale } from "@/store/locale/localeStore";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";

const MainLayout = () => {
  useAppSurface("lms");
  const { sidebarCollapsed, setSidebarCollapsed } = useLayoutStore();
  const locale = useLocaleStore((s) => s.locale);

  // Keep <html lang/dir> in sync with the selected admin language so the
  // entire dashboard (and portalled drawers/toasts) localizes + flips for RTL.
  useEffect(() => {
    applyAdminLocale(locale);
  }, [locale]);

  return (
    <SidebarProvider
      open={!sidebarCollapsed}
      onOpenChange={(open) => setSidebarCollapsed(!open)}
      className="h-svh max-h-svh overflow-hidden bg-layout-body has-[[data-variant=inset]]:bg-layout-body"
    >
      <Sidebar />
      <SidebarInset className="min-h-0 min-w-0 overflow-hidden">
        <Header />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto p-3 sm:p-4">
          <div className="flex h-full min-h-0 min-w-0 max-w-full flex-1 flex-col">
            <Outlet />
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
};

export default MainLayout;
