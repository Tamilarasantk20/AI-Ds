// Build the sandboxed HTML document that renders a generated component.
//
// The document loads React + ReactDOM (UMD), Babel Standalone (to transpile the
// JSX at runtime), and the Tailwind Play CDN. Hooks are destructured into scope
// so generated code can call them bare. The component source is injected inside
// a try/catch so runtime errors render as a readable message instead of a blank
// frame. The iframe is sandboxed with allow-scripts only (opaque origin), so the
// generated code cannot touch the parent page or its storage/cookies.

export function buildPreviewHtml(code: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<script src="https://cdn.tailwindcss.com"></script>
<script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
<script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
<style>
  html, body { margin: 0; padding: 0; }
  #__err {
    display: none; margin: 0; padding: 16px 20px; white-space: pre-wrap;
    font: 13px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace;
    color: #b91c1c; background: #fef2f2; border-bottom: 1px solid #fecaca;
  }
</style>
</head>
<body>
<pre id="__err"></pre>
<div id="root"></div>
<script type="text/babel" data-presets="react">
const { useState, useEffect, useRef, useMemo, useCallback, useReducer, useLayoutEffect, Fragment, createContext, useContext } = React;
function __showError(e) {
  const el = document.getElementById('__err');
  el.style.display = 'block';
  el.textContent = 'Preview error:\\n' + (e && e.stack ? e.stack : (e && e.message ? e.message : String(e)));
}
window.addEventListener('error', (ev) => __showError(ev.error || ev.message));
window.addEventListener('unhandledrejection', (ev) => __showError(ev.reason));
try {
${code}
  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(<App />);
} catch (e) {
  __showError(e);
}
</script>
</body>
</html>`;
}
