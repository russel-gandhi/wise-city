import { describe, expect, it, vi } from "vitest";
import { handleStaleChunk } from "./staleChunk";

const store = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};
const preloadError = () => new Event("vite:preloadError", { cancelable: true });

describe("handleStaleChunk", () => {
  it("reloads once and stops Vite from throwing", () => {
    const reload = vi.fn();
    const e = preloadError();
    expect(handleStaleChunk(e, store(), reload, 1_000_000)).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
    expect(e.defaultPrevented).toBe(true);
  });

  it("does not reload again within a minute, so a real outage can't loop", () => {
    const s = store();
    const reload = vi.fn();
    handleStaleChunk(preloadError(), s, reload, 1_000_000);
    const again = preloadError();
    expect(handleStaleChunk(again, s, reload, 1_030_000)).toBe(false);
    expect(again.defaultPrevented).toBe(false);
    expect(reload).toHaveBeenCalledOnce();
    expect(handleStaleChunk(preloadError(), s, reload, 1_070_000)).toBe(true);
  });

  it("does nothing when storage is unavailable", () => {
    const reload = vi.fn();
    expect(handleStaleChunk(preloadError(), null, reload)).toBe(false);
    const blocked = { getItem: () => { throw new Error("blocked"); }, setItem: () => {} };
    expect(handleStaleChunk(preloadError(), blocked, reload)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
