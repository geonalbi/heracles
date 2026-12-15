import { useState } from 'react';
import type { UserRole, UserStatus } from '../types/auth';
import { getDisplayInitials } from '../utils/avatar';

interface UserAvatarProps {
  src?: string | null;
  name: string;
  size?: number;
  role?: UserRole;
  status?: UserStatus;
  ring?: boolean;
  className?: string;
}

/**
 * Circular user profile avatar that loads Google / Meta / custom photos with no-referrer
 * safety and gracefully falls back to crisp HERACLES monogram initials.
 */
export function UserAvatar({
  src,
  name,
  size = 36,
  role = 'member',
  status = 'active',
  ring = false,
  className = '',
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src && src !== failedSrc);
  const initials = getDisplayInitials(name);

  const fontSize = Math.max(10, Math.round(size * 0.34));
  const fallbackTone =
    status === 'suspended'
      ? 'bg-[var(--h-band)] text-[var(--h-faint)] border-[var(--h-rule-strong)]'
      : role === 'admin'
        ? 'bg-gradient-to-br from-[#991B22] to-[#6E1117] text-[#FBF8F3] border-[#991B22]'
        : 'bg-gradient-to-br from-[#F0E8DA] to-[#DFD4C1] dark:from-[#2C2824] dark:to-[#1F1C19] text-[var(--h-badge-ink)] border-[var(--h-rule-strong)]';

  return (
    <span
      style={{ width: size, height: size }}
      className={[
        'relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none border transition-all',
        showImage
          ? 'bg-[var(--h-band)] border-[var(--h-rule-strong)]'
          : fallbackTone,
        ring
          ? 'ring-2 ring-[var(--h-accent)] ring-offset-1 ring-offset-[var(--h-surface)]'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {showImage ? (
        <img
          src={src!}
          alt={`${name} profile`}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setFailedSrc(src ?? null)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span
          style={{ fontSize }}
          className="font-display font-extrabold uppercase leading-none tracking-tight"
        >
          {initials}
        </span>
      )}
    </span>
  );
}
