import { hrefFor, type Mode } from "../useMode";

/** Always visible, in both modes, so nobody is ever stuck in a game they didn't ask for. */
export function ModeSwitch({ mode }: { mode: Mode }) {
  const toCv = mode !== "cv";
  return (
    <a
      className={`mode-switch ${toCv ? "mode-switch--cv" : "mode-switch--arena"}`}
      href={toCv ? hrefFor.cv : hrefFor.town}
    >
      {toCv ? "Recruiter mode" : "Enter Wise City"}
    </a>
  );
}
