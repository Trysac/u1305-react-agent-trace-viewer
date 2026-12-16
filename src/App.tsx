import { type ChangeEvent, type DragEvent, type FormEvent, useState } from "react";
import { DEFAULT_PRICES, formatCost, type PriceTable, stepCost, traceTotals } from "./cost";
import { TraceViewerError } from "./errors";
import { parseOtlp, type Trace } from "./otlp";
import { SAMPLE_TRACES } from "./samples";
import { buildTimeline, durationMs, type TraceNode } from "./timeline";

/** The app shell: loaders, trace selection, totals, price table and timeline. */
export function App() {
  const [traces, setTraces] = useState<Trace[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [prices, setPrices] = useState<PriceTable>({ ...DEFAULT_PRICES });
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState("");

  function loadText(text: string) {
    try {
      const parsed = parseOtlp(text);
      if (parsed.length === 0) {
        throw new TraceViewerError("NO_TRACES", "No spans found in the export.");
      }
      setTraces(parsed);
      setSelectedIndex(0);
      setError(null);
    } catch (cause) {
      setError(
        cause instanceof TraceViewerError ? cause.message : "Failed to load the trace export.",
      );
    }
  }

  function loadFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => loadText(String(reader.result ?? ""));
    reader.onerror = () => setError("Could not read the selected file.");
    reader.readAsText(file);
  }

  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) {
      loadFile(file);
    }
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      loadFile(file);
    }
  }

  async function onUrlSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!url) {
      return;
    }
    try {
      const response = await fetch(url);
      if (!response.ok) {
        setError(`Request failed with status ${response.status}.`);
        return;
      }
      loadText(await response.text());
    } catch {
      setError("Could not fetch the trace URL.");
    }
  }

  function loadSample(sampleId: string) {
    const sample = SAMPLE_TRACES.find((item) => item.id === sampleId);
    if (sample) {
      loadText(JSON.stringify(sample.document));
    }
  }

  function onPriceChange(
    model: string,
    field: "inputPerMillionTokens" | "outputPerMillionTokens",
    raw: string,
  ) {
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0) {
      return;
    }
    setPrices((previous) => ({
      ...previous,
      [model]: {
        ...(previous[model] ?? {
          inputPerMillionTokens: 0,
          outputPerMillionTokens: 0,
        }),
        [field]: value,
      },
    }));
  }

  const selected = traces[selectedIndex] ?? null;
  let timeline: TraceNode[] = [];
  let timelineError: string | null = null;
  if (selected) {
    try {
      timeline = buildTimeline(selected);
    } catch (cause) {
      timelineError =
        cause instanceof TraceViewerError ? cause.message : "Failed to build the timeline.";
    }
  }
  const totals = selected === null ? null : traceTotals(selected.spans, prices);
  const models = Array.from(
    new Set([
      ...Object.keys(DEFAULT_PRICES),
      ...traces.flatMap((trace) =>
        trace.spans.map((span) => span.model).filter((model): model is string => model !== null),
      ),
    ]),
  ).sort();

  return (
    <main className="app">
      <h1>React Agent Trace Viewer</h1>
      <p>
        Loads an OpenTelemetry GenAI agent trace export (OTLP JSON) and shows the run as a timeline
        with tool calls, tokens and cost per step.
      </p>
      <section aria-label="Load traces">
        {SAMPLE_TRACES.map((sample) => (
          <button key={sample.id} type="button" onClick={() => loadSample(sample.id)}>
            Load {sample.label} sample
          </button>
        ))}
      </section>
      <button
        type="button"
        data-testid="drop-zone"
        className="drop-zone"
        onDrop={onDrop}
        onDragOver={(event) => event.preventDefault()}
      >
        Drop an OTLP JSON export here
      </button>
      <label>
        or choose a file
        <input type="file" accept=".json,application/json" onChange={onFileChange} />
      </label>
      <form aria-label="Load from URL" onSubmit={onUrlSubmit}>
        <label>
          Trace URL
          <input
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.org/trace.json"
          />
        </label>
        <button type="submit">Load URL</button>
      </form>
      {error !== null && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {traces.length > 1 && (
        <nav aria-label="Traces">
          {traces.map((trace, index) => (
            <button
              key={trace.traceId}
              type="button"
              aria-pressed={index === selectedIndex}
              onClick={() => setSelectedIndex(index)}
            >
              {trace.name}
            </button>
          ))}
        </nav>
      )}
      {totals !== null && (
        <p role="status" aria-live="polite">
          Totals: {totals.inputTokens} input tokens, {totals.outputTokens} output tokens,{" "}
          {formatCost(totals.cost)} across {totals.steps} costed steps.
        </p>
      )}
      {timelineError !== null && (
        <p role="alert" className="error">
          {timelineError}
        </p>
      )}
      {timeline.length > 0 && (
        <ul className="timeline">
          {timeline.map((node) => (
            <TimelineNode key={node.span.spanId} node={node} prices={prices} />
          ))}
        </ul>
      )}
      <section aria-label="Price table">
        <h2>Price table (USD per million tokens)</h2>
        <table>
          <thead>
            <tr>
              <th>Model</th>
              <th>Input</th>
              <th>Output</th>
            </tr>
          </thead>
          <tbody>
            {models.map((model) => (
              <tr key={model}>
                <td>{model}</td>
                <td>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    aria-label={`${model} input price per million tokens`}
                    value={prices[model]?.inputPerMillionTokens ?? 0}
                    onChange={(event) =>
                      onPriceChange(model, "inputPerMillionTokens", event.target.value)
                    }
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    aria-label={`${model} output price per million tokens`}
                    value={prices[model]?.outputPerMillionTokens ?? 0}
                    onChange={(event) =>
                      onPriceChange(model, "outputPerMillionTokens", event.target.value)
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}

function TimelineNode({ node, prices }: { node: TraceNode; prices: PriceTable }) {
  const span = node.span;
  const cost = stepCost(span, prices);
  return (
    <li>
      <div className="node-head">
        <span className="node-name">{span.name}</span>
        <span>{durationMs(span)} ms</span>
        {span.model !== null && <span>{span.model}</span>}
        {span.toolName !== null && <span>tool: {span.toolName}</span>}
        {(span.inputTokens !== null || span.outputTokens !== null) && (
          <span>
            tokens: {span.inputTokens ?? 0} in / {span.outputTokens ?? 0} out
          </span>
        )}
        <span>{cost === null ? "cost: —" : `cost: ${formatCost(cost)}`}</span>
      </div>
      {(span.prompt !== null || span.completion !== null) && (
        <details>
          <summary>Prompt and completion</summary>
          {span.prompt !== null && <pre>{span.prompt}</pre>}
          {span.completion !== null && <pre>{span.completion}</pre>}
        </details>
      )}
      {node.children.length > 0 && (
        <ul className="timeline">
          {node.children.map((child) => (
            <TimelineNode key={child.span.spanId} node={child} prices={prices} />
          ))}
        </ul>
      )}
    </li>
  );
}
