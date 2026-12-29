import { describe, expect, it } from "vitest";
import { pageResult, parseListQuery } from "../src/server/pagination";

describe("paginación", () => {
  it("usa valores predeterminados y calcula hasMore", () => {
    const result = parseListQuery(new URLSearchParams());
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data).toEqual({ page: 1, limit: 25, q: "" });
    expect(pageResult([1], result.data, 26)).toEqual({
      items: [1], page: 1, limit: 25, total: 26, hasMore: true,
    });
  });
  it("rechaza límites y páginas inválidos", () => {
    for (const query of ["page=0", "page=-1", "page=1.5", "limit=101", "limit=0"]) {
      expect(parseListQuery(new URLSearchParams(query)).success).toBe(false);
    }
  });
});
