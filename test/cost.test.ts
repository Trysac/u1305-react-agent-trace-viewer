import { describe, expect, test } from "vitest";
import { DEFAULT_PRICES, formatCost, stepCost, traceTotals } from "../src/cost";
import type { TraceSpan } from "../src/otlp";

function span(
  model: string | null,
  inputTokens: number | null,
  outputTokens: number | null,
): TraceSpan {
  return {
    spanId: "s",
    parentSpanId: null,
    name: "step",
    kind: 0,
    startTimeUnixNano: 0,
    endTimeUnixNano: 1,
    attributes: {},
    system: null,
    operationName: null,
    model,
    inputTokens,
    outputTokens,
    toolName: null,
    toolDescription: null,
    prompt: null,
    completion: null,
  };
}

describe("stepCost", () => {
  test("uses the per-model price per million tokens", () => {
    expect(stepCost(span("gpt-4o", 150, 90), DEFAULT_PRICES)).toBeCloseTo(0.0021, 10);
  });

  test("handles partial token counts", () => {
    expect(stepCost(span("gpt-4o", 1_000_000, null), DEFAULT_PRICES)).toBeCloseTo(5, 10);
  });

  test("returns null without tokens or without a known model", () => {
    expect(stepCost(span("gpt-4o", null, null), DEFAULT_PRICES)).toBeNull();
    expect(stepCost(span("unknown-model", 10, 10), DEFAULT_PRICES)).toBeNull();
    expect(stepCost(span(null, 10, 10), DEFAULT_PRICES)).toBeNull();
  });
});

describe("traceTotals", () => {
  test("sums tokens and cost across the steps of a trace", () => {
    const totals = traceTotals(
      [span("gpt-4o", 150, 90), span("gpt-4o", 300, 120), span(null, null, null)],
      DEFAULT_PRICES,
    );
    expect(totals.inputTokens).toBe(450);
    expect(totals.outputTokens).toBe(210);
    expect(totals.cost).toBeCloseTo(0.0054, 10);
    expect(totals.steps).toBe(2);
  });
});

describe("formatCost", () => {
  test("formats USD with four decimals", () => {
    expect(formatCost(0.0021)).toBe("$0.0021");
    expect(formatCost(0)).toBe("$0.0000");
  });
});
