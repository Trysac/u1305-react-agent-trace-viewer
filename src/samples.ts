/**
 * Sample traces written by hand in OTLP JSON shape. Each one imitates a run of
 * an agent framework; none was exported by it.
 */

export interface SampleTrace {
  id: string;
  label: string;
  document: unknown;
}

type RawAttribute = {
  key: string;
  value: { stringValue: string } | { intValue: number };
};

function attr(key: string, value: string): RawAttribute {
  return { key, value: { stringValue: value } };
}

function intAttr(key: string, value: number): RawAttribute {
  return { key, value: { intValue: value } };
}

function span(
  traceId: string,
  spanId: string,
  parentSpanId: string | null,
  name: string,
  startTimeUnixNano: number,
  endTimeUnixNano: number,
  attributes: RawAttribute[],
): Record<string, unknown> {
  const record: Record<string, unknown> = {
    traceId,
    spanId,
    name,
    startTimeUnixNano,
    endTimeUnixNano,
    attributes,
  };
  if (parentSpanId !== null) {
    record.parentSpanId = parentSpanId;
  }
  return record;
}

function doc(spans: Record<string, unknown>[]): unknown {
  return { resourceSpans: [{ scopeSpans: [{ spans }] }] };
}

const LANGGRAPH_TRACE_ID = "4bf92f3577b34da6a3ce929d0e0e4736";
const langgraph = doc([
  span(
    LANGGRAPH_TRACE_ID,
    "00f067aa0ba902b7",
    null,
    "agent run",
    1_700_000_000_000_000_000,
    1_700_000_000_600_000_000,
    [
      attr("gen_ai.system", "openai"),
      attr("gen_ai.operation.name", "run_agent"),
      attr("gen_ai.request.model", "gpt-4o"),
      intAttr("gen_ai.usage.input_tokens", 150),
      intAttr("gen_ai.usage.output_tokens", 90),
      attr("gen_ai.prompt", "Summarize the latest OpenTelemetry release."),
      attr("gen_ai.completion", "OpenTelemetry 2.0 ships stable GenAI conventions."),
    ],
  ),
  span(
    LANGGRAPH_TRACE_ID,
    "23fdadcadda31073",
    "00f067aa0ba902b7",
    "tool call: web_search",
    1_700_000_000_100_000_000,
    1_700_000_000_300_000_000,
    [
      attr("gen_ai.tool.name", "web_search"),
      attr("gen_ai.tool.description", "Search the web for a query"),
      attr("gen_ai.tool.call.id", "call_web_search_1"),
    ],
  ),
  span(
    LANGGRAPH_TRACE_ID,
    "3a4b5c6d7e8f9012",
    "00f067aa0ba902b7",
    "llm step: generate answer",
    1_700_000_000_350_000_000,
    1_700_000_000_580_000_000,
    [
      attr("gen_ai.request.model", "gpt-4o"),
      intAttr("gen_ai.usage.input_tokens", 300),
      intAttr("gen_ai.usage.output_tokens", 120),
    ],
  ),
]);

const AUTOGEN_TRACE_ID = "aa1b2c3d4e5f60718293a4b5c6d7e8f9";
const autogen = doc([
  span(
    AUTOGEN_TRACE_ID,
    "b100000000000001",
    null,
    "autogen run",
    1_700_000_001_000_000_000,
    1_700_000_001_800_000_000,
    [
      attr("gen_ai.system", "anthropic"),
      attr("gen_ai.operation.name", "run_chat"),
      attr("gen_ai.request.model", "claude-3-5-sonnet"),
      intAttr("gen_ai.usage.input_tokens", 200),
      intAttr("gen_ai.usage.output_tokens", 60),
      attr("gen_ai.prompt", "Write a function to reverse a string."),
      attr("gen_ai.completion", "def reverse(s): return s[::-1]"),
    ],
  ),
  span(
    AUTOGEN_TRACE_ID,
    "b100000000000002",
    "b100000000000001",
    "tool call: python_executor",
    1_700_000_001_100_000_000,
    1_700_000_001_500_000_000,
    [
      attr("gen_ai.tool.name", "python_executor"),
      attr("gen_ai.tool.description", "Execute Python code in a sandbox"),
      attr("gen_ai.tool.call.id", "call_python_1"),
    ],
  ),
  span(
    AUTOGEN_TRACE_ID,
    "b100000000000003",
    "b100000000000002",
    "python_executor.run",
    1_700_000_001_200_000_000,
    1_700_000_001_400_000_000,
    [
      attr("gen_ai.tool.name", "python_executor"),
      attr("gen_ai.tool.description", "Run the generated snippet"),
      attr("gen_ai.tool.call.id", "call_python_2"),
    ],
  ),
  span(
    AUTOGEN_TRACE_ID,
    "b100000000000004",
    "b100000000000001",
    "llm step: review output",
    1_700_000_001_550_000_000,
    1_700_000_001_750_000_000,
    [
      attr("gen_ai.request.model", "claude-3-5-sonnet"),
      intAttr("gen_ai.usage.input_tokens", 250),
      intAttr("gen_ai.usage.output_tokens", 80),
    ],
  ),
]);

const CREWAI_TRACE_ID = "bb2c3d4e5f60718293a4b5c6d7e8f9a";
const crewai = doc([
  span(
    CREWAI_TRACE_ID,
    "c100000000000001",
    null,
    "crew run",
    1_700_000_002_000_000_000,
    1_700_000_002_900_000_000,
    [
      attr("gen_ai.system", "gemini"),
      attr("gen_ai.operation.name", "run_crew"),
      attr("gen_ai.request.model", "gemini-1.5-pro"),
      intAttr("gen_ai.usage.input_tokens", 80),
      intAttr("gen_ai.usage.output_tokens", 40),
    ],
  ),
  span(
    CREWAI_TRACE_ID,
    "c100000000000002",
    "c100000000000001",
    "agent: researcher",
    1_700_000_002_100_000_000,
    1_700_000_002_400_000_000,
    [
      attr("gen_ai.request.model", "gemini-1.5-pro"),
      intAttr("gen_ai.usage.input_tokens", 400),
      intAttr("gen_ai.usage.output_tokens", 150),
    ],
  ),
  span(
    CREWAI_TRACE_ID,
    "c100000000000003",
    "c100000000000002",
    "tool call: file_reader",
    1_700_000_002_150_000_000,
    1_700_000_002_300_000_000,
    [
      attr("gen_ai.tool.name", "file_reader"),
      attr("gen_ai.tool.description", "Read a file from disk"),
      attr("gen_ai.tool.call.id", "call_file_1"),
    ],
  ),
  span(
    CREWAI_TRACE_ID,
    "c100000000000004",
    "c100000000000001",
    "agent: writer",
    1_700_000_002_450_000_000,
    1_700_000_002_850_000_000,
    [
      attr("gen_ai.request.model", "gemini-1.5-pro"),
      intAttr("gen_ai.usage.input_tokens", 500),
      intAttr("gen_ai.usage.output_tokens", 200),
    ],
  ),
]);

export const SAMPLE_TRACES: SampleTrace[] = [
  { id: "langgraph", label: "LangGraph-style", document: langgraph },
  { id: "autogen", label: "AutoGen-style", document: autogen },
  { id: "crewai", label: "CrewAI-style", document: crewai },
];
