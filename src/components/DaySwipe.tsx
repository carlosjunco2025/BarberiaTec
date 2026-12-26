"use client";
import { useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
export function DaySwipe({
  children,
  className,
  onShift,
  previous,
  next,
}: {
  children: ReactNode;
  className: string;
  onShift?: (delta: number) => void;
  previous?: string;
  next?: string;
}) {
  const point = useRef<{ x: number; y: number } | null>(null);
  const router = useRouter();
  return (
    <div
      className={className}
      onTouchStart={(e) => {
        const t = e.touches[0];
        point.current =
          e.touches.length === 1 &&
          t.clientX > 24 &&
          t.clientX < innerWidth - 24 &&
          !(e.target as Element).closest(
            "a,button,details,input,label,dialog,select,textarea",
          )
            ? { x: t.clientX, y: t.clientY }
            : null;
      }}
      onTouchCancel={() => {
        point.current = null;
      }}
      onTouchEnd={(e) => {
        const p = point.current;
        point.current = null;
        if (!p || e.touches.length) return;
        const t = e.changedTouches[0],
          dx = t.clientX - p.x,
          dy = t.clientY - p.y;
        if (Math.abs(dx) < 85 || Math.abs(dx) < Math.abs(dy) * 2.5) return;
        if (onShift) return onShift(dx < 0 ? 1 : -1);
        const href = dx < 0 ? next : previous;
        if (href) router.push(href, { scroll: false });
      }}
    >
      {children}
    </div>
  );
}
