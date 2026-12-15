interface MeanderRuleProps {
  className?: string;
}

/**
 * Whisper-quiet 1px architectural Greek-key meander hairline rule.
 * Used sparingly under major editorial headers without adding visual weight.
 */
export function MeanderRule({ className = '' }: MeanderRuleProps) {
  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden text-[var(--h-rule-strong)] opacity-50 ${className}`}
    >
      <svg
        width="100%"
        height="7"
        className="block w-full h-[7px]"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern
            id="heracles-hairline-meander"
            width="24"
            height="7"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 6 H9 V1 H18 V4.5 H13.5 V2.8 H15.5 M18 6 H24"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeLinecap="square"
            />
          </pattern>
        </defs>
        <rect
          width="100%"
          height="7"
          fill="url(#heracles-hairline-meander)"
        />
      </svg>
    </div>
  );
}
