import { useEffect, useRef, useState } from 'react';

interface RollingNumberProps {
  value: number;
  formatter?: (n: number) => string;
  durationMs?: number;
  className?: string;
}

/**
 * Smoothly rolls numeric telemetry (tonnage, sets, reps) like a mechanical
 * odometer whenever the target value updates. Honors prefers-reduced-motion.
 */
export function RollingNumber({
  value,
  formatter = (n) => Math.round(n).toLocaleString(),
  durationMs = 340,
  className,
}: RollingNumberProps) {
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);
  const prefersReduced =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const instant = prefersReduced || durationMs <= 0;

  useEffect(() => {
    if (instant) {
      currentRef.current = value;
      return;
    }

    const startVal = currentRef.current;
    if (startVal === value) return;

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Ease-out cubic for weighty mechanical settle
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startVal + (value - startVal) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        currentRef.current = value;
        setDisplay(value);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, durationMs, instant]);

  return <span className={className}>{formatter(instant ? value : display)}</span>;
}
