# Project record: react-agent-trace-viewer

## Objective

A static React viewer for OpenTelemetry GenAI agent traces: load an OTLP JSON export and show the agent run as a timeline with tool calls, token counts and USD cost per step. It is for developers who have an OTLP export and need to inspect agent steps without a tracing backend.

## Scope

In scope:

- Loading OTLP JSON from file drop, file picker or URL.
- Parsing `gen_ai.*` semantic convention attributes (system, operation name, model, input/output tokens, tool name/description, prompt and completion).
- Grouping spans by `traceId` and building a nested, cycle-safe timeline.
- Showing model, input/output tokens and cost per step from an editable per-model price table, with totals per trace.
- Bundled sample traces, written by hand in the style of LangGraph, AutoGen and CrewAI.
- Static deployment on GitHub Pages with the bundled samples.

Out of scope:

- Collecting, receiving or storing live traces; there is no backend or database.
- Calling a live model or any model API.
- Redacting secrets or personal data from trace attributes before display.
- Fetching model prices from a remote service.
- Supporting trace formats other than OTLP JSON.
- Authentication, authorization or multi-user accounts.

## Timeline

| Date | Milestone |
|---|---|
| 2026 | Repository created from the factory web-app template. |

## Effort metrics

| Metric | Value | Source |
|---|---|---|
| Tokens (input / output) | 922130 / 65215 | factory ledger |
| Hours (human) | pending measurement | time log |
| Cost (USD) | 0.4839 | factory ledger |

## Factory run u1305 (measured from API usage)

| Date (UTC) | Phase | Model | Batch | Input | Output | Cache write | Cache read | Cost (USD) |
|---|---|---|---|---|---|---|---|---|
| 2026-12-15 | generation | glm-5.3 | yes | 4848 | 40193 | 0 | 0 | 0.1836 |
| 2026-12-15 | fix-1 | glm-5.3 | no | 69152 | 2322 | 0 | 144832 | 0.1447 |
| 2026-12-15 | fix-2 | glm-5.3 | no | 39053 | 2750 | 0 | 52928 | 0.0805 |
| 2026-12-15 | audit | deepseek-v4.1-flash-1017 | no | 141407 | 8527 | 0 | 449920 | 0.0554 |
| 2026-12-15 | docs | deepseek-v4.1-flash-1017 | no | 19990 | 11423 | 0 | 0 | 0.0197 |

Total: $0.4839. Prices: huawei line, as measured by its adapter. Providers serve the current version of each model id, so the date tells which version answered; versions, launch stages and price sources per line are in the factory's model register (docs/MODELS.md).

### Run summary

| Field | Value |
|---|---|
| Configuration | config-2 |
| Generation model | glm-5.3 |
| Generation effort | low |
| Fix rounds | 2 |
| Elapsed (queue to ready) | 182.1 min |

| Round | Gate results |
|---|---|
| 0 | lint+format failed |
| 1 | lint+format ok, types ok, tests failed |
| 2 | lint+format ok, types ok, tests ok, build ok, e2e ok, accessibility ok, lighthouse ok, docs ok, secrets ok, audit ok |
