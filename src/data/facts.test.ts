import { describe, expect, it } from "vitest";
import { facts, projectById } from "./facts";

// The site's honesty rule, enforced in code: every claim must link to where it can be checked.

const sourced = [
  ...facts.stats,
  ...facts.roles,
  ...facts.wins,
  ...facts.projects,
  ...facts.writing,
  ...facts.education,
  ...facts.honors,
];

describe("facts.json", () => {
  it("gives every claim at least one https source", () => {
    for (const item of sourced) {
      expect(item.sources.length, `${item.id} has no source`).toBeGreaterThan(0);
      for (const s of item.sources) {
        expect(s.url, `${item.id} source is not https`).toMatch(/^https:\/\//);
        expect(s.label.trim(), `${item.id} source has no label`).not.toBe("");
      }
    }
  });

  it("uses unique ids", () => {
    const ids = sourced.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("points every win at a project that exists", () => {
    for (const win of facts.wins) {
      expect(projectById(win.project), `${win.id} -> ${win.project}`).toBeDefined();
    }
  });

  it("uses https or mailto for every link", () => {
    const links = [
      ...facts.person.links.map((l) => l.url),
      ...facts.projects.flatMap((p) => Object.values(p.links)),
      ...facts.writing.map((w) => w.url),
    ];
    for (const url of links) {
      expect(url).toMatch(/^(https:\/\/|mailto:)/);
    }
  });
});
