import type { HTMLAttributes, ReactNode } from "react";

/** The one surface style: dark-brown card with a fine brown border. */
export function Panel({ className = "", children, ...rest }: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={`rounded-2xl border border-line bg-surface ${className}`} {...rest}>
      {children}
    </div>
  );
}

/** Small monospaced uppercase label used above sections. */
export function Eyebrow({ children, className = "", as: Tag = "p", id }: { children: ReactNode; className?: string; as?: "p" | "span" | "h2" | "h3"; id?: string }) {
  return <Tag id={id} className={`font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted ${className}`}>{children}</Tag>;
}
