import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  tag?: string;
}

export function PageHeader({ title, subtitle, action, tag }: PageHeaderProps) {
  return (
    <div className="border-b border-border bg-grid relative overflow-hidden">
      <div className="absolute inset-0" style={{ background: "var(--gradient-glow)" }} />
      <div className="relative px-6 py-6 flex items-start justify-between gap-4 flex-wrap">
        <div>
          {tag && (
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary mb-1">
              {tag}
            </div>
          )}
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}
