import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-[var(--h-rule)] bg-[var(--h-surface)] overflow-hidden">
      <div className="flex flex-col items-center justify-center text-center px-6 py-10">
        <div className="w-12 h-12 rounded-2xl border border-[var(--h-rule-strong)] bg-[var(--h-band)] flex items-center justify-center text-[var(--h-accent)] mb-4">
          {icon}
        </div>
        <h3 className="font-sans text-base font-bold text-[var(--h-ink)]">
          {title}
        </h3>
        <p className="font-sans text-sm text-[var(--h-muted)] mt-1.5 max-w-xs leading-relaxed">
          {description}
        </p>
        {action && <div className="mt-5 w-full max-w-xs">{action}</div>}
      </div>
    </div>
  );
}
