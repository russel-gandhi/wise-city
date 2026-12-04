/** The brand mark: 7 and 2 offsuit, the worst starting hand in hold'em. */
export function Cards({ size = 56 }: { size?: number }) {
  return (
    <svg
      className="cards"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="rotate(-10 21 32)">
        <rect x="6" y="10" width="30" height="44" rx="4" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3" />
        <text x="12" y="27" fontFamily="Silkscreen, monospace" fontSize="13" fill="var(--ink)">7</text>
        <text x="17" y="44" fontSize="14" fill="var(--ink)">♣</text>
      </g>
      <g transform="rotate(8 43 32)">
        <rect x="28" y="10" width="30" height="44" rx="4" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3" />
        <text x="34" y="27" fontFamily="Silkscreen, monospace" fontSize="13" fill="var(--red)">2</text>
        <text x="39" y="44" fontSize="14" fill="var(--red)">♦</text>
      </g>
    </svg>
  );
}
