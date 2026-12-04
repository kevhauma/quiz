import type { ButtonHTMLAttributes } from "react";

// Buttons on the work screens (.wk-btn in broadway.css): gold when primary, a round icon button with `icon`.
export const Button = ({ primary, icon, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean; icon?: boolean }) => (
  <button type="button" className={`wk-btn ${primary ? "go" : ""} ${icon ? "icon" : ""} ${className}`} title={icon ? props["aria-label"] : undefined} {...props} />
);
