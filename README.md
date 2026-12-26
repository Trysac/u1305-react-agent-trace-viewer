# @trysac/react-agent-trace-viewer

React viewer for OpenTelemetry GenAI agent traces: it loads an OTLP JSON export and shows the agent run as a timeline with tool calls, tokens and cost per step. Agent traces in OpenTelemetry GenAI format are hard to read in generic tracing UIs because tool calls, token counts and cost per step are buried in attributes; this static viewer surfaces them.

## Features

- Loads OTLP JSON traces from a file drop, a file picker or a URL.
- Parses `gen_ai.*` semantic convention attributes: system, operation name, request model, input/output tokens, tool name/description, prompt and completion.
- Bundles three sample traces that render as a timeline with nested tool calls. They were written by hand in the style of LangGraph, AutoGen and CrewAI; they are not exports of those frameworks.
- Each timeline step shows model, input and output tokens and cost from an editable price table; totals are shown per trace.
- Prompt and completion attributes are shown in a collapsible block when present.
- Everything runs in the browser; no backend, no live model, no remote service.

## Usage

```ts
import { parseOtlp } from "./src/otlp";
import { buildTimeline } from "./src/timeline";
import { DEFAULT_PRICES, traceTotals } from "./src/cost";
import { SAMPLE_TRACES } from "./src/samples";

const traces = parseOtlp(JSON.stringify(SAMPLE_TRACES[0]!.document));
const timeline = buildTimeline(traces[0]!);
const totals = traceTotals(traces[0]!.spans, DEFAULT_PRICES);
console.log(timeline[0]!.span.name, totals.cost);
```

## Public API

`parseOtlp(text: string): Trace[]` and `parseOtlpDocument(document: unknown): Trace[]` parse OTLP JSON. `parseOtlp` throws `TraceViewerError` with codes `EMPTY_INPUT`, `INPUT_TOO_LARGE`, `INVALID_JSON`, `INVALID_OTLP` or `TOO_MANY_SPANS`; `parseOtlpDocument` throws `INVALID_OTLP` or `TOO_MANY_SPANS`.

`buildTimeline(trace: Trace): TraceNode[]` builds the span tree, treats missing parents as roots, breaks parent cycles by surfacing extra roots, and throws `TraceViewerError` with code `TIMELINE_TOO_DEEP` past `MAX_DEPTH`.

`durationMs(span)`, `stepCost(span, prices)`, `traceTotals(spans, prices)` and `formatCost(cost)` cover duration, per-step cost, per-trace totals and USD formatting. `stepCost` returns `null` for spans without tokens or without a model entry in the `PriceTable`; `DEFAULT_PRICES` is the editable starting table for gpt-4o, gpt-4o-mini, claude-3-5-sonnet and gemini-1.5-pro.

Limits: `MAX_INPUT_BYTES` = 5,000,000 characters, `MAX_SPANS` = 5,000 spans, `MAX_DEPTH` = 64 nesting levels. The App adds `NO_TRACES` when an export parses to zero traces. `App` is exported from `src/App.tsx` and mounted by `src/main.tsx`.

## Limits

The viewer reads what the OpenTelemetry `gen_ai.*` conventions define. It has not been tested with traces exported by a real agent run, and a framework that uses other attribute names shows its spans without model, tokens or cost. The default prices are a starting point to edit, not a current price list.

## How to verify

Install dependencies with `npm install`. The Vitest suites in `test/` cover the OTLP parser, timeline, cost module and App loaders, including error paths; they mock `fetch` and never call a live model or remote service. See [docs/TESTING.md](docs/TESTING.md) for the file-by-file coverage.

## Demo

A static demo built with the factory Vite React template is deployed on GitHub Pages; it ships the bundled sample traces, so the timeline, tokens and cost can be explored without any backend.

## Development

See [docs/TESTING.md](docs/TESTING.md) for the test files and [docs/SECURITY.md](docs/SECURITY.md) for the threat model. The source is React and TypeScript under `src/`; the app mounts in `src/main.tsx` and has no server component.

## License

MIT
