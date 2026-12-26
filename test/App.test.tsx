import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { App } from "../src/App";

const singleTrace = {
  resourceSpans: [
    {
      scopeSpans: [
        {
          spans: [
            {
              traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
              spanId: "00f067aa0ba902b7",
              name: "agent run",
              startTimeUnixNano: 1_700_000_000_000_000_000,
              endTimeUnixNano: 1_700_000_000_600_000_000,
              attributes: [
                {
                  key: "gen_ai.request.model",
                  value: { stringValue: "gpt-4o" },
                },
                {
                  key: "gen_ai.usage.input_tokens",
                  value: { intValue: 150 },
                },
                {
                  key: "gen_ai.usage.output_tokens",
                  value: { intValue: 90 },
                },
              ],
            },
            {
              traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
              spanId: "23fdadcadda31073",
              parentSpanId: "00f067aa0ba902b7",
              name: "tool call: web_search",
              startTimeUnixNano: 1_700_000_000_100_000_000,
              endTimeUnixNano: 1_700_000_000_300_000_000,
              attributes: [
                {
                  key: "gen_ai.tool.name",
                  value: { stringValue: "web_search" },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

function dropFile(json: string) {
  const file = new File([json], "trace.json", { type: "application/json" });
  fireEvent.drop(screen.getByTestId("drop-zone"), {
    dataTransfer: { files: [file] },
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("App", () => {
  test("renders the heading and the loaders", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "React Agent Trace Viewer" })).toBeTruthy();
    expect(screen.getAllByText(/OTLP JSON/).length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Trace URL")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Load LangGraph-style sample" })).toBeTruthy();
  });

  test("loads the bundled LangGraph sample with tokens, cost and totals", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Load LangGraph-style sample" }));
    expect(await screen.findByText("tool call: web_search")).toBeTruthy();
    expect(screen.getAllByText("gpt-4o").length).toBeGreaterThan(0);
    expect(screen.getByText("tokens: 150 in / 90 out")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain(
      "Totals: 450 input tokens, 210 output tokens, $0.0054 across 2 costed steps.",
    );
    expect(screen.getByText("cost: $0.0021") ?? screen.getAllByText(/cost:/).length).toBeTruthy();
  });

  test("loads the AutoGen and CrewAI samples with nested tool calls", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Load AutoGen-style sample" }));
    expect(screen.getAllByText("tool: python_executor").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Load CrewAI-style sample" }));
    expect(screen.getAllByText("tool: file_reader").length).toBeGreaterThan(0);
  });

  test("loads a dropped OTLP JSON file", async () => {
    render(<App />);
    dropFile(JSON.stringify(singleTrace));
    expect(await screen.findByText("tool call: web_search")).toBeTruthy();
  });

  test("loads a file chosen with the file input", async () => {
    render(<App />);
    const file = new File([JSON.stringify(singleTrace)], "trace.json", {
      type: "application/json",
    });
    fireEvent.change(screen.getByLabelText("or choose a file"), {
      target: { files: [file] },
    });
    expect(await screen.findByText("tool call: web_search")).toBeTruthy();
  });

  test("switches between multiple traces in one export", async () => {
    const twoTraces = {
      resourceSpans: [
        {
          scopeSpans: [
            {
              spans: [
                {
                  traceId: "t1",
                  spanId: "s1",
                  name: "first run",
                  startTimeUnixNano: 1,
                  endTimeUnixNano: 2,
                  attributes: [],
                },
                {
                  traceId: "t2",
                  spanId: "s2",
                  name: "second run",
                  startTimeUnixNano: 1,
                  endTimeUnixNano: 2,
                  attributes: [],
                },
              ],
            },
          ],
        },
      ],
    };
    render(<App />);
    dropFile(JSON.stringify(twoTraces));
    expect(await screen.findAllByText("first run")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "second run" }));
    expect(screen.getAllByText("second run").length).toBeGreaterThanOrEqual(2);
  });

  test("loads a trace from a URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify(singleTrace),
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    fireEvent.change(screen.getByLabelText("Trace URL"), {
      target: { value: "https://example.test/trace.json" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Load URL" }));
    expect(await screen.findByText("tool call: web_search")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith("https://example.test/trace.json");
  });

  test("ignores an empty URL submission", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Load URL" }));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("shows an error for a failed URL request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 404, text: async () => "" }),
    );
    render(<App />);
    fireEvent.change(screen.getByLabelText("Trace URL"), {
      target: { value: "https://example.test/missing.json" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Load URL" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Request failed with status 404.");
  });

  test("shows an error when the URL fetch throws", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    render(<App />);
    fireEvent.change(screen.getByLabelText("Trace URL"), {
      target: { value: "https://example.test/trace.json" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Load URL" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Could not fetch the trace URL.");
  });

  test("shows an error for invalid JSON", async () => {
    render(<App />);
    dropFile("not json");
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Input is not valid JSON.");
  });

  test("shows an error for an export without spans", async () => {
    render(<App />);
    dropFile('{"resourceSpans":[]}');
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("No spans found in the export.");
  });

  test("shows an error when the timeline is too deep", async () => {
    const spans = Array.from({ length: 65 }, (_, index) => ({
      traceId: "deep",
      spanId: `s${index}`,
      parentSpanId: index === 0 ? undefined : `s${index - 1}`,
      name: `step ${index}`,
      startTimeUnixNano: index,
      endTimeUnixNano: index + 1,
      attributes: [],
    }));
    render(<App />);
    dropFile(JSON.stringify({ resourceSpans: [{ scopeSpans: [{ spans }] }] }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Span nesting exceeds 64 levels.");
  });

  test("editing the price table updates the totals", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Load LangGraph-style sample" }));
    await screen.findByText("tool call: web_search");
    expect(screen.getByRole("status").textContent).toContain("$0.0054");
    fireEvent.change(screen.getByLabelText("gpt-4o input price per million tokens"), {
      target: { value: "0" },
    });
    fireEvent.change(screen.getByLabelText("gpt-4o output price per million tokens"), {
      target: { value: "0" },
    });
    expect(screen.getByRole("status").textContent).toContain("$0.0000");
    fireEvent.change(screen.getByLabelText("gpt-4o input price per million tokens"), {
      target: { value: "-5" },
    });
    expect(screen.getByRole("status").textContent).toContain("$0.0000");
  });
});
