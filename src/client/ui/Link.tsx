import type { AnchorHTMLAttributes, ReactNode } from "react";
import { navigate } from "../lib.ts";

export const Link = ({ to, children, className, ...rest }: { to: string; children: ReactNode; className?: string } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a
    href={to}
    className={className ?? "text-gold-lt underline underline-offset-4"}
    onClick={(event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      navigate(to);
    }}
    {...rest}
  >
    {children}
  </a>
);
