interface ToolryLogoProps {
  className?: string;
}

export function ToolryLogo({ className = 'h-9 w-9' }: ToolryLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient
          id="toolry-logo-bg"
          x1="8"
          y1="6"
          x2="56"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#4338ca" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#toolry-logo-bg)" />
      <rect x="16" y="18" width="32" height="7" rx="3.5" fill="#ffffff" />
      <rect x="28.5" y="25" width="7" height="22" rx="3.5" fill="#ffffff" />
      <circle cx="19.5" cy="36" r="3.5" fill="#c7d2fe" />
      <circle cx="44.5" cy="36" r="3.5" fill="#c7d2fe" />
      <rect x="16" y="43" width="7" height="4" rx="2" fill="#a5b4fc" />
      <rect x="41" y="43" width="7" height="4" rx="2" fill="#a5b4fc" />
    </svg>
  );
}

