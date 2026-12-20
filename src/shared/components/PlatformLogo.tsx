import { useId, useSyncExternalStore } from 'react';

export const PLATFORM_NAME = 'Schoster';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** The platform's wordmark. With `animated` the colors flow, unless the device asks for less motion. */
export function PlatformLogo({ animated = false, className }: { animated?: boolean; className?: string }) {
  const gradientId = useId();
  const lessMotion = useSyncExternalStore(subscribe, () => window.matchMedia(REDUCED_MOTION).matches);
  return (
    <svg viewBox="175 40 332 68" role="img" aria-label={PLATFORM_NAME} className={className}>
      <defs>
        <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="140" y1="0" x2="540" y2="0" spreadMethod="reflect">
          <stop offset="0" stopColor="#2C5DEB" />
          <stop offset="0.35" stopColor="#0FB2CF" />
          <stop offset="0.65" stopColor="#7638E9" />
          <stop offset="1" stopColor="#E6409E" />
          {animated && !lessMotion ? (
            <animateTransform
              attributeName="gradientTransform"
              type="translate"
              from="0 0"
              to="800 0"
              dur="8s"
              repeatCount="indefinite"
            />
          ) : null}
        </linearGradient>
      </defs>
      {/* textLength keeps the width the same while the web font is still loading. */}
      <text
        x="177"
        y="105"
        textLength="326"
        fontFamily="Inter, 'Segoe UI', Roboto, sans-serif"
        fontSize="84"
        fontWeight="500"
        letterSpacing="-3"
        fill={`url(#${gradientId})`}
      >
        schoster
      </text>
    </svg>
  );
}
