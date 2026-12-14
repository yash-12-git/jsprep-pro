"use client";

import { useRef, type ReactNode } from "react";
import { track } from "@/lib/analytics";

/**
 * A <details> that reports the first time it's opened, e.g. when someone
 * reveals a polyfill's reference solution. The content is still in the
 * server-rendered HTML.
 */
export default function TrackedDetails({
  summary,
  children,
  className,
  params,
}: {
  summary: ReactNode;
  children: ReactNode;
  className?: string;
  params: Record<string, string>;
}) {
  const reported = useRef(false);
  return (
    <details
      className={className}
      onToggle={(e) => {
        if (!e.currentTarget.open || reported.current) return;
        reported.current = true;
        track("answer_revealed", params);
      }}
    >
      <summary>{summary}</summary>
      {children}
    </details>
  );
}
