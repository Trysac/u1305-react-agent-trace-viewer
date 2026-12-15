import type { TraceSpan } from "./otlp";

/** Price of one model in USD per million tokens. */
export interface ModelPrice {
  inputPerMillionTokens: number;
  outputPerMillionTokens: number;
}

/** Editable price table keyed by model name. */
export type PriceTable = Record<string, ModelPrice>;

/** Default prices; the UI lets the user edit every entry. */
export const DEFAULT_PRICES: PriceTable = {
  "gpt-4o": { inputPerMillionTokens: 5, outputPerMillionTokens: 15 },
  "gpt-4o-mini": { inputPerMillionTokens: 2.5, outputPerMillionTokens: 10 },
  "claude-3-5-sonnet": { inputPerMillionTokens: 3, outputPerMillionTokens: 15 },
  "gemini-1.5-pro": { inputPerMillionTokens: 1.25, outputPerMillionTokens: 5 },
};

/** Cost of one step in USD, or null when it cannot be priced. */
export function stepCost(span: TraceSpan, prices: PriceTable): number | null {
  if (span.inputTokens === null && span.outputTokens === null) {
    return null;
  }
  const price = span.model === null ? undefined : prices[span.model];
  if (price === undefined) {
    return null;
  }
  const inputTokens = span.inputTokens ?? 0;
  const outputTokens = span.outputTokens ?? 0;
  return (
    (inputTokens / 1_000_000) * price.inputPerMillionTokens +
    (outputTokens / 1_000_000) * price.outputPerMillionTokens
  );
}

/** Aggregated tokens and cost of a whole trace. */
export interface TraceTotals {
  inputTokens: number;
  outputTokens: number;
  cost: number;
  steps: number;
}

/** Sums tokens and cost over every span of a trace. */
export function traceTotals(spans: TraceSpan[], prices: PriceTable): TraceTotals {
  let inputTokens = 0;
  let outputTokens = 0;
  let cost = 0;
  let steps = 0;
  for (const span of spans) {
    inputTokens += span.inputTokens ?? 0;
    outputTokens += span.outputTokens ?? 0;
    const step = stepCost(span, prices);
    if (step !== null) {
      cost += step;
      steps += 1;
    }
  }
  return { inputTokens, outputTokens, cost, steps };
}

/** Formats a USD cost with four decimals. */
export function formatCost(cost: number): string {
  return `$${cost.toFixed(4)}`;
}
