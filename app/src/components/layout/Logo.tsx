export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id="lg-arzyab" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6387ff" />
          <stop offset="1" stopColor="#2e4db5" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#lg-arzyab)" />
      <circle cx="18" cy="18" r="8.5" fill="none" stroke="#fff" strokeWidth="3" />
      <path d="m24.5 24.5 6 6" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
      <path d="m14.2 18.2 2.7 2.7 5-5.4" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
