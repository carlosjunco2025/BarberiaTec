import { it, expect } from "vitest";
import { progress25 } from "../src/lib/trimly";
it.each([
  [0, 1, 1],
  [2, 3, 3],
  [6, 7, 7],
  [10, 11, 7],
  [11, 12, 12],
  [13, 14, 14],
  [15, 14, 14],
])("seguimiento tras %i días", (n, day, due) => {
  expect(
    progress25(new Date(0), new Date(14 * 86400000), new Date(n * 86400000)),
  ).toEqual({ day, due, expired: n >= 14 });
});
