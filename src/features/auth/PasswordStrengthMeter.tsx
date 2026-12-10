import { Check, Circle } from 'lucide-react';

function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  hasMinLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  hasExtra: boolean;
} {
  const hasMinLength = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasExtra =
    password.length >= 12 ||
    (/[^A-Za-z0-9]/.test(password) && /[A-Z]/.test(password) && /[a-z]/.test(password));

  if (!password) {
    return {
      score: 0,
      label: 'ENTER PASSWORD',
      hasMinLength,
      hasLetter,
      hasNumber,
      hasExtra,
    };
  }

  let score = 0;
  if (hasMinLength) score += 1;
  if (hasLetter) score += 1;
  if (hasNumber) score += 1;
  if (hasMinLength && hasLetter && hasNumber && hasExtra) score += 1;

  const labels = ['WEAK', 'WEAK', 'FAIR', 'STRONG', 'FORGED'] as const;
  return {
    score: score as 0 | 1 | 2 | 3 | 4,
    label: labels[score],
    hasMinLength,
    hasLetter,
    hasNumber,
    hasExtra,
  };
}

export function PasswordStrengthMeter({ password }: { password: string }) {
  const result = evaluatePasswordStrength(password);
  const activeColor =
    result.score >= 4
      ? 'bg-[var(--h-done-accent)]'
      : result.score === 3
        ? 'bg-[var(--h-gold)]'
        : 'bg-[var(--h-accent)]';

  return (
    <div className="space-y-1.5 pt-1" aria-live="polite">
      <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase tracking-[0.18em]">
        <span className="text-[var(--h-muted)]">STRENGTH</span>
        <span
          className={
            result.score >= 4
              ? 'text-[var(--h-done-accent)]'
              : result.score === 3
                ? 'text-[var(--h-gold)]'
                : 'text-[var(--h-accent)]'
          }
        >
          {result.label}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={[
              'h-1.5 transition-colors',
              result.score >= step ? activeColor : 'bg-[var(--h-rule)]',
            ].join(' ')}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[9px] uppercase tracking-wider text-[var(--h-muted)]">
        <span className="inline-flex items-center gap-1">
          {result.hasMinLength ? (
            <Check className="w-3 h-3 text-[var(--h-done-accent)]" />
          ) : (
            <Circle className="w-2.5 h-2.5 text-[var(--h-faint)]" />
          )}
          8+ CHARS
        </span>
        <span className="inline-flex items-center gap-1">
          {result.hasLetter ? (
            <Check className="w-3 h-3 text-[var(--h-done-accent)]" />
          ) : (
            <Circle className="w-2.5 h-2.5 text-[var(--h-faint)]" />
          )}
          LETTER
        </span>
        <span className="inline-flex items-center gap-1">
          {result.hasNumber ? (
            <Check className="w-3 h-3 text-[var(--h-done-accent)]" />
          ) : (
            <Circle className="w-2.5 h-2.5 text-[var(--h-faint)]" />
          )}
          NUMBER
        </span>
      </div>
    </div>
  );
}
