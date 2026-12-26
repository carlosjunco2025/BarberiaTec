"use client";

import { publicImages } from "@/lib/images";
import Image from "next/image";
import { useState } from "react";
import { Scissors } from "lucide-react";

export function PublicImage({
  src,
  alt,
  initials,
  className = "",
  sizes = "100vw",
  priority = false,
}: {
  src: string | null | undefined;
  alt: string;
  initials?: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  // Compatibilidad con la referencia eliminada en galerías antiguas.
  if (
    src ===
    "https://images.unsplash.com/photo-1593702295094-aea639a3c005?auto=format&fit=crop&w=900&q=85"
  )
    src = publicImages.categories.color;
  const failed = failedSource === src;
  const validSource =
    src?.startsWith("data:image/webp;base64,") ||
    src?.startsWith("https://") ||
    (src?.startsWith("/") && !src.startsWith("//"))
      ? src
      : null;

  return (
    <div
      className={`${className.split(" ").includes("absolute") ? "absolute" : "relative"} overflow-hidden bg-[var(--public-surface-raised)] ${className}`}
    >
      {validSource && !failed ? (
        <Image
          src={validSource}
          alt={alt}
          fill
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          unoptimized={
            !validSource.startsWith("https://images.unsplash.com/photo-")
          }
          sizes={sizes}
          className="object-cover"
          onError={() => setFailedSource(validSource)}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_55%_25%,#d4a8532b,transparent_55%),linear-gradient(145deg,#222226,#101012)] text-[var(--public-accent)]/70">
          {initials ? (
            <span className="barber-monogram" aria-hidden="true">
              {initials
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((n) => n[0])
                .join("")}
            </span>
          ) : (
            <Scissors size={30} strokeWidth={1.2} aria-hidden="true" />
          )}
        </div>
      )}
    </div>
  );
}
