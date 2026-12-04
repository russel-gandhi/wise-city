import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { RecruiterMode } from "./RecruiterMode";
import { facts } from "../data/facts";
import { modeFromHash } from "../useMode";

afterEach(cleanup);

describe("RecruiterMode", () => {
  it("shows every win and every project", () => {
    render(<RecruiterMode />);
    for (const w of facts.wins) {
      expect(screen.getByText(w.event)).toBeTruthy();
      // The flip board is decorative; the real result must still be readable by screen readers.
      expect(screen.getByText(w.result)).toBeTruthy();
    }
    for (const p of facts.projects) {
      expect(screen.getAllByRole("heading", { name: p.name }).length).toBeGreaterThan(0);
    }
  });

  it("renders a source link for every sourced claim", () => {
    const { container } = render(<RecruiterMode />);
    const rendered = container.querySelectorAll('a[aria-label^="Source:"]').length;
    const expected = [
      ...facts.stats,
      ...facts.roles,
      ...facts.wins,
      ...facts.projects,
      ...facts.education,
      ...facts.honors,
    ].reduce((n, item) => n + item.sources.length, 0);
    expect(rendered).toBe(expected);
  });
});

describe("modeFromHash", () => {
  it("maps #/cv to recruiter mode and everything else to the arena", () => {
    expect(modeFromHash("#/cv")).toBe("cv");
    expect(modeFromHash("")).toBe("arena");
    expect(modeFromHash("#/")).toBe("arena");
    expect(modeFromHash("#/whatever")).toBe("arena");
  });
});
