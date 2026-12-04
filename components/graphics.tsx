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

export function WomanMark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" width="48" height="48">
      <circle cx="32" cy="22" r="10" fill="#f0d2b4" stroke="#14221c" />
      <path d="M16 22 Q32 8 48 22 L46 34 Q32 28 18 34 Z" fill="#0b5c42" stroke="#14221c" />
      <path d="M20 40 Q32 34 44 40 L48 62 H16 Z" fill="#1f7a5a" stroke="#14221c" />
    </svg>
  );
}

export function ParentMark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" width="48" height="48">
      <circle cx="32" cy="20" r="10" fill="#e6c2a0" stroke="#14221c" />
      <path d="M22 18 Q32 12 42 18" fill="none" stroke="#6b7280" strokeWidth="2" />
      <path d="M18 38 Q32 30 46 38 L50 62 H14 Z" fill="#245c48" stroke="#14221c" />
    </svg>
  );
}

export function GoodPhoto() {
  return (
    <svg viewBox="0 0 220 120" role="img" aria-labelledby="goodPhotoTitle" width="100%" height="120">
      <title id="goodPhotoTitle">A flat bright page with all four corners inside the photo</title>
      <rect width="220" height="120" rx="12" fill="#e7f6ef" />
      <rect x="70" y="18" width="80" height="52" rx="4" fill="#fff" stroke="#14221c" />
      <path d="M78 30 H142 M78 40 H130 M78 50 H138" stroke="#2c3b34" />
      <circle cx="40" cy="78" r="10" fill="#fff6dc" stroke="#8a5a00" />
      <path d="M40 70 V86 M32 78 H48" stroke="#8a5a00" />
      <text x="56" y="82" fill="#14221c" fontSize="12">4 corners</text>
    </svg>
  );
}

export function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20">
      <rect x="5" y="10" width="14" height="10" rx="2" fill="none" stroke="#0b5c42" strokeWidth="2" />
      <path d="M8 10 V7 a4 4 0 0 1 8 0 V10" fill="none" stroke="#0b5c42" strokeWidth="2" />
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
