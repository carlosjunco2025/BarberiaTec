import { getSite, layoutFor, planIssue } from "./site";
import type { Sample } from "./pilot";
export function demoSite(d: Sample) {
  const base = getSite({
    primaryColor: d.color,
    logoUrl: d.logo,
    address: d.address || null,
    mapsUrl: null,
    instagram: null,
    facebook: null,
  });
  const first = d.cover ?? 0;
  return {
    ...base,
    theme: d.theme,
    order: layoutFor(d.theme),
    title: d.title ?? base.title,
    highlight: d.highlight ?? base.highlight,
    intro: d.intro ?? base.intro,
    slides: [...base.slides.slice(first), ...base.slides.slice(0, first)],
  };
}
export function compatible(seats: number, level: number, d: Sample) {
  return seats >= d.staff && !planIssue(demoSite(d), level);
}
