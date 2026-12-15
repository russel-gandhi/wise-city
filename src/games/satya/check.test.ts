import { describe, expect, it } from "vitest";
import { checkClaim, type Verdict } from "./check";

const cases: [string, Verdict][] = [
  // Placements
  ["Russel won 1st place at the IEEE DataPort Hackathon", "supported"],
  ["UrbanPulse won the IEEE hackathon", "supported"],
  ["Russel came first at the Ohio State Buildathon", "contradicted"],
  ["Russel came 2nd at the Buildathon", "supported"],
  ["ApexBastion finished 2nd out of 418 teams", "supported"],
  ["ApexBastion finished 2nd out of 500 teams", "contradicted"],
  ["Russel won the Novo Nordisk hackathon", "supported"],
  ["AegisX came second at Novo Nordisk", "contradicted"],
  ["TamperGuard was top 10 at the RVCE computer vision hackathon", "supported"],
  ["TamperGuard won the RVCE hackathon", "contradicted"],
  ["Russel didn't win the IEEE DataPort hackathon", "contradicted"],
  // Money
  ["The IEEE DataPort prize was ₹40,000", "supported"],
  ["Russel won Rs 50,000 at IEEE DataPort", "contradicted"],
  // Roles and schools
  ["Russel is a research intern at Carnegie Mellon", "supported"],
  ["Russel studies at IIIT Bangalore", "supported"],
  ["Russel was 1 of 15 students picked for the aivancity summer school in Paris", "supported"],
  ["Russel was 1 of 20 picked for the Paris summer school", "contradicted"],
  // Numbers from projects and honours
  ["His network kept 1% of its weights at 87.69% accuracy", "supported"],
  ["His network kept 1% of its weights at 95% accuracy", "contradicted"],
  ["Russel was rank 7 in India at the IPM maths final", "supported"],
  ["Russel was rank 1 in India at IPM", "contradicted"],
  // Nothing on record
  ["Russel works at Google", "cannot_tell"],
  ["Russel won the Smart India Hackathon", "cannot_tell"],
  ["Russel can juggle", "cannot_tell"],
  ["", "cannot_tell"],
];

describe("Satya Desk claim checker", () => {
  it.each(cases)("%s -> %s", (claim, expected) => {
    expect(checkClaim(claim).verdict).toBe(expected);
  });

  it("cites a source for every verdict it can make", () => {
    for (const [claim, expected] of cases) {
      const r = checkClaim(claim);
      if (expected !== "cannot_tell") {
        expect(r.sources.length, claim).toBeGreaterThan(0);
        for (const s of r.sources) expect(s.url).toMatch(/^https:\/\//);
      }
    }
  });

  it("gives the real figure when it contradicts", () => {
    expect(checkClaim("Russel came first at the Buildathon").detail).toMatch(/2nd of 418/);
    expect(checkClaim("His network kept 1% of its weights at 95% accuracy").detail).toMatch(/87\.69%/);
  });
});
