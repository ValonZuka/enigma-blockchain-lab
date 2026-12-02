import { describe, expect, it } from "vitest";
import { canResetLabSession } from "@/lib/enigma/labs";

describe("lab timer reset", () => {
  it("allows reset through the third step, but not after it", () => {
    expect(canResetLabSession(Date.now(), false, 0)).toBe(true);
    expect(canResetLabSession(Date.now(), false, 2)).toBe(true);
    expect(canResetLabSession(Date.now(), false, 3)).toBe(false);
  });

  it("requires an active, unfinished session", () => {
    expect(canResetLabSession(undefined, false, 0)).toBe(false);
    expect(canResetLabSession(Date.now(), true, 0)).toBe(false);
  });
});
