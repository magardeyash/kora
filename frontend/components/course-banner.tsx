import { cn } from "@/lib/utils";

interface CourseBannerProps {
  seed: string;
  category?: string;
  className?: string;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministic geometric SVG blueprint banner for courses (no external image downloads).
 */
export function CourseBanner({ seed, category, className }: CourseBannerProps) {
  const hash = hashString(seed);
  const variant = hash % 3;
  const cx = 60 + (hash % 180);
  const cy = 28 + (hash % 70);

  return (
    <div
      className={cn(
        "relative h-36 w-full overflow-hidden border-b border-border bg-secondary/70",
        className
      )}
    >
      <svg
        viewBox="0 0 320 144"
        className="h-full w-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${hash % 97}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="var(--border)"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>
        <rect width="320" height="144" fill={`url(#grid-${hash % 97})`} />
        {variant === 0 && (
          <>
            <circle cx={cx} cy={cy} r="44" fill="var(--primary)" fillOpacity="0.12" />
            <circle cx={cx} cy={cy} r="28" fill="none" stroke="var(--primary)" strokeWidth="1.5" strokeOpacity="0.45" />
            <line x1="20" y1={cy} x2="300" y2={cy} stroke="var(--primary)" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.35" />
            <circle cx={cx + 28} cy={cy} r="4" fill="var(--accent)" />
          </>
        )}
        {variant === 1 && (
          <>
            <rect x={cx - 45} y={cy - 22} width="90" height="58" rx="6" fill="var(--primary)" fillOpacity="0.11" stroke="var(--primary)" strokeOpacity="0.4" />
            <rect x={cx - 28} y={cy - 8} width="90" height="58" rx="6" fill="none" stroke="var(--accent)" strokeOpacity="0.5" strokeWidth="1.4" />
            <circle cx={cx - 28} cy={cy - 8} r="3.5" fill="var(--accent)" />
          </>
        )}
        {variant === 2 && (
          <>
            <polygon
              points={`${cx},18 ${cx + 58},118 ${cx - 58},118`}
              fill="var(--primary)"
              fillOpacity="0.12"
              stroke="var(--primary)"
              strokeOpacity="0.45"
              strokeWidth="1.3"
            />
            <polygon
              points={`${cx},42 ${cx + 34},104 ${cx - 34},104`}
              fill="none"
              stroke="var(--accent)"
              strokeOpacity="0.55"
              strokeWidth="1.3"
            />
            <circle cx={cx} cy="18" r="3.5" fill="var(--accent)" />
          </>
        )}
      </svg>
      {category && (
        <span className="absolute left-3 top-3 rounded-md border border-border bg-card/90 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-foreground">
          {category}
        </span>
      )}
    </div>
  );
}
