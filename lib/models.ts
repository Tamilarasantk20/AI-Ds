// Selectable models. The studio is model-agnostic in shape, but backed by
// Claude. Ids are the exact strings the Anthropic API expects.

export interface ModelOption {
  id: string;
  label: string;
  blurb: string;
}

export const MODELS: ModelOption[] = [
  {
    id: "claude-opus-4-8",
    label: "Claude Opus 4.8",
    blurb: "Highest quality — best design instincts",
  },
  {
    id: "claude-sonnet-5",
    label: "Claude Sonnet 5",
    blurb: "Balanced speed and quality",
  },
  {
    id: "claude-haiku-4-5",
    label: "Claude Haiku 4.5",
    blurb: "Fastest, lightest",
  },
];

export const DEFAULT_MODEL = MODELS[0].id;

export function isValidModel(id: unknown): id is string {
  return typeof id === "string" && MODELS.some((m) => m.id === id);
}

export function modelLabel(id: string): string {
  return MODELS.find((m) => m.id === id)?.label ?? id;
}
