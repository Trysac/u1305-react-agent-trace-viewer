import { describe, expect, test } from "vitest";
import { MAX_DEPTH, TraceViewerError } from "../src/errors";
import type { Trace, TraceSpan } from "../src/otlp";
import { buildTimeline, durationMs } from "../src/timeline";

function makeSpan(spanId: string, parentSpanId: string | null, start = 0): TraceSpan {
  return {
    spanId,
    parentSpanId,
    name: `span ${spanId}`,
    kind: 0,
    startTimeUnixNano: start,
    endTimeUnixNano: start + 1_000_000,
    attributes: {},
    system: null,
    operationName: null,
    model: null,
    inputTokens: null,
    outputTokens: null,
    toolName: null,
    toolDescription: null,
    prompt: null,
    completion: null,
  };
}

function makeTrace(spans: TraceSpan[]): Trace {
  return { traceId: "t", name: "trace", spans };
}

describe("buildTimeline", () => {
  test("builds a nested timeline with children sorted by start time", () => {
    const root = makeSpan("root", null);
    const late = makeSpan("late", "root", 20);
    const early = makeSpan("early", "root", 5);
    const leaf = makeSpan("leaf", "late", 30);
    const timeline = buildTimeline(makeTrace([root, late, early, leaf]));
    expect(timeline).toHaveLength(1);
    expect(timeline[0]?.span.spanId).toBe("root");
    expect(timeline[0]?.children.map((child) => child.span.spanId)).toEqual(["early", "late"]);
    expect(timeline[0]?.children[1]?.children[0]?.span.spanId).toBe("leaf");
    expect(timeline[0]?.children[1]?.depth).toBe(1);
    expect(timeline[0]?.children[1]?.children[0]?.depth).toBe(2);
  });

  test("spans with a missing parent become roots", () => {
    const timeline = buildTimeline(makeTrace([makeSpan("orphan", "missing")]));
    expect(timeline).toHaveLength(1);
    expect(timeline[0]?.span.spanId).toBe("orphan");
  });

  test("parent cycles are surfaced as roots instead of looping", () => {
    const a = makeSpan("a", "b");
    const b = makeSpan("b", "a");
    const timeline = buildTimeline(makeTrace([a, b]));
    expect(timeline).toHaveLength(1);
    expect(timeline[0]?.children).toHaveLength(1);
  });

  test("rejects nesting deeper than the depth limit", () => {
    const spans = Array.from({ length: MAX_DEPTH + 2 }, (_, index) =>
      makeSpan(`s${index}`, index === 0 ? null : `s${index - 1}`),
    );
    expect(() => buildTimeline(makeTrace(spans))).toThrow(TraceViewerError);
    try {
      buildTimeline(makeTrace(spans));
    } catch (cause) {
      expect((cause as TraceViewerError).code).toBe("TIMELINE_TOO_DEEP");
    }
  });
});

describe("durationMs", () => {
  test("converts nanoseconds to milliseconds", () => {
    expect(durationMs(makeSpan("s", null))).toBe(1);
  });

  test("clamps negative durations to zero", () => {
    const span = makeSpan("s", null);
    span.endTimeUnixNano = -5;
    expect(durationMs(span)).toBe(0);
  });
});
