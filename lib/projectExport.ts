// Build a downloadable, runnable Vite + React + Tailwind project from a
// generated component. Runs in the browser (uses JSZip). The generated code
// relies on bare hooks and Tailwind utilities, so the exported App.jsx wraps it
// with a hooks import + default export, and the project wires up Tailwind v4.

import JSZip from "jszip";

const HOOKS_IMPORT =
  "import React, { useState, useEffect, useRef, useMemo, useCallback, useReducer, useLayoutEffect, Fragment, createContext, useContext } from 'react'";

function appFile(code: string): string {
  return `${HOOKS_IMPORT}\n\n${code}\n\nexport default App\n`;
}

const PACKAGE_JSON = `{
  "name": "magic-patterns-export",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.0.0",
    "@vitejs/plugin-react": "^4.3.4",
    "tailwindcss": "^4.0.0",
    "vite": "^6.0.0"
  }
}
`;

const VITE_CONFIG = `import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
`;

const INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Magic Patterns Export</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`;

const MAIN_JSX = `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
`;

const INDEX_CSS = `@import "tailwindcss";\n`;

const GITIGNORE = `node_modules\ndist\n.DS_Store\n`;

function readme(prompt: string): string {
  return `# Magic Patterns Export

Generated from the prompt:

> ${prompt.trim().replace(/\n/g, "\n> ")}

## Run

\`\`\`bash
npm install
npm run dev
\`\`\`

The component lives in \`src/App.jsx\`. Styling is Tailwind CSS v4 (configured via \`@tailwindcss/vite\`).
`;
}

/** Assemble the zip and return it as a Blob. */
export async function buildProjectZip(
  code: string,
  prompt: string,
): Promise<Blob> {
  const zip = new JSZip();
  zip.file("package.json", PACKAGE_JSON);
  zip.file("vite.config.js", VITE_CONFIG);
  zip.file("index.html", INDEX_HTML);
  zip.file(".gitignore", GITIGNORE);
  zip.file("README.md", readme(prompt));
  zip.file("src/main.jsx", MAIN_JSX);
  zip.file("src/App.jsx", appFile(code));
  zip.file("src/index.css", INDEX_CSS);
  return zip.generateAsync({ type: "blob" });
}

/** "Copy as prompt" — wrap the component for pasting into an AI coding tool. */
export function asPromptBlock(code: string): string {
  return `Here is a React + Tailwind component. Integrate it into my app (it uses bare React hooks and Tailwind utility classes):\n\n\`\`\`jsx\n${code}\n\`\`\``;
}
