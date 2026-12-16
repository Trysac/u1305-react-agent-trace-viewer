import { describe, expect, test } from "vitest";
import { MAX_INPUT_BYTES, MAX_SPANS, TraceViewerError } from "../src/errors";
import { parseOtlp, parseOtlpDocument } from "../src/otlp";

const export_ = {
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
                { key: "gen_ai.system", value: { stringValue: "openai" } },
                {
                  key: "gen_ai.operation.name",
                  value: { stringValue: "run_agent" },
                },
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
                {
                  key: "gen_ai.tool.name",
                  value: { stringValue: "web_search" },
                },
                { key: "flag", value: { boolValue: true } },
                { key: "ratio", value: { doubleValue: 0.5 } },
                { key: "bad", value: { bytesValue: "AAA=" } },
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
                  key: "gen_ai.tool.description",
                  value: { stringValue: "Search the web" },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

function expectErrorCode(action: () => unknown, code: string) {
  try {
    action();
  } catch (cause) {
    expect(cause).toBeInstanceOf(TraceViewerError);
    expect((cause as TraceViewerError).code).toBe(code);
    return;
  }
  throw new Error(`expected a TraceViewerError with code ${code}`);
}

describe("parseOtlpDocument", () => {
  test("parses gen_ai semantic convention attributes", () => {
    const traces = parseOtlpDocument(export_);
    expect(traces).toHaveLength(1);
    const root = traces[0]?.spans.find((span) => span.parentSpanId === null);
    expect(root?.name).toBe("agent run");
    expect(root?.system).toBe("openai");
    expect(root?.operationName).toBe("run_agent");
    expect(root?.model).toBe("gpt-4o");
    expect(root?.inputTokens).toBe(150);
    expect(root?.outputTokens).toBe(90);
    expect(root?.toolName).toBe("web_search");
    expect(root?.attributes.flag).toBe(true);
    expect(root?.attributes.ratio).toBe(0.5);
    expect(root?.attributes.bad).toBeUndefined();
    const child = traces[0]?.spans.find((span) => span.spanId === "23fdadcadda31073");
    expect(child?.parentSpanId).toBe("00f067aa0ba902b7");
    expect(child?.toolDescription).toBe("Search the web");
  });

  test("handles string int values, missing names and missing span ids", () => {
    const traces = parseOtlpDocument({
      resourceSpans: [
        {
          scopeSpans: [
            {
              spans: [
                {
                  traceId: "t",
                  spanId: "a",
                  attributes: [
                    {
                      key: "gen_ai.usage.input_tokens",
                      value: { intValue: "42" },
                    },
                  ],
                },
                { traceId: "t", name: "no id" },
                { traceId: "t", spanId: "b", parentSpanId: "" },
              ],
            },
          ],
        },
      ],
    });
    expect(traces).toHaveLength(1);
    expect(traces[0]?.spans).toHaveLength(2);
    expect(traces[0]?.spans[0]?.inputTokens).toBe(42);
    expect(traces[0]?.spans[1]?.name).toBe("b");
    expect(traces[0]?.spans[1]?.parentSpanId).toBeNull();
  });

  test("groups spans by trace id and names each trace after its root", () => {
    const traces = parseOtlpDocument({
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
                },
                {
                  traceId: "t2",
                  spanId: "s2",
                  name: "second run",
                  startTimeUnixNano: 1,
                  endTimeUnixNano: 2,
                },
              ],
            },
          ],
        },
      ],
    });
    expect(traces).toHaveLength(2);
    expect(traces[0]?.name).toBe("first run");
    expect(traces[1]?.name).toBe("second run");
  });

  test("skips malformed resource and scope spans", () => {
    expect(parseOtlpDocument({ resourceSpans: [] })).toEqual([]);
    expect(
      parseOtlpDocument({
        resourceSpans: [null, { scopeSpans: [null, { spans: [] }] }],
      }),
    ).toEqual([]);
  });

  test("rejects exports with too many spans", () => {
    const many = {
      resourceSpans: [
        {
          scopeSpans: [
            {
              spans: Array.from({ length: MAX_SPANS + 1 }, (_, index) => ({
                traceId: "t",
                spanId: `s${index}`,
              })),
            },
          ],
        },
      ],
    };
    expectErrorCode(() => parseOtlpDocument(many), "TOO_MANY_SPANS");
  });

  test("rejects documents without a resourceSpans array", () => {
    expectErrorCode(() => parseOtlpDocument({}), "INVALID_OTLP");
    expectErrorCode(() => parseOtlpDocument(null), "INVALID_OTLP");
  });
});

describe("parseOtlp", () => {
  test("parses a JSON text export", () => {
    const traces = parseOtlp(JSON.stringify(export_));
    expect(traces).toHaveLength(1);
    expect(traces[0]?.spans).toHaveLength(2);
  });

  test("rejects empty input", () => {
    expectErrorCode(() => parseOtlp(""), "EMPTY_INPUT");
  });

  test("rejects input above the size limit", () => {
    expectErrorCode(() => parseOtlp("x".repeat(MAX_INPUT_BYTES + 1)), "INPUT_TOO_LARGE");
  });

  test("rejects invalid JSON", () => {
    expectErrorCode(() => parseOtlp("not json"), "INVALID_JSON");
  });
});
