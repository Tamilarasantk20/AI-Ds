"use client";

import { MODELS } from "@/lib/models";

export function ModelPicker({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Model</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 pr-8 text-sm text-zinc-200 outline-none transition hover:bg-white/10 focus:border-violet-400/60 disabled:opacity-50"
        title="Generation model"
      >
        {MODELS.map((m) => (
          <option key={m.id} value={m.id} className="bg-zinc-900 text-zinc-100">
            {m.label}
          </option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute right-2 h-4 w-4 text-zinc-400"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </label>
  );
}
