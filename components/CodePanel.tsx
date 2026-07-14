"use client";

import { useState } from "react";
import { buildProjectZip, asPromptBlock } from "@/lib/projectExport";
import { Copy, Download, Check } from "@/components/Icons";

function useCopied() {
  const [copied, setCopied] = useState<string | null>(null);
  const flash = (key: string) => {
    setCopied(key);
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 1400);
  };
  return { copied, flash };
}

export function CodePanel({
  code,
  prompt,
  streaming,
}: {
  code: string;
  prompt: string;
  streaming: boolean;
}) {
  const { copied, flash } = useCopied();

  const copyCode = async () => {
    await navigator.clipboard.writeText(code);
    flash("code");
  };
  const copyPrompt = async () => {
    await navigator.clipboard.writeText(asPromptBlock(code));
    flash("prompt");
  };
  const download = () => {
    triggerDownload(new Blob([code], { type: "text/plain" }), "App.jsx");
  };
  const downloadZip = async () => {
    const blob = await buildProjectZip(code, prompt || "Generated UI");
    triggerDownload(blob, "magic-patterns-export.zip");
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
        <span className="font-mono text-xs text-zinc-500">App.jsx</span>
        <div className="flex items-center gap-1.5">
          <ActionBtn onClick={copyCode} disabled={!code}>
            {copied === "code" ? <Check className="text-emerald-400" /> : <Copy />}
            {copied === "code" ? "Copied" : "Copy"}
          </ActionBtn>
          <ActionBtn onClick={copyPrompt} disabled={!code || streaming}>
            {copied === "prompt" ? <Check className="text-emerald-400" /> : <Copy />}
            Copy as prompt
          </ActionBtn>
          <ActionBtn onClick={download} disabled={!code || streaming}>
            <Download /> App.jsx
          </ActionBtn>
          <ActionBtn onClick={downloadZip} disabled={!code || streaming}>
            <Download /> Project .zip
          </ActionBtn>
        </div>
      </div>
      <pre className="flex-1 overflow-auto bg-[#0d0d12] p-4 text-[13px] leading-relaxed text-zinc-200">
        <code className="font-mono">{code || "// Your component will appear here."}</code>
        {streaming && <span className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-violet-400 align-middle" />}
      </pre>
    </div>
  );
}

function ActionBtn({
  onClick,
  children,
  disabled,
}: {
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
