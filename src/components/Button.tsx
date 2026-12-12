import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';
import { playForgeSound, type ForgeSound } from '../utils/forgeAudio';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  sound?: ForgeSound | 'none';
  children: ReactNode;
}

const DEFAULT_VARIANT_SOUND: Record<ButtonVariant, ForgeSound> = {
  primary: 'ironTap',
  secondary: 'click',
  ghost: 'click',
  danger: 'remove',
  success: 'ironTap',
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--h-accent)] text-[var(--h-accent-ink)] hover:bg-[var(--h-accent-hover)] active:opacity-90 chamfer-sm',
  secondary:
    'bg-[var(--h-surface)] text-[var(--h-ink)] border border-[var(--h-rule-strong)] hover:border-[var(--h-ink)] hover:bg-[var(--h-hover)] active:bg-[var(--h-band)]',
  ghost:
    'bg-transparent text-[var(--h-ink-body)] hover:bg-[var(--h-band)] hover:text-[var(--h-ink)]',
  danger:
    'bg-[var(--h-band)] text-[var(--h-ink-body)] border border-[var(--h-rule-strong)] hover:bg-[var(--h-accent-soft)] hover:text-[var(--h-accent)] hover:border-[var(--h-accent-border)]',
  success:
    'bg-[var(--h-badge-bg)] text-[var(--h-badge-ink)] hover:opacity-90 active:opacity-80 chamfer-sm',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-xs font-bold uppercase tracking-[0.12em] gap-1.5',
  md: 'min-h-11 px-4 text-sm font-bold uppercase tracking-[0.12em] gap-2',
  lg: 'min-h-13 px-5 text-base font-extrabold uppercase tracking-[0.14em] gap-2',
  icon: 'h-11 w-11 p-0',
};

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  sound,
  className = '',
  disabled,
  type = 'button',
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!disabled && sound !== 'none') {
      playForgeSound(sound ?? DEFAULT_VARIANT_SOUND[variant]);
    }
    onClick?.(event);
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      className={[
        'inline-flex items-center justify-center select-none transition-all duration-150 active:scale-[0.985] cursor-pointer font-condensed',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--h-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--h-canvas)]',
        'disabled:opacity-40 disabled:pointer-events-none',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
