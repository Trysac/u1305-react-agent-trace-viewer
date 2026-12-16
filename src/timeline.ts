import { MAX_DEPTH, TraceViewerError } from "./errors";
import type { Trace, TraceSpan } from "./otlp";

/** A span placed in the run timeline. */
export interface TraceNode {
  span: TraceSpan;
  children: TraceNode[];
  depth: number;
}

/** Span duration in milliseconds, rounded to three decimals. */
export function durationMs(span: TraceSpan): number {
  const milliseconds = Math.max(0, span.endTimeUnixNano - span.startTimeUnixNano) / 1e6;
  return Math.round(milliseconds * 1000) / 1000;
}

/**
 * Builds the span tree of a trace. Spans whose parent is missing become roots,
 * parent cycles are surfaced as extra roots instead of looping, and nesting
 * deeper than MAX_DEPTH is rejected with a typed error.
 */
export function buildTimeline(trace: Trace): TraceNode[] {
  const nodes = new Map<string, TraceNode>();
  for (const span of trace.spans) {
    nodes.set(span.spanId, { span, children: [], depth: 0 });
  }
  const roots: TraceNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.span.parentSpanId === null ? undefined : nodes.get(node.span.parentSpanId);
    if (parent !== undefined && parent !== node) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }
  const visited = new Set<TraceNode>();
  const queue: TraceNode[] = [];
  const visit = (start: TraceNode) => {
    queue.push(start);
    while (queue.length > 0) {
      const node = queue.shift();
      if (node === undefined || visited.has(node)) {
        continue;
      }
      visited.add(node);
      if (node.depth >= MAX_DEPTH) {
        throw new TraceViewerError(
          "TIMELINE_TOO_DEEP",
          `Span nesting exceeds ${MAX_DEPTH} levels.`,
        );
      }
      for (const child of node.children) {
        child.depth = node.depth + 1;
        queue.push(child);
      }
    }
  };
  for (const root of roots) {
    visit(root);
  }
  for (const node of nodes.values()) {
    if (!visited.has(node)) {
      roots.push(node);
      visit(node);
    }
  }
  const byStart = (a: TraceNode, b: TraceNode) =>
    a.span.startTimeUnixNano - b.span.startTimeUnixNano;
  roots.sort(byStart);
  for (const node of nodes.values()) {
    node.children.sort(byStart);
  }
  return roots;
}
