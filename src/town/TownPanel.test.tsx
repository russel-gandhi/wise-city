import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";

// The canvas game can't run in jsdom; the room panel logic is what's under test here.
vi.mock("./game", () => ({
  startTown: () => ({ setFrozen() {}, setPaused() {}, placeAt() {}, enterNearby() {}, destroy() {} }),
}));

import Town from "./Town";

beforeEach(() => {
  window.location.hash = "#/town/trophy";
});
afterEach(cleanup);

describe("Town room panel", () => {
  it("closes the open room when Escape is pressed", () => {
    render(<Town room="trophy" />);
    expect(screen.getByRole("dialog", { name: "Trophy Hall" })).toBeTruthy();
    act(() => {
      fireEvent.keyDown(screen.getByRole("button", { name: /back to town/i }), { key: "Escape" });
    });
    expect(window.location.hash).toBe("#/town");
  });

  it("closes the open room when Escape is pressed with focus outside the panel", () => {
    render(<Town room="trophy" />);
    (document.activeElement as HTMLElement | null)?.blur();
    act(() => {
      fireEvent.keyDown(document.body, { key: "Escape" });
    });
    expect(window.location.hash).toBe("#/town");
  });
});
