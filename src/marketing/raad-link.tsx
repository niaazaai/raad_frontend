import { forwardRef, type AnchorHTMLAttributes } from "react";
import { Link as RouterLink } from "react-router-dom";

type RaadLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
};

const Link = forwardRef<HTMLAnchorElement, RaadLinkProps>(function RaadLink({ href, ...props }, ref) {
  const external = /^https?:/.test(href);
  if (external) {
    return <a ref={ref} href={href} {...props} />;
  }
  return <RouterLink ref={ref} to={href} {...props} />;
});

export default Link;