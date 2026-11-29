import { describe, expect, it } from "vitest";
import { meilenstein } from "./meilenstein";

describe("meilenstein", () => {
  it("finds the milestone passed, the highest if several", () => {
    expect(meilenstein(24.6, 25.1)).toBe(25);
    expect(meilenstein(20, 52)).toBe(50);
    expect(meilenstein(99.5, 100)).toBe(100);
  });

  it("nothing when no milestone is passed or the share did not grow", () => {
    expect(meilenstein(26, 30)).toBeNull();
    expect(meilenstein(25, 25)).toBeNull();
    expect(meilenstein(30, 20)).toBeNull();
  });
});
