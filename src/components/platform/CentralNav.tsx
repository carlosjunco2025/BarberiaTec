"use client";
import { useState } from "react";
import { Menu, X } from "lucide-react";
export default function CentralNav({
  children,
  central,
}: {
  children: React.ReactNode;
  central: boolean;
}) {
  const [open, set] = useState(false);
  if (!central) return <nav>{children}</nav>;
  return (
    <>
      <button
        type="button"
        className="pilotToggle"
        aria-expanded={open}
        aria-controls="central-links"
        onClick={() => set(!open)}
      >
        {open ? <X size={18} /> : <Menu size={18} />} Menú
      </button>
      <nav id="central-links" data-open={open} onClick={() => set(false)}>
        {children}
      </nav>
    </>
  );
}
