import { useState } from 'react';

interface NumericInputProps {
  id?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  allowDecimal?: boolean;
  max?: number;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
  disabled?: boolean;
}

/**
 * Controlled numeric input designed for gym weight (kg) and rep logging.
 * Guards against NaN, negative values, scientific notation, and non-numeric input
 * while preserving intermediate decimal entry (e.g. "62.").
 */
export function NumericInput({
  id,
  value,
  onChange,
  allowDecimal = false,
  max = 9999,
  placeholder = '0',
  ariaLabel,
  className = '',
  disabled = false,
}: NumericInputProps) {
  const [draft, setDraft] = useState<string>('');
  const [focused, setFocused] = useState(false);

  const displayedValue = focused ? draft : value === null ? '' : String(value);

  const handleChange = (raw: string) => {
    const normalized = raw.replace(',', '.');
    const pattern = allowDecimal ? /^\d*\.?\d{0,2}$/ : /^\d*$/;
    if (!pattern.test(normalized)) {
      return;
    }

    if (normalized === '') {
      setDraft('');
      onChange(null);
      return;
    }

    const cleaned =
      normalized.length > 1 &&
      normalized.startsWith('0') &&
      !normalized.startsWith('0.')
        ? normalized.replace(/^0+/, '') || '0'
        : normalized;

    const parsed = allowDecimal
      ? Number.parseFloat(cleaned)
      : Number.parseInt(cleaned, 10);

    if (Number.isNaN(parsed) || !Number.isFinite(parsed) || parsed < 0) {
      return;
    }

    if (parsed > max) {
      return;
    }

    setDraft(cleaned);
    onChange(parsed);
  };

  const handleBlur = () => {
    setFocused(false);
    if (draft === '' || draft === '.') {
      onChange(null);
      return;
    }
    const parsed = allowDecimal
      ? Number.parseFloat(draft)
      : Number.parseInt(draft, 10);
    if (Number.isNaN(parsed) || !Number.isFinite(parsed) || parsed < 0) {
      onChange(null);
      return;
    }
    const clamped = Math.min(
      max,
      allowDecimal ? Math.round(parsed * 100) / 100 : Math.floor(parsed),
    );
    onChange(clamped);
  };

  return (
    <input
      id={id}
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      pattern={allowDecimal ? '[0-9]*[.,]?[0-9]*' : '[0-9]*'}
      autoComplete="off"
      aria-label={ariaLabel}
      disabled={disabled}
      placeholder={placeholder}
      value={displayedValue}
      onFocus={(e) => {
        setDraft(value === null ? '' : String(value));
        setFocused(true);
        e.currentTarget.select();
      }}
      onBlur={handleBlur}
      onChange={(e) => handleChange(e.target.value)}
      className={[
        'w-full h-11 rounded-xl bg-[var(--h-surface)] border border-[var(--h-rule-strong)] px-1.5 text-center',
        'font-mono text-base sm:text-sm font-bold text-[var(--h-ink)] tabular-nums placeholder:text-[var(--h-faint)]',
        'focus:outline-none focus:border-[var(--h-accent)] focus:ring-2 focus:ring-[var(--h-accent)]/15 focus:bg-[var(--h-input-focus)] transition-all',
        'disabled:opacity-45',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  );
}
