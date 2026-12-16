import { describe, expect, it } from "vitest";
import { wantedStars } from "./wanted";

describe("wantedStars", () => {
  it("starts at zero and gives a star for the first visit", () => {
    expect(wantedStars(0, 10)).toBe(0);
    expect(wantedStars(1, 10)).toBe(1);
  });

  it("reaches five stars only when every building is seen", () => {
    expect(wantedStars(9, 10)).toBe(4);
    expect(wantedStars(8, 10)).toBe(4);
    expect(wantedStars(10, 10)).toBe(5);
  });

  it("never goes past five or below zero", () => {
    expect(wantedStars(12, 10)).toBe(5);
    expect(wantedStars(-1, 10)).toBe(0);
    expect(wantedStars(3, 0)).toBe(0);
  });
});
