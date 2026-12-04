import { describe, expect, it } from "vitest";
import { formatMonth, formatRange } from "./dates";

describe("dates", () => {
  it("formats year-month", () => {
    expect(formatMonth("2026-09")).toBe("Sep 2026");
    expect(formatMonth("2021-10")).toBe("Oct 2021");
  });

  it("formats an open range as 'now'", () => {
    expect(formatRange("2026-09", null)).toBe("Sep 2026 – now");
    expect(formatRange("2026-05", "2026-06")).toBe("May 2026 – Jun 2026");
  });
});
