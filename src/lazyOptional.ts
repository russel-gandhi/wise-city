import { lazy, type ComponentType } from "react";

const Nothing = () => null;

/** Like React.lazy, for decorative parts only: if the chunk can't load, render nothing instead of failing the page. */
export function lazyOptional<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  return lazy(() => load().catch(() => ({ default: Nothing as ComponentType<P> })));
}
