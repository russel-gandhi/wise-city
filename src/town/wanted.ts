// The HUD's "Wanted" meter, a GTA joke: the more of Russel's buildings you visit, the more wanted you are.
export const MAX_STARS = 5;

/** Stars earned for `seen` of `total` buildings: one on the first visit, five only when all are seen. */
export function wantedStars(seen: number, total: number): number {
  if (total <= 0 || seen <= 0) return 0;
  if (seen >= total) return MAX_STARS;
  return Math.min(MAX_STARS - 1, Math.ceil((seen / total) * MAX_STARS));
}
