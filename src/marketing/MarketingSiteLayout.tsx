import { Suspense, useEffect } from "react";
import { useAppSurface } from "@/lib/appSurface";
import { Outlet, useLocation } from "react-router-dom";
import "./marketing-styles";
import { motionBootstrap } from "./motion/bootstrap";
import { motionTokenCss } from "./motion/tokens";
import { ExperienceProvider } from "./site-experience";
import { PageAtmosphere } from "./site-atmosphere";
import { Header, Footer } from "./site-components";
import { Nexa } from "./site-assistance";
import { SiteMotion } from "./site-motion";
import { OrganizationSchema } from "./organization-schema";
import { pageSeo } from "./seo-data";

const MarketingSiteLayout = () => {
  const { pathname } = useLocation();
  useAppSurface("marketing");

  useEffect(() => {
    const bootstrapId = "raad-motion-bootstrap";
    if (!document.getElementById(bootstrapId)) {
      const script = document.createElement("script");
      script.id = bootstrapId;
      script.textContent = motionBootstrap;
      document.documentElement.prepend(script);
    }
    const tokenId = "raad-motion-tokens";
    if (!document.getElementById(tokenId)) {
      const style = document.createElement("style");
      style.id = tokenId;
      style.textContent = motionTokenCss;
      document.head.appendChild(style);
    }
  }, []);

  useEffect(() => {
    const seo = pageSeo(pathname || "/");
    document.title = seo.title;
    const description = document.querySelector('meta[name="description"]');
    if (description) {
      description.setAttribute("content", seo.description);
    }
  }, [pathname]);

  return (
    <ExperienceProvider>
      <PageAtmosphere />
      <Header />
      <Outlet />
      <Footer />
      <Nexa />
      <Suspense fallback={null}>
        <SiteMotion />
      </Suspense>
      <OrganizationSchema />
    </ExperienceProvider>
  );
};

export default MarketingSiteLayout;