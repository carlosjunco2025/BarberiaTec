"use client";
import { PublicImage } from "./PublicImage";
import type { Site } from "@/lib/site";
import { RotateCcw } from "lucide-react";
import { useRef } from "react";

export function StyleCompare({ left, right }: Pick<Site, "left" | "right">) {
  const slider = useRef<HTMLInputElement>(null);
  function move(input: HTMLInputElement) {
    input
      .closest<HTMLElement>(".compare-stage")
      ?.style.setProperty("--split", input.value + "%");
    input.setAttribute(
      "aria-valuetext",
      input.value +
        "% " +
        left.title +
        ", " +
        (100 - Number(input.value)) +
        "% " +
        right.title,
    );
  }
  return (
    <div className="compare-stage">
      <div className="compare-tools">
        <strong>Compara los estilos</strong>
        <button
          type="button"
          onClick={() => {
            const control = slider.current;
            if (control) {
              control.value = "50";
              move(control);
            }
          }}
        >
          <RotateCcw size={15} />
          Centrar
        </button>
      </div>
      <div className="public-compare">
        <PublicImage
          slot="right"
          framing={right.framing}
          src={right.image}
          alt={right.title}
          className="absolute inset-0 size-full"
        />
        <div className="absolute inset-0 compare-cut">
          <PublicImage
            slot="left"
            framing={left.framing}
            src={left.image}
            alt={left.title}
            className="absolute inset-0 size-full"
          />
        </div>
        <span className="public-compare-label left-4">{left.title}</span>
        <span className="public-compare-label right-4">{right.title}</span>
        <span className="public-compare-handle">
          <span />
        </span>
        <input
          ref={slider}
          aria-label={"Comparar " + left.title + " y " + right.title}
          className="public-compare-range"
          type="range"
          min="0"
          max="100"
          defaultValue="50"
          onInput={(e) => move(e.currentTarget)}
        />
      </div>
    </div>
  );
}
