"use client";
import { useState, useId } from "react";
import { passwordChecks } from "@/lib/password-policy.mjs";
export default function NewPassword({ className }: { className?: string }) {
  const id = useId();
  const [items, set] = useState(() => passwordChecks(""));
  return (
    <>
      <input
        className={className}
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={12}
        required
        aria-describedby={id}
        onInput={(e) => {
          const checks = passwordChecks(e.currentTarget.value);
          set(checks);
          e.currentTarget.setCustomValidity(
            checks
              .filter((v) => !v.ok)
              .map((v) => v.text)
              .join(" · "),
          );
        }}
      />
      <span
        id={id}
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "3px 12px",
          marginTop: 6,
          fontSize: 13,
          lineHeight: 1.5,
          fontWeight: 500,
          letterSpacing: 0,
        }}
      >
        {items.map(({ ok, text }, i) =>
          i === 3 && ok ? null : (
            <span key={text} style={{ color: ok ? "#6ae4c6" : "inherit" }}>
              {ok ? "✓ " : "○ "}
              {text}
            </span>
          ),
        )}
      </span>
    </>
  );
}
