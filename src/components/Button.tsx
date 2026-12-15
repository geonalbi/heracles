import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';
import { playForgeSound, type ForgeSound } from '../utils/forgeAudio';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';
export type ButtonShape =
  | 'stele'
  | 'tabula'
  | 'seal'
  | 'plinth'
  | 'meander'
  | 'wave'
  | 'palmette';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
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
    'bg-[var(--h-accent)] text-[var(--h-accent-ink)] hover:bg-[var(--h-accent-hover)] active:opacity-90 shadow-sm shadow-black/10',
  secondary:
    'bg-[var(--h-surface)] text-[var(--h-ink)] border border-[var(--h-rule-strong)] hover:border-[var(--h-ink)]/40 hover:bg-[var(--h-hover)] active:bg-[var(--h-band)]',
  ghost:
    'bg-transparent text-[var(--h-ink-body)] hover:bg-[var(--h-band)] hover:text-[var(--h-ink)]',
  danger:
    'bg-[var(--h-surface)] text-[var(--h-accent)] border border-[var(--h-rule-strong)] hover:bg-[var(--h-accent-soft)] hover:border-[var(--h-accent-border)]',
  success:
    'bg-[var(--h-badge-bg)] text-[var(--h-badge-ink)] hover:opacity-90 active:opacity-80 shadow-sm shadow-black/10',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-xs font-semibold gap-1.5',
  md: 'min-h-11 px-4 text-sm font-semibold gap-2',
  lg: 'min-h-12 px-5 text-[15px] font-semibold gap-2',
  icon: 'h-11 w-11 p-0',
};

const SHAPE_CLASSES: Record<ButtonShape, string> = {
  stele: 'h-btn-stele',
  tabula: 'h-btn-tabula',
  seal: 'h-btn-seal',
  plinth: 'h-btn-plinth',
  meander: 'h-btn-meander',
  wave: 'h-btn-wave',
  palmette: 'h-btn-palmette',
};

export function Button({
  variant = 'primary',
  size = 'md',
  shape = 'stele',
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
        'inline-flex items-center justify-center select-none transition-all duration-150 active:scale-[0.98] cursor-pointer font-sans',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--h-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--h-canvas)]',
        'disabled:opacity-40 disabled:pointer-events-none',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        SHAPE_CLASSES[shape],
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
