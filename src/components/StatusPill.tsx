import type { ReactNode } from "react";

interface StatusPillProps {
  tone: "online" | "offline" | "neutral";
  children: ReactNode;
}

export function StatusPill({ tone, children }: StatusPillProps) {
  const dot =
    tone === "online" ? "bg-emerald-300 shadow-[0_0_18px_rgba(110,231,183,0.8)]" : tone === "offline" ? "bg-rose-300" : "bg-white/55";

  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] px-3 py-2 text-xs font-medium text-white/78 ring-1 ring-white/10">
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      {children}
    </span>
  );
}
