import { describe, expect, it } from "vitest";
import { publicationRevision } from "../src/lib/publication-revision";

describe("publicationRevision", () => {
  it("accepts initial and subsequent published revisions", () => {
    expect(publicationRevision({ revision: 0 })).toBe(0);
    expect(publicationRevision({ revision: 12 })).toBe(12);
  });

  it("ignores malformed responses", () => {
    for (const value of [null, {}, { revision: "1" }, { revision: -1 }, { revision: 0.5 }]) {
      expect(publicationRevision(value)).toBeNull();
    }
  });
});
