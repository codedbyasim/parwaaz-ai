/* eslint-disable @next/next/no-img-element -- Standard <img> used intentionally for standalone + strict CSP compatibility */
import { Lock } from "lucide-react";

export function BrandMark({
  className = "rounded-xl object-cover",
  size = 38,
  decorative = true,
  alt = "",
}: {
  className?: string;
  size?: number;
  decorative?: boolean;
  alt?: string;
}) {
  return (
    <img
      src="/images/parwaaz-emblem.webp"
      alt={decorative ? "" : alt || "Parwaaz"}
      aria-hidden={decorative ? true : undefined}
      width={size}
      height={size}
      decoding="async"
      className={className}
    />
  );
}

export function HeroIllustration({ alt }: { alt: string }) {
  return (
    <img
      src="/images/hero-parwaaz.webp"
      alt={alt}
      width={800}
      height={600}
      decoding="async"
      fetchPriority="high"
      className="h-auto w-full rounded-2xl border border-[var(--line)] object-cover shadow-sm"
    />
  );
}

export function GoodPhoto({ alt }: { alt: string }) {
  return (
    <img
      src="/images/good-photo-guide.webp"
      alt={alt}
      width={800}
      height={450}
      loading="lazy"
      decoding="async"
      className="aspect-video w-full rounded-xl border border-[var(--line)] object-cover"
    />
  );
}

export function GlobalFlightMap({ alt }: { alt: string }) {
  return (
    <img
      src="/images/global-flight.webp"
      alt={alt}
      width={800}
      height={450}
      loading="lazy"
      decoding="async"
      className="aspect-video w-full rounded-xl border border-[var(--line)] object-cover"
    />
  );
}

export function LockIcon() {
  return <Lock className="size-4 shrink-0 text-[var(--green)]" aria-hidden="true" />;
}
