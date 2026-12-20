import type { ReactNode } from "react";

type Tone = "danger" | "warning" | "info";

const TONES: Record<Tone, { box: string; icon: string }> = {
  danger: { box: "border-danger/40 bg-danger/5", icon: "text-danger" },
  warning: { box: "border-impression/40 bg-impression/5", icon: "text-impression" },
  info: { box: "border-line bg-surface", icon: "text-muted" },
};

/** Recoverable problem or status message: title, help text, optional actions. Errors use role="alert". */
export function Notice({ tone, title, children, actions }: { tone: Tone; title: string; children?: ReactNode; actions?: ReactNode }) {
  const t = TONES[tone];
  return (
    <div role={tone === "info" ? "status" : "alert"} className={`animate-rise rounded-2xl border p-4 ${t.box}`}>
      <div className="flex gap-3">
        <svg className={`mt-0.5 h-5 w-5 flex-none ${t.icon}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          {tone === "info" ? <path d="M12 8v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" /> : <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />}
        </svg>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-cream">{title}</p>
          {children && <div className="mt-1 text-sm leading-relaxed text-soft">{children}</div>}
          {actions && <div className="mt-3 flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
    </div>
  );
}
