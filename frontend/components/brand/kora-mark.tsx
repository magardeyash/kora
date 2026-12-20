import { cn } from "@/lib/utils";

interface KoraMarkProps {
  className?: string;
  mono?: boolean;
}

/**
 * Kora brand mark: layered folded sheet / isometric bracket inside a rounded square.
 */
export function KoraMark({ className, mono = false }: KoraMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-8 w-8 shrink-0", className)}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="6"
        fill={mono ? "currentColor" : "var(--primary)"}
      />
      <path
        d="M9 9.5V22.5M9 16L17.5 9.5M12.5 13.5L19 22.5"
        stroke={mono ? "var(--background)" : "var(--primary-foreground)"}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 12L23.5 16L21 20"
        stroke={mono ? "var(--background)" : "var(--primary-foreground)"}
        strokeOpacity="0.65"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {!mono && (
        <circle cx="23.5" cy="9.5" r="2.2" fill="var(--accent)" />
      )}
    </svg>
  );
}

export function KoraWordmark({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <KoraMark className={compact ? "h-7 w-7" : "h-8 w-8"} />
      {!compact && (
        <span className="font-sans text-lg font-bold tracking-tight text-foreground">
          Kora
        </span>
      )}
    </span>
  );
}
