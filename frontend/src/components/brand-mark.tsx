import type { SVGProps } from 'react';

/**
 * Cadence mark — four bars of rising/falling height evoking a steady posting rhythm.
 * Monochrome (currentColor), scales cleanly.
 */
export function BrandMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" {...props}>
      <rect x="3" y="9" width="3.4" height="6" rx="1.7" />
      <rect x="8.5" y="5" width="3.4" height="14" rx="1.7" />
      <rect x="14" y="7" width="3.4" height="10" rx="1.7" />
      <rect x="19.5" y="10.5" width="3.4" height="3" rx="1.7" opacity="0.55" />
    </svg>
  );
}

/** Full lockup: mark + wordmark, used in the header and auth panel. */
export function BrandLockup({ className }: { className?: string }) {
  return (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
      <BrandMark width={22} height={22} />
      <span style={{ fontWeight: 680, letterSpacing: '-0.03em', fontSize: '1.15rem' }}>Cadence</span>
    </span>
  );
}
