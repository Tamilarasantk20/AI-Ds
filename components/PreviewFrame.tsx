"use client";

import { useMemo } from "react";
import { buildPreviewHtml } from "@/lib/preview";

export function PreviewFrame({
  code,
  refreshKey,
}: {
  code: string;
  refreshKey: number;
}) {
  const srcDoc = useMemo(() => buildPreviewHtml(code), [code]);

  return (
    <iframe
      // Remount on explicit refresh so the component's internal state resets.
      key={refreshKey}
      title="Preview"
      srcDoc={srcDoc}
      // allow-scripts only: the frame runs JS but has an opaque origin and
      // cannot reach this page, its storage, or cookies.
      sandbox="allow-scripts allow-modals allow-forms allow-popups"
      className="h-full w-full border-0 bg-white"
    />
  );
}
