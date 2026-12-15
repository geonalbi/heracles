import { useRef, type PointerEvent, type ReactNode } from 'react';

interface FoilCardProps {
  children: ReactNode;
  className?: string;
  /** Maximum 3D perspective tilt angle in degrees (default 4.5°) */
  maxTilt?: number;
}

/**
 * Interactive collector-card wrapper that responds to pointer hover or touch
 * drag with refined 3D tilt and a metallic gold-foil specular sheen.
 * Automatically degrades cleanly when prefers-reduced-motion is enabled.
 */
export function FoilCard({
  children,
  className = '',
  maxTilt = 4.5,
}: FoilCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const ry = (px - 0.5) * (maxTilt * 2);
    const rx = (0.5 - py) * (maxTilt * 2);

    el.style.setProperty('--foil-rx', `${rx.toFixed(2)}deg`);
    el.style.setProperty('--foil-ry', `${ry.toFixed(2)}deg`);
    el.style.setProperty('--foil-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--foil-y', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--foil-o', '1');
  };

  const handlePointerReset = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--foil-rx', '0deg');
    el.style.setProperty('--foil-ry', '0deg');
    el.style.setProperty('--foil-o', '0');
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerReset}
      onPointerCancel={handlePointerReset}
      className={`foil-card-surface relative overflow-hidden ${className}`}
    >
      {children}
      <div
        aria-hidden="true"
        className="foil-card-glare pointer-events-none absolute inset-0 rounded-[inherit]"
      />
    </div>
  );
}
