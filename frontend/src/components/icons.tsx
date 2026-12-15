interface IconProps {
  className?: string;
  size?: number;
  color?: string;
}

function base(size: number, color?: string) {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color || 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
}

export function DashboardIcon({ className, size = 20, color }: IconProps) {
  return (
    <svg {...base(size, color)} className={className}>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  );
}

export function ClipboardIcon({ className, size = 20, color }: IconProps) {
  return (
    <svg {...base(size, color)} className={className}>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4a3 3 0 0 1 6 0" />
      <path d="M9 11h6M9 15h4" />
    </svg>
  );
}

export function AlertIcon({ className, size = 20, color }: IconProps) {
  return (
    <svg {...base(size, color)} className={className}>
      <path d="M12 3l10 17H2L12 3z" />
      <path d="M12 9v4" />
      <path d="M12 16.5h.01" />
    </svg>
  );
}

export function ReportIcon({ className, size = 20, color }: IconProps) {
  return (
    <svg {...base(size, color)} className={className}>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4" />
      <path d="M9 12h6M9 16h6" />
    </svg>
  );
}

export function UsersIcon({ className, size = 20, color }: IconProps) {
  return (
    <svg {...base(size, color)} className={className}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.5a3.5 3.5 0 0 1 0 7" />
      <path d="M17.5 14.5a5 5 0 0 1 4 5" />
    </svg>
  );
}

export function LayersIcon({ className, size = 20, color }: IconProps) {
  return (
    <svg {...base(size, color)} className={className}>
      <path d="M12 3l9 5-9 5-9-5 9-5z" />
      <path d="M3 12l9 5 9-5" />
    </svg>
  );
}

export function PaletteIcon({ className, size = 20, color }: IconProps) {
  return (
    <svg {...base(size, color)} className={className}>
      <path d="M12 3a9 9 0 1 0 0 18 4 4 0 0 0 3.6-5.9h1.9A3.5 3.5 0 0 0 21 11.5 9 9 0 0 0 12 3z" />
      <circle cx="7.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="16.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LogoutIcon({ className, size = 20, color }: IconProps) {
  return (
    <svg {...base(size, color)} className={className}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}

export function LockIcon({ className, size = 18, color }: IconProps) {
  return (
    <svg className={className} {...base(size, color)}>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function ArrowLeftIcon({ className, size = 18, color }: IconProps) {
  return (
    <svg className={className} {...base(size, color)}>
      <path d="M19 12H5" />
      <path d="M12 19l-7-7 7-7" />
    </svg>
  );
}

export function DownloadIcon({ className, size = 18, color }: IconProps) {
  return (
    <svg className={className} {...base(size, color)}>
      <path d="M12 3v12" />
      <path d="M7 10l5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}
