import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { syncMarketingSurface } from "@/lib/appSurface";

/** Enables marketing styles only on the public website; never tags the IMS portal. */
const MarketingSurfaceSync = () => {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    syncMarketingSurface(pathname);
  }, [pathname]);

  return null;
};

export default MarketingSurfaceSync;