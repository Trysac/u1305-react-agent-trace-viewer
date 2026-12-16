# Security practices

How this repository keeps the app and its users safe. The disclosure policy is in [../SECURITY.md](../SECURITY.md).

## Threat model

Defended:

- Oversized input: `parseOtlp` rejects text longer than `MAX_INPUT_BYTES` (5,000,000 characters) with `INPUT_TOO_LARGE`.
- Too many spans: `parseOtlpDocument` rejects an export with more than `MAX_SPANS` (5,000) spans with `TOO_MANY_SPANS`.
- Deep nesting: `buildTimeline` rejects nesting deeper than `MAX_DEPTH` (64) with `TIMELINE_TOO_DEEP`.
- Invalid input: empty text, invalid JSON and documents without a `resourceSpans` array raise typed `TraceViewerError` codes instead of rendering partial state.
- Malformed spans: spans without a `spanId`, attributes without a string `key` or unsupported attribute value types are skipped.
- Negative prices: the App ignores negative or non-finite price edits.
- Script injection: prompt and completion attributes are rendered as React text in `<pre>` elements; no `dangerouslySetInnerHTML`, `eval` or dynamic `Function` is used.

Not defended:

- Trace content is not redacted. Prompts, completions and tool descriptions are displayed as provided, within the parser limits.
- URL loading calls `fetch(url)` on the URL the user enters. It has no allowlist and is subject to the browser CORS rules; it is not a server-side proxy.
- There is no authentication, authorization, storage or multi-user isolation.
- The price table is user-edited and not verified against any provider.
- Very large prompts or completions within the 5,000,000-character input limit can still consume browser memory.

## Secrets

- No secrets, tokens or credentials are needed by the app. It has no server component and no environment-based API keys.
- Trace data stays in the browser tab; the app does not write it to storage or send it to a service.

## Dependencies

- The source imports React and React DOM; no other runtime package is used by the code in `src/`.
- The app is a static bundle; everything in it is public.

## Code

- No `eval`, dynamic `Function` construction or `dangerouslySetInnerHTML`; React escapes rendered text.
- Parser and timeline limits are enforced before rendering.
- The App handles parser, fetch and timeline errors with visible alert messages.

## Deployment

- The build is static and the demo is deployed on GitHub Pages per the specification. No server, database or secrets are part of the deployment.
