interface HeraclesLogoProps {
  size?: number;
  className?: string;
}

/**
 * HERACLES Brand Mark (#01 Monolith H-Crest):
 * Automatically adapts to Bone, Dark, and Red theme modes via CSS tokens.
 */
export function HeraclesLogo({ size = 40, className = '' }: HeraclesLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Heracles emblem"
      className={`shrink-0 select-none ${className}`}
    >
      <polygon points="14,38 33,38 33,88 14,88" fill="var(--h-logo-primary)" />
      <polygon
        points="14,31 35,10 61,10 65,16 65,10 89,34 73,34 62,23 44,23 55,34 55,81 39,65 39,31"
        fill="var(--h-logo-primary)"
      />
      <polygon points="62,39 78,39 78,63 62,47" fill="var(--h-logo-accent)" />
      <polygon points="62,56 78,72 78,88 62,88" fill="var(--h-logo-primary)" />
    </svg>
  );
}
