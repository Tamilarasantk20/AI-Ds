// Shared types for the studio.

export type Role = "user" | "assistant";

/** One prompt/response step in a project's conversation. */
export interface Turn {
  role: Role;
  content: string;
}

/** A generated version of the UI — every generation produces one. */
export interface Version {
  id: string;
  /** The prompt that produced this version. */
  prompt: string;
  /** The self-contained React component source (function App() {...}). */
  code: string;
  /** Model id used for this generation. */
  model: string;
  /** Epoch ms, stamped on the client. */
  createdAt: number;
  /** 1-based label shown in the UI (v1, v2, ...). */
  label: string;
}

/** Request body accepted by POST /api/generate. */
export interface GenerateRequest {
  prompt: string;
  /** When editing, the current component code the model should modify. */
  currentCode?: string;
  model: string;
  mode: "create" | "edit";
}

/** One frame of the NDJSON stream returned by /api/generate. */
export type StreamFrame =
  | { t: "status"; v: "thinking" | "writing" }
  | { t: "thinking"; v: string }
  | { t: "delta"; v: string }
  | { t: "done" }
  | { t: "error"; v: string };
