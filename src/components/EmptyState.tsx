import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="border border-[var(--h-rule)] bg-[var(--h-surface)] stone-slab overflow-hidden">
      <div className="h-2 hatch-rest border-b border-[var(--h-rule)]" />
      <div className="flex flex-col items-center justify-center text-center px-6 py-10">
        <div className="w-12 h-12 border border-[var(--h-accent)] bg-[var(--h-canvas)] flex items-center justify-center text-[var(--h-accent)] mb-4 chamfer-sm">
          {icon}
        </div>
        <h3 className="font-display text-base font-extrabold uppercase tracking-[0.06em] text-[var(--h-ink)]">
          {title}
        </h3>
        <p className="text-sm text-[var(--h-muted)] mt-1.5 max-w-xs leading-snug">
          {description}
        </p>
        {action && <div className="mt-5 w-full max-w-xs">{action}</div>}
      </div>
    </div>
  );
}
