import Anthropic from "@anthropic-ai/sdk";
import {
  SYSTEM_PROMPT,
  buildCreatePrompt,
  buildEditPrompt,
} from "@/lib/prompts";
import { isValidModel } from "@/lib/models";
import type { GenerateRequest, StreamFrame } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Models that support adaptive thinking + the effort parameter. Haiku streams
// directly without either (sending them would 400).
const SUPPORTS_THINKING = new Set(["claude-opus-4-8", "claude-sonnet-5"]);

function frame(f: StreamFrame): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(f) + "\n");
}

export async function POST(req: Request) {
  let body: GenerateRequest;
  try {
    body = (await req.json()) as GenerateRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const prompt = (body.prompt ?? "").trim();
  if (!prompt) {
    return Response.json({ error: "A prompt is required" }, { status: 400 });
  }
  const model = isValidModel(body.model) ? body.model : "claude-opus-4-8";
  const mode = body.mode === "edit" ? "edit" : "create";
  const userPrompt =
    mode === "edit" && body.currentCode
      ? buildEditPrompt(prompt, body.currentCode)
      : buildCreatePrompt(prompt);

  const apiKey = process.env.ANTHROPIC_API_KEY;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (f: StreamFrame) => controller.enqueue(frame(f));
      try {
        if (!apiKey) {
          await runMock(prompt, send);
        } else {
          await runClaude({ apiKey, model, userPrompt, send });
        }
        send({ t: "done" });
      } catch (err) {
        const message =
          err instanceof Anthropic.APIError
            ? `${err.status ?? ""} ${err.message}`.trim()
            : err instanceof Error
              ? err.message
              : "Generation failed";
        send({ t: "error", v: message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}

async function runClaude(opts: {
  apiKey: string;
  model: string;
  userPrompt: string;
  send: (f: StreamFrame) => void;
}) {
  const { apiKey, model, userPrompt, send } = opts;
  const client = new Anthropic({ apiKey });

  const params: Anthropic.MessageStreamParams = {
    model,
    max_tokens: 32000,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userPrompt }],
  };
  if (SUPPORTS_THINKING.has(model)) {
    params.thinking = { type: "adaptive", display: "summarized" };
    params.output_config = { effort: "medium" };
  }

  send({ t: "status", v: "thinking" });
  let wroteText = false;

  const anthropicStream = client.messages.stream(params);
  for await (const event of anthropicStream) {
    if (event.type === "content_block_start") {
      if (event.content_block.type === "text" && !wroteText) {
        wroteText = true;
        send({ t: "status", v: "writing" });
      }
    } else if (event.type === "content_block_delta") {
      if (event.delta.type === "text_delta") {
        if (!wroteText) {
          wroteText = true;
          send({ t: "status", v: "writing" });
        }
        send({ t: "delta", v: event.delta.text });
      } else if (event.delta.type === "thinking_delta") {
        send({ t: "thinking", v: event.delta.thinking });
      }
    }
  }
}

// Demo mode: no API key configured. Stream a canned component so the full
// flow (stream -> code -> live preview -> export) works out of the box.
async function runMock(prompt: string, send: (f: StreamFrame) => void) {
  send({ t: "status", v: "thinking" });
  await sleep(350);
  send({ t: "status", v: "writing" });

  const safe = prompt.replace(/`/g, "'").replace(/\$\{/g, "(");
  const code = mockComponent(safe);
  const full = "```jsx\n" + code + "\n```";

  // Stream in small chunks to exercise the streaming UI.
  const size = 48;
  for (let i = 0; i < full.length; i += size) {
    send({ t: "delta", v: full.slice(i, i + size) });
    await sleep(12);
  }
}

function mockComponent(prompt: string): string {
  return `function App() {
  const [count, setCount] = useState(0);
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-200 text-slate-900 flex items-center justify-center p-6">
      <div className="max-w-xl w-full bg-white rounded-2xl shadow-xl ring-1 ring-slate-900/5 p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 text-amber-800 text-xs font-medium px-3 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Demo mode
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">Magic Patterns Studio</h1>
        <p className="mt-2 text-slate-600 leading-relaxed">
          This is a placeholder preview. Set an <code className="rounded bg-slate-100 px-1.5 py-0.5 text-sm">ANTHROPIC_API_KEY</code> and
          regenerate to turn your prompt into a real, editable UI.
        </p>
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs uppercase tracking-wide text-slate-400">Your prompt</div>
          <div className="mt-1 text-slate-800">${prompt}</div>
        </div>
        <button
          onClick={() => setCount((c) => c + 1)}
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-white font-medium hover:bg-slate-700 active:scale-[0.98] transition"
        >
          It is interactive — clicked {count} times
        </button>
      </div>
    </div>
  );
}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
