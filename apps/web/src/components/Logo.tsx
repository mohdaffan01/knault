interface LogoProps {
  size?: number;
  className?: string;
}

/**
 * Minimal Knowledge Vault emblem matching the dark theme (#1c2129 / #212730)
 * and light gray (#d1d7e0) palette.
 */
export function Logo({ size = 36, className = '' }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Rounded badge using exact dark theme colors */}
      <rect width="40" height="40" rx="10" fill="#1c2129" />
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="9"
        stroke="#464e58"
        strokeWidth="1.5"
      />

      {/* Curved knowledge-graph links branching Left -> Right */}
      <path
        d="M12.5 20C17.5 16.5 21 14 26.5 12"
        stroke="#9198a1"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M12.5 20H28"
        stroke="#9198a1"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M12.5 20C17.5 23.5 21 26 26.5 28"
        stroke="#9198a1"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Left anchor root node */}
      <circle cx="12.5" cy="20" r="3.8" fill="#d1d7e0" />
      <circle cx="12.5" cy="20" r="1.5" fill="#1c2129" />

      {/* Right branching knowledge nodes */}
      <circle cx="26.5" cy="12" r="2.9" fill="#d1d7e0" />
      <circle cx="28" cy="20" r="2.7" fill="#b8c0ca" />
      <circle cx="26.5" cy="28" r="2.9" fill="#d1d7e0" />
    </svg>
  );
}
