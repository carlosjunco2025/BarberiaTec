import type { ImgHTMLAttributes } from "react";
export function usePathname() {
  return "/demo";
}
export default function Picture({
  src,
  alt,
  style,
  className,
  onError,
  loading,
  referrerPolicy,
}: ImgHTMLAttributes<HTMLImageElement>) {
  // The exported page runs without a Next image server.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={
        typeof src === "string" && src.startsWith("/media/") ? "." + src : src
      }
      alt={alt ?? ""}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        ...style,
      }}
      className={className}
      loading={loading}
      onError={onError}
      referrerPolicy={referrerPolicy}
    />
  );
}
