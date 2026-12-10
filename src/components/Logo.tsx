export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="var(--brand)" />
      <path d="M19 33.5l8.5 8.5L45 24.5" fill="none" stroke="var(--brand-ink)" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-[19px] font-bold tracking-[-0.02em]">
      <LogoMark />
      tododia
    </span>
  );
}
