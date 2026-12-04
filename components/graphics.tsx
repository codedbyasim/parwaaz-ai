export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true" width="40" height="40">
      <rect width="64" height="64" fill="#0c4a32" />
      <circle cx="14" cy="46" r="3" fill="#f7f3ea" />
      <path d="M14 46 C 26 46, 34 24, 50 18" fill="none" stroke="#f7f3ea" strokeWidth="2" />
      <path d="M44 12 L56 18 L46 26 Z" fill="#f7f3ea" />
    </svg>
  );
}

export function RouteDrawing() {
  return (
    <svg viewBox="0 0 360 150" role="img" aria-labelledby="routeTitle routeDesc" width="100%" height="150">
      <title id="routeTitle">Route out of Pakistan</title>
      <desc id="routeDesc">A line leaves Pakistan and splits toward the United Kingdom and the Schengen area.</desc>
      <rect width="360" height="150" fill="#fbf8f2" />
      <circle cx="48" cy="96" r="6" fill="#0c4a32" />
      <path d="M48 96 C 120 96, 140 40, 200 40" fill="none" stroke="#0c4a32" strokeWidth="2" />
      <path d="M200 40 C 250 40, 260 28, 310 28" fill="none" stroke="#1a1714" strokeWidth="2" />
      <path d="M200 40 C 250 40, 260 108, 310 108" fill="none" stroke="#1a1714" strokeWidth="2" />
      <text x="28" y="124" fill="#1a1714" fontSize="14">Pakistan</text>
      <text x="250" y="22" fill="#1a1714" fontSize="14">United Kingdom</text>
      <text x="268" y="132" fill="#1a1714" fontSize="14">Schengen</text>
    </svg>
  );
}

export function DocumentStack() {
  return (
    <svg viewBox="0 0 120 90" aria-hidden="true" width="120" height="90">
      <rect x="18" y="16" width="70" height="88" fill="#fbf8f2" stroke="#1a1714" />
      <rect x="28" y="8" width="70" height="88" fill="#f7f3ea" stroke="#1a1714" />
      <rect x="38" y="0" width="70" height="88" fill="#fff" stroke="#1a1714" />
      <path d="M88 0 L108 0 L108 20 L88 0" fill="none" stroke="#1a1714" />
      <path d="M48 24 H96 M48 36 H90 M48 48 H96 M48 60 H80" stroke="#3a342c" />
    </svg>
  );
}

export function Stamp({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 160 160" aria-hidden="true" width="96" height="96">
      <circle cx="80" cy="80" r="70" fill="none" stroke="#8c1d2c" strokeWidth="4" />
      <circle cx="80" cy="80" r="60" fill="none" stroke="#8c1d2c" strokeWidth="1" />
      <text x="80" y="86" textAnchor="middle" fill="#8c1d2c" fontSize="13" fontFamily="sans-serif">
        {label.slice(0, 18)}
      </text>
    </svg>
  );
}
