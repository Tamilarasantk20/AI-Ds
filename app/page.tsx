"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PreviewFrame } from "@/components/PreviewFrame";
import { CodePanel } from "@/components/CodePanel";
import { ModelPicker } from "@/components/ModelPicker";
import { Sparkles, Eye, Code, Plus, Send, History } from "@/components/Icons";
import { extractCode } from "@/lib/extractCode";
import { DEFAULT_MODEL, modelLabel } from "@/lib/models";
import type { StreamFrame, Version } from "@/lib/types";

const STORAGE_KEY = "mp-studio-v1";

const EXAMPLES = [
  "A pricing page for a project-management SaaS with monthly/annual toggle and three tiers",
  "An analytics dashboard with KPI cards, a bar chart, and a sortable recent-activity table",
  "A cozy coffee-shop landing page with a hero, menu grid, and a newsletter signup",
  "A Kanban board with three columns, draggable-looking cards, and an add-task modal",
];

type Tab = "preview" | "code";

export default function Studio() {
  const [versions, setVersions] = useState<Version[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const [tab, setTab] = useState<Tab>("preview");
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [status, setStatus] = useState("");
  const [thought, setThought] = useState("");
  const [liveCode, setLiveCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const loaded = useRef(false);

  // Load persisted state once, after mount. localStorage isn't available during
  // SSR, so this must run in an effect rather than a lazy state initializer
  // (a lazy initializer reading storage would cause a hydration mismatch).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as {
          versions?: Version[];
          activeId?: string | null;
          model?: string;
        };
        /* eslint-disable react-hooks/set-state-in-effect -- hydrating persisted state on mount */
        if (Array.isArray(s.versions)) setVersions(s.versions);
        if (s.activeId) setActiveId(s.activeId);
        if (s.model) setModel(s.model);
        /* eslint-enable react-hooks/set-state-in-effect */
      }
    } catch {
      /* ignore corrupt storage */
    }
    loaded.current = true;
  }, []);

  // Persist state after the initial load.
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ versions, activeId, model }),
      );
    } catch {
      /* storage full / unavailable */
    }
  }, [versions, activeId, model]);

  const activeVersion = versions.find((v) => v.id === activeId) ?? null;
  const previewCode = activeVersion?.code ?? "";
  const displayCode = streaming ? liveCode : previewCode;

  const generate = useCallback(
    async (promptText: string) => {
      const prompt = promptText.trim();
      if (!prompt || streaming) return;

      const editing = Boolean(activeVersion?.code);
      const baseCode = activeVersion?.code;
      setStreaming(true);
      setError(null);
      setThought("");
      setLiveCode(editing ? (baseCode ?? "") : "");
      setStatus("Designing…");
      setTab("code");

      let raw = "";
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt,
            model,
            mode: editing ? "edit" : "create",
            currentCode: editing ? baseCode : undefined,
          }),
        });
        if (!res.ok || !res.body) {
          const msg = await res.text().catch(() => "");
          throw new Error(msg || `Request failed (${res.status})`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let done = false;
        while (!done) {
          const chunk = await reader.read();
          done = chunk.done;
          if (chunk.value) buffer += decoder.decode(chunk.value, { stream: true });
          let nl: number;
          while ((nl = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, nl).trim();
            buffer = buffer.slice(nl + 1);
            if (!line) continue;
            const frame = JSON.parse(line) as StreamFrame;
            if (frame.t === "delta") {
              raw += frame.v;
              setLiveCode(extractCode(raw));
              setStatus("Writing code…");
            } else if (frame.t === "status") {
              setStatus(frame.v === "thinking" ? "Designing…" : "Writing code…");
            } else if (frame.t === "thinking") {
              setThought((t) => (t + frame.v).slice(-240));
            } else if (frame.t === "error") {
              throw new Error(frame.v);
            }
          }
        }

        const finalCode = extractCode(raw);
        if (!finalCode) throw new Error("No component was generated. Try rephrasing.");

        const version: Version = {
          id:
            typeof crypto !== "undefined" && crypto.randomUUID
              ? crypto.randomUUID()
              : String(Date.now()),
          prompt,
          code: finalCode,
          model,
          createdAt: Date.now(),
          label: `v${versions.length + 1}`,
        };
        setVersions((prev) => [...prev, version]);
        setActiveId(version.id);
        setInput("");
        setTab("preview");
        setRefreshKey((k) => k + 1);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Generation failed");
        setTab("code");
      } finally {
        setStreaming(false);
        setStatus("");
      }
    },
    [streaming, activeVersion, model, versions.length],
  );

  const newDesign = () => {
    if (streaming) return;
    setActiveId(null);
    setLiveCode("");
    setInput("");
    setError(null);
    setTab("preview");
  };

  const selectVersion = (id: string) => {
    if (streaming) return;
    setActiveId(id);
    setTab("preview");
    setRefreshKey((k) => k + 1);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    generate(input);
  };

  return (
    <div className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-500/20">
            <Sparkles />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-semibold">Magic Patterns Studio</div>
            <div className="text-[11px] text-zinc-500">Prompt → live UI → code</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ModelPicker value={model} onChange={setModel} disabled={streaming} />
          <button
            onClick={newDesign}
            disabled={streaming}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm font-medium text-zinc-200 transition hover:bg-white/10 disabled:opacity-40"
          >
            <Plus /> New
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Version rail */}
        <aside className="hidden w-60 shrink-0 flex-col border-r border-white/10 md:flex">
          <div className="flex items-center gap-2 px-4 py-3 text-xs font-medium uppercase tracking-wide text-zinc-500">
            <History /> Versions
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
            {versions.length === 0 && (
              <p className="px-2 py-4 text-xs text-zinc-600">
                Your generations stack up here. Each prompt creates a new version you can jump back to.
              </p>
            )}
            {[...versions].reverse().map((v) => (
              <button
                key={v.id}
                onClick={() => selectVersion(v.id)}
                className={`mb-1 w-full rounded-lg px-3 py-2 text-left transition ${
                  v.id === activeId
                    ? "bg-violet-500/15 ring-1 ring-violet-400/40"
                    : "hover:bg-white/5"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-200">{v.label}</span>
                  <span className="text-[10px] text-zinc-500">{modelLabel(v.model)}</span>
                </div>
                <div className="mt-0.5 line-clamp-2 text-xs text-zinc-400">{v.prompt}</div>
              </button>
            ))}
          </div>
        </aside>

        {/* Workspace */}
        <main className="flex min-h-0 flex-1 flex-col">
          {/* Tabs */}
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-3 py-2">
            <div className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5">
              <TabButton active={tab === "preview"} onClick={() => setTab("preview")}>
                <Eye /> Preview
              </TabButton>
              <TabButton active={tab === "code"} onClick={() => setTab("code")}>
                <Code /> Code
              </TabButton>
            </div>
            <div className="flex items-center gap-3">
              {streaming && (
                <span className="flex items-center gap-2 text-xs text-violet-300">
                  <span className="h-1.5 w-1.5 animate-ping rounded-full bg-violet-400" />
                  {status}
                </span>
              )}
              {!streaming && previewCode && tab === "preview" && (
                <button
                  onClick={() => setRefreshKey((k) => k + 1)}
                  className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-zinc-300 hover:bg-white/10"
                >
                  Refresh
                </button>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="relative min-h-0 flex-1">
            {tab === "preview" ? (
              previewCode ? (
                <PreviewFrame code={previewCode} refreshKey={refreshKey} />
              ) : (
                <EmptyState onPick={setInput} streaming={streaming} thought={thought} />
              )
            ) : (
              <CodePanel
                code={displayCode}
                prompt={input || activeVersion?.prompt || ""}
                streaming={streaming}
              />
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="border-t border-red-500/20 bg-red-500/10 px-4 py-2 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* Composer */}
          <form onSubmit={onSubmit} className="border-t border-white/10 p-3">
            <div className="flex items-end gap-2 rounded-xl border border-white/10 bg-white/5 p-2 focus-within:border-violet-400/50">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    generate(input);
                  }
                }}
                rows={1}
                placeholder={
                  activeVersion
                    ? "Describe a change… (e.g. make the header sticky and add a dark theme)"
                    : "Describe the UI you want to build…"
                }
                className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
              />
              <button
                type="submit"
                disabled={streaming || !input.trim()}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 px-4 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send />
                {activeVersion ? "Edit" : "Generate"}
              </button>
            </div>
            <p className="mt-1.5 px-1 text-[11px] text-zinc-600">
              {activeVersion
                ? `Editing ${activeVersion.label} — your change creates a new version.`
                : "Enter to send · Shift+Enter for a new line"}
            </p>
          </form>
        </main>
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
        active ? "bg-zinc-800 text-white shadow" : "text-zinc-400 hover:text-zinc-200"
      }`}
    >
      {children}
    </button>
  );
}

function EmptyState({
  onPick,
  streaming,
  thought,
}: {
  onPick: (p: string) => void;
  streaming: boolean;
  thought: string;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-xl shadow-violet-500/25">
        <Sparkles width={26} height={26} />
      </span>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">Build a UI from a prompt</h1>
      <p className="mt-2 max-w-md text-sm text-zinc-400">
        Describe what you want and get a live, editable, code-backed interface in seconds. Iterate by chatting, then export the React project.
      </p>
      {streaming && thought && (
        <p className="mt-4 max-w-lg truncate text-xs italic text-zinc-500">{thought}</p>
      )}
      <div className="mt-7 grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            onClick={() => onPick(ex)}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-zinc-300 transition hover:border-violet-400/40 hover:bg-white/10"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}
