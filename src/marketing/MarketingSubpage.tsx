import { useLocation } from "react-router-dom";
import { RoutePage } from "./site-pages";

const MarketingSubpage = () => {
  const { pathname } = useLocation();
  return <RoutePage path={pathname} />;
};

export default MarketingSubpage;