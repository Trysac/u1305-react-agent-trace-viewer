import { MAX_INPUT_BYTES, MAX_SPANS, TraceViewerError } from "./errors";

/** Flattened OTLP attribute value. */
export type AttributeValue = string | number | boolean;

/** One span of a trace, with the gen_ai.* semantic conventions extracted. */
export interface TraceSpan {
  spanId: string;
  parentSpanId: string | null;
  name: string;
  kind: number;
  startTimeUnixNano: number;
  endTimeUnixNano: number;
  attributes: Record<string, AttributeValue>;
  system: string | null;
  operationName: string | null;
  model: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  toolName: string | null;
  toolDescription: string | null;
  prompt: string | null;
  completion: string | null;
}

/** All spans sharing one traceId. */
export interface Trace {
  traceId: string;
  name: string;
  spans: TraceSpan[];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readAttrValue(raw: unknown): AttributeValue | null {
  const record = asRecord(raw);
  if (record === null) {
    return null;
  }
  if (typeof record.stringValue === "string") {
    return record.stringValue;
  }
  if (typeof record.boolValue === "boolean") {
    return record.boolValue;
  }
  if (record.intValue !== undefined) {
    const parsed = Number(record.intValue);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  if (typeof record.doubleValue === "number" && Number.isFinite(record.doubleValue)) {
    return record.doubleValue;
  }
  return null;
}

function pickString(attributes: Record<string, AttributeValue>, key: string): string | null {
  const value = attributes[key];
  return typeof value === "string" ? value : null;
}

function pickNumber(attributes: Record<string, AttributeValue>, key: string): number | null {
  const value = attributes[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parseSpan(raw: unknown): TraceSpan | null {
  const record = asRecord(raw);
  if (record === null) {
    return null;
  }
  const spanId = typeof record.spanId === "string" ? record.spanId : "";
  if (spanId === "") {
    return null;
  }
  const attributes: Record<string, AttributeValue> = {};
  if (Array.isArray(record.attributes)) {
    for (const item of record.attributes) {
      const attribute = asRecord(item);
      if (attribute === null || typeof attribute.key !== "string") {
        continue;
      }
      const value = readAttrValue(attribute.value);
      if (value !== null) {
        attributes[attribute.key] = value;
      }
    }
  }
  const start = Number(record.startTimeUnixNano ?? 0);
  const end = Number(record.endTimeUnixNano ?? start);
  const parentSpanId =
    typeof record.parentSpanId === "string" && record.parentSpanId !== ""
      ? record.parentSpanId
      : null;
  return {
    spanId,
    parentSpanId,
    name: typeof record.name === "string" && record.name !== "" ? record.name : spanId,
    kind: typeof record.kind === "number" ? record.kind : 0,
    startTimeUnixNano: Number.isFinite(start) ? start : 0,
    endTimeUnixNano: Number.isFinite(end) ? end : 0,
    attributes,
    system: pickString(attributes, "gen_ai.system"),
    operationName: pickString(attributes, "gen_ai.operation.name"),
    model: pickString(attributes, "gen_ai.request.model"),
    inputTokens: pickNumber(attributes, "gen_ai.usage.input_tokens"),
    outputTokens: pickNumber(attributes, "gen_ai.usage.output_tokens"),
    toolName: pickString(attributes, "gen_ai.tool.name"),
    toolDescription: pickString(attributes, "gen_ai.tool.description"),
    prompt: pickString(attributes, "gen_ai.prompt"),
    completion: pickString(attributes, "gen_ai.completion"),
  };
}

/** Parses an already-decoded OTLP JSON document into traces. */
export function parseOtlpDocument(document: unknown): Trace[] {
  const root = asRecord(document);
  if (root === null || !Array.isArray(root.resourceSpans)) {
    throw new TraceViewerError("INVALID_OTLP", "OTLP JSON must contain a resourceSpans array.");
  }
  const byTrace = new Map<string, TraceSpan[]>();
  let count = 0;
  for (const resourceSpan of root.resourceSpans) {
    const resource = asRecord(resourceSpan);
    if (resource === null || !Array.isArray(resource.scopeSpans)) {
      continue;
    }
    for (const scopeSpan of resource.scopeSpans) {
      const scope = asRecord(scopeSpan);
      if (scope === null || !Array.isArray(scope.spans)) {
        continue;
      }
      for (const rawSpan of scope.spans) {
        count += 1;
        if (count > MAX_SPANS) {
          throw new TraceViewerError(
            "TOO_MANY_SPANS",
            `Trace export has more than ${MAX_SPANS} spans.`,
          );
        }
        const spanRecord = asRecord(rawSpan);
        const traceId =
          spanRecord !== null && typeof spanRecord.traceId === "string" && spanRecord.traceId !== ""
            ? spanRecord.traceId
            : "unknown-trace";
        const span = parseSpan(rawSpan);
        if (span === null) {
          continue;
        }
        const list = byTrace.get(traceId);
        if (list === undefined) {
          byTrace.set(traceId, [span]);
        } else {
          list.push(span);
        }
      }
    }
  }
  const traces: Trace[] = [];
  for (const [traceId, spans] of byTrace) {
    const rootSpan = spans.find((span) => span.parentSpanId === null);
    const first = spans[0];
    traces.push({
      traceId,
      name: rootSpan?.name ?? first?.name ?? traceId,
      spans,
    });
  }
  return traces;
}

/** Parses an OTLP JSON export (as text) into traces. */
export function parseOtlp(text: string): Trace[] {
  if (typeof text !== "string" || text.length === 0) {
    throw new TraceViewerError("EMPTY_INPUT", "Provide a non-empty OTLP JSON export.");
  }
  if (text.length > MAX_INPUT_BYTES) {
    throw new TraceViewerError(
      "INPUT_TOO_LARGE",
      `Input exceeds the ${MAX_INPUT_BYTES}-character limit.`,
    );
  }
  let document: unknown;
  try {
    document = JSON.parse(text);
  } catch {
    throw new TraceViewerError("INVALID_JSON", "Input is not valid JSON.");
  }
  return parseOtlpDocument(document);
}
