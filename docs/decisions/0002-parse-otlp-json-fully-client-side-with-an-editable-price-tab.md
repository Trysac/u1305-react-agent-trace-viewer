# Parse OTLP JSON fully client-side with an editable price table

Status: accepted (generated, pending human review)

## Context

Generic tracing UIs bury gen_ai.* attributes (tool calls, token counts, model names), and the demo must deploy as a static GitHub Pages site built from the factory Vite React template, with no backend and no live model or remote service in tests.

## Decision

Parse the OTLP JSON export entirely in the browser with named limits (5,000,000-character input, 5,000 spans, 64-level nesting depth) and a single typed TraceViewerError with stable machine-readable codes; compute token cost client-side from an editable per-model price table (USD per million tokens) with sane defaults; bundle the three framework sample traces as in-repo fixtures so the demo and all tests run offline.

## Consequences

The viewer works offline as a static page with zero runtime dependencies beyond React. Price defaults can drift from vendor pricing, so the table is user-editable per model. The size and depth limits protect the browser from hostile or malformed exports; inputs exceeding them fail with a typed error instead of degrading the page.
