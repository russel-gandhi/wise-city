import { hrefFor, type Mode } from "../useMode";

/**
 * Top-right navigation in the town and the CV: Home (the landing page) plus a jump to the other mode,
 * so nobody is ever stuck. The landing page has these as its own buttons, so it shows nothing here.
 */
export function ModeSwitch({ mode }: { mode: Mode }) {
  if (mode === "arena") return null;
  const toCv = mode === "town";
  return (
    <nav className="mode-switch-bar" aria-label="Site">
      <a className="mode-switch mode-switch--home" href={hrefFor.arena}>
        Home
      </a>
      <a
        className={`mode-switch ${toCv ? "mode-switch--cv" : "mode-switch--arena"}`}
        href={toCv ? hrefFor.cv : hrefFor.town}
      >
        {toCv ? "Recruiter mode" : "Enter Wise City"}
      </a>
    </nav>
  );
}
