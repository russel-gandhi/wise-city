import { afterEach, describe, expect, it, vi } from "vitest";
import { lazy, Suspense, type ComponentType } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { lazyOptional } from "./lazyOptional";

// After a deploy, a cached page can ask for a chunk that no longer exists. A decorative piece of the page (the
// landing's swirl background) must not take the whole page down with it.
const gone = () => Promise.reject(new TypeError("Failed to fetch dynamically imported module")) as Promise<{ default: ComponentType }>;

function Page({ Background }: { Background: ComponentType }) {
  return (
    <main>
      <Suspense fallback={null}>
        <Background />
      </Suspense>
      <h1>Wise City</h1>
    </main>
  );
}
const settle = () => new Promise((r) => setTimeout(r, 300));
afterEach(cleanup);

describe("lazyOptional", () => {
  it("reproduces the bug: a plain lazy chunk that 404s blanks the page", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const onError = (e: ErrorEvent) => e.preventDefault();
    window.addEventListener("error", onError);
    const { container } = render(<Page Background={lazy(gone)} />);
    await settle();
    expect(container.innerHTML).toBe("");
    window.removeEventListener("error", onError);
    quiet.mockRestore();
  });

  it("renders nothing in its place, and the rest of the page stays", async () => {
    render(<Page Background={lazyOptional(gone)} />);
    await settle();
    expect(screen.getByRole("heading", { name: "Wise City" })).toBeTruthy();
  });

  it("renders the component when it loads", async () => {
    const Ok = lazyOptional(async () => ({ default: () => <p>swirl</p> }));
    render(<Page Background={Ok} />);
    expect(await screen.findByText("swirl")).toBeTruthy();
  });
});
