"use client";

import Image from "next/image";
import { useState } from "react";
import { Scissors } from "lucide-react";

export function PublicImage({
  src,
  alt,
  className = "",
  sizes = "100vw",
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  const validSource = src?.startsWith("https://") || (src?.startsWith("/") && !src.startsWith("//"))
    ? src
    : null;

  return (
    <div className={`relative overflow-hidden bg-[var(--public-surface-raised)] ${className}`}>
      {validSource && !failed ? (
        <Image
          src={validSource}
          alt={alt}
          fill
          unoptimized
          sizes={sizes}
          className="object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_55%_25%,#d4a8532b,transparent_55%),linear-gradient(145deg,#222226,#101012)] text-[var(--public-accent)]/70">
          <Scissors size={30} strokeWidth={1.2} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
