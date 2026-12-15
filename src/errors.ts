/** Shared limits and the single typed error for the trace viewer. */

/** Maximum accepted input size, in characters (<= its byte length). */
export const MAX_INPUT_BYTES = 5_000_000;

/** Maximum number of spans accepted in one OTLP export. */
export const MAX_SPANS = 5_000;

/** Maximum span nesting depth rendered as a timeline. */
export const MAX_DEPTH = 64;

/**
 * Base error of the trace viewer. `code` is a stable machine-readable string;
 * messages never contain secrets or more than 200 characters of input.
 */
export class TraceViewerError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "TraceViewerError";
    this.code = code;
  }
}
