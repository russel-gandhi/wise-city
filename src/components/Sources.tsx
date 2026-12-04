import type { Source } from "../data/facts";

/** Small "source" links under a claim. Each opens where the claim can be checked. */
export function Sources({ sources }: { sources: Source[] }) {
  return (
    <span className="sources">
      {sources.map((s) => (
        <a
          key={s.url}
          href={s.url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Source: ${s.label} (opens in a new tab)`}
        >
          {s.label} ↗
        </a>
      ))}
    </span>
  );
}
