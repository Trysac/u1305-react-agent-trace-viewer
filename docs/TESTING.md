# Testing

## Tools

- Vitest runs the suites in `test/`.
- `test/App.test.tsx` uses `@testing-library/react` with `cleanup` and `fireEvent`; it stubs `fetch` with `vi.stubGlobal` and unstubs it after each test.
- The parser, timeline, cost and greet suites are plain Vitest tests.

## Commands

- Run the Vitest suites in `test/` with the project test command (for example `npx vitest run`).
- No test calls a live model or a remote service; the only network call is `fetch`, which `test/App.test.tsx` mocks.

## Rules

- Tests exercise parser, timeline and cost behavior through exported functions; App tests use accessible roles, labels and visible text.
- App tests clean up the DOM and unstub globals after each test.
- Bundled samples and inline OTLP fixtures are the only trace inputs; no live model or remote service is contacted.

## Files

- `test/otlp.test.ts` covers `parseOtlpDocument` and `parseOtlp`: `gen_ai.*` attributes (system, operation name, model, input/output tokens, tool name, tool description), boolean and double attributes, unsupported `bytesValue` ignored, string `intValue`, missing names and span ids, grouping by `traceId`, root naming, malformed resource/scope spans, `TOO_MANY_SPANS`, `INVALID_OTLP`, `EMPTY_INPUT`, `INPUT_TOO_LARGE` and `INVALID_JSON`.
- `test/timeline.test.ts` covers `buildTimeline` (nested children sorted by start time, orphan spans as roots, parent cycles surfaced as roots, `TIMELINE_TOO_DEEP`) and `durationMs` (nanoseconds to milliseconds, negative durations clamped to zero).
- `test/cost.test.ts` covers `stepCost` (per-model price, partial token counts, `null` for missing tokens or unknown model), `traceTotals` (token and cost sums with costed-step count) and `formatCost` (four decimals).
- `test/App.test.tsx` covers the heading and loaders, all three bundled samples, dropped file, file input, switching between multiple traces, URL loading with mocked `fetch`, empty URL ignored, failed HTTP status, fetch rejection, invalid JSON, export without spans, timeline depth error, and price-table edits updating totals while negative prices are ignored.
- `test/greet.test.ts` covers `greet`: trimmed name and `null` for an empty name.

## Reports

Vitest reports results to the console; failures identify the suite and test name.
