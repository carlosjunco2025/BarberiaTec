import type { AnchorHTMLAttributes } from "react";
export default function Link({
  href = "",
  onClick,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...props}
      href={"#" + href.split("/").slice(2).join("/")}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
        window.dispatchEvent(new CustomEvent("demo-open", { detail: href }));
      }}
    />
  );
}
