// Extract the component source from a model response and sanitize it so it runs
// inside the preview sandbox (no imports/exports, a top-level `function App`).

const FENCE_RE = /```(?:jsx|tsx|js|javascript|react)?\s*\n([\s\S]*?)```/i;

/**
 * Pull the code out of a (possibly partial, still-streaming) model response.
 * Returns the best-effort component source. During streaming the closing fence
 * may be absent, so we also handle the "open fence, no close yet" case.
 */
export function extractCode(raw: string): string {
  if (!raw) return "";

  const closed = raw.match(FENCE_RE);
  let code: string;
  if (closed) {
    code = closed[1];
  } else {
    // Streaming: opening fence seen but not yet closed — take everything after it.
    const open = raw.match(/```(?:jsx|tsx|js|javascript|react)?\s*\n/i);
    code = open ? raw.slice(open.index! + open[0].length) : raw;
  }

  return sanitize(code);
}

/** Remove import/export statements the sandbox can't handle. */
export function sanitize(code: string): string {
  return code
    // Drop any import lines (single or multi-line not expected from the model).
    .replace(/^\s*import\s.*$/gm, "")
    // `export default function App` -> `function App`
    .replace(/export\s+default\s+function/g, "function")
    // `export function` -> `function`
    .replace(/export\s+function/g, "function")
    // trailing `export default App;` / `export { App };`
    .replace(/^\s*export\s+default\s+\w+\s*;?\s*$/gm, "")
    .replace(/^\s*export\s*\{[^}]*\}\s*;?\s*$/gm, "")
    .trim();
}

/** True once we have a plausibly-complete component to render. */
export function looksRenderable(code: string): boolean {
  return /function\s+App\s*\(/.test(code);
}
