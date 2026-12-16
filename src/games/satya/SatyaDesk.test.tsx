import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import SatyaDesk from "./SatyaDesk";
import { checkClaim } from "./check";

const sse = (body: string) =>
  new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } });
const RESULT = {
  extraction: { status: "ok" },
  claims: [
    {
      text: "Nana Patekar is dead",
      label: "REFUTED",
      confidence_band: "high",
      reasons: [],
      citations: [{ url: "https://example.org/fc", route: "factcheck", role: "contradicts", tier: 2, publisher: "BOOM", rating: "False" }],
    },
  ],
};

function ask(text: string) {
  fireEvent.change(screen.getByLabelText("A claim to check"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Check" }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SatyaDesk", () => {
  it("the live-only examples are not answered by the offline desk", () => {
    for (const c of ["RBI is withdrawing ₹500 notes from circulation", "Nana Patekar is dead", "nana patekar dead"])
      expect(checkClaim(c).verdict).toBe("cannot_tell");
  });

  it("answers claims about Russel here, without calling the server", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    render(<SatyaDesk />);
    ask("Russel came 2nd at the Buildathon");
    expect(screen.getByText(/Supported/)).toBeTruthy();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends other claims to the live server and shows its verdict and sources", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        sse(
          'event: node_started\ndata: {"node":"registry"}\n\n' +
            'event: node_finished\ndata: {"node":"registry","elapsed_ms":800}\n\n' +
            `event: result\ndata: ${JSON.stringify(RESULT)}\n\n`,
        ),
      ),
    );
    render(<SatyaDesk />);
    ask("nana patekar dead");
    expect(await screen.findByText("This is false.")).toBeTruthy();
    expect(screen.getByRole("link", { name: /BOOM/ })).toBeTruthy();
    expect(screen.getByText("Searching published fact-checks")).toBeTruthy();
  });

  it("says the server is offline and falls back to the offline desk", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    render(<SatyaDesk />);
    ask("nana patekar dead");
    expect(await screen.findByText(/live server is offline right now/)).toBeTruthy();
    expect(screen.getByText(/Cannot tell/)).toBeTruthy();
  });
});
