import React, { useEffect, useId, useRef, useState } from 'react';
import { DarkModePreference } from '../utils/theme';

interface EclipseThemeToggleProps {
  effectiveDark: boolean;
  darkModePreference: DarkModePreference;
  onToggle: () => void;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const u = clamp01((x - edge0) / (edge1 - edge0));
  return u * u * (3 - 2 * u);
};

// Interpolate two RGB tuples into an rgba() CSS string
const mixRgba = (
  c1: [number, number, number],
  c2: [number, number, number],
  t: number,
  alpha = 1
) => {
  const k = clamp01(t);
  const r = Math.round(lerp(c1[0], c2[0], k));
  const g = Math.round(lerp(c1[1], c2[1], k));
  const b = Math.round(lerp(c1[2], c2[2], k));
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
};

const RAY_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

// Subtle S-curve easing with a gentle poetic breath near t = 0.5 so the Solar Eclipse shines clearly
function eclipseEase(u: number): number {
  const c = clamp01(u);
  const base = c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
  // Soft mid-curve deceleration near 0.5 (~12% linger on the eclipse peak)
  return clamp01(base - 0.045 * Math.sin(base * Math.PI * 2));
}

export const EclipseThemeToggle: React.FC<EclipseThemeToggleProps> = ({
  effectiveDark,
  darkModePreference,
  onToggle
}) => {
  const target = effectiveDark ? 1 : 0;
  const [progress, setProgress] = useState<number>(target);
  const progressRef = useRef<number>(target);
  const rafRef = useRef<number | null>(null);
  const uid = useId().replace(/:/g, '');

  useEffect(() => {
    const startVal = progressRef.current;
    const endVal = effectiveDark ? 1 : 0;

    if (Math.abs(endVal - startVal) < 0.001) {
      progressRef.current = endVal;
      setProgress(endVal);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      progressRef.current = endVal;
      setProgress(endVal);
      return;
    }

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }

    const distance = Math.abs(endVal - startVal);
    const duration = Math.max(420, 860 * distance);
    const startTime = performance.now();

    const tick = (now: number) => {
      const raw = clamp01((now - startTime) / duration);
      const eased = eclipseEase(raw);
      const next = lerp(startVal, endVal, eased);
      progressRef.current = next;
      setProgress(next);

      if (raw < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        progressRef.current = endVal;
        setProgress(endVal);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [effectiveDark]);

  // Phase signals derived continuously from progress t ∈ [0, 1]
  // t = 0.0  → Light mode (Sun)
  // t = 0.5  → Solar Eclipse (dark core + glowing golden champagne corona ring)
  // t = 1.0  → Dark mode (Glowing white Crescent Moon)
  const t = progress;

  // Eclipse intensity bell curve peaking right at t = 0.5
  const distFromCenter = Math.abs(t - 0.5) * 2; // 0 at center, 1 at ends
  const eclipseGlow = Math.pow(clamp01(1 - distFromCenter / 0.72), 1.65);
  const coronaPeak = Math.pow(clamp01(1 - distFromCenter / 0.58), 1.35);

  // Sun rays: visible in [0, 0.44], ignite golden as they retract toward eclipse
  const rayPresence = 1 - smoothstep(0.14, 0.43, t);
  const rayGolden = smoothstep(0.05, 0.28, t); // 0 = dark charcoal, 1 = glowing champagne gold
  const rayInnerR = lerp(6.6, 5.1, smoothstep(0.08, 0.42, t));
  const rayOuterR = lerp(9.05, 5.55, smoothstep(0.08, 0.42, t));

  // Sun solid dark core: visible in Light & Eclipse, fades as Crescent Moon emerges
  const darkCoreOpacity = 1 - smoothstep(0.56, 0.82, t);
  const sunCoreRadius = lerp(4.55, 5.05, smoothstep(0.15, 0.5, t));

  // Crescent Moon emergence in [0.50, 1.0]:
  // An occluder circle sits dead-center at t=0.50 (forming the black eclipse disc)
  // and glides diagonally up-right to carve the crisp Crescent Moon at t=1.0!
  const moonMorph = smoothstep(0.52, 0.96, t);
  const moonOpacity = smoothstep(0.52, 0.76, t);
  const occluderDx = lerp(0, 3.55, moonMorph);
  const occluderDy = lerp(0, -2.15, moonMorph);
  const occluderR = lerp(4.85, 5.15, moonMorph);

  // Subtle ambient background track glyphs (recessed opposite the knob)
  const leftTrackSunOpacity = smoothstep(0.58, 0.94, t) * 0.62;
  const rightTrackMoonOpacity = (1 - smoothstep(0.06, 0.42, t)) * 0.78;

  // Dynamic glass track palette: Light silver-taupe → Warm obsidian eclipse → Deep smoked dark glass
  const trackBgStart = mixRgba([206, 200, 193], [28, 25, 22], smoothstep(0.05, 0.75, t), 0.92);
  const trackBgMid = mixRgba([165, 159, 152], [17, 15, 14], smoothstep(0.05, 0.75, t), 0.94);
  const trackBgEnd = mixRgba([192, 186, 179], [36, 32, 28], smoothstep(0.05, 0.75, t), 0.92);
  const trackBorder = mixRgba(
    [255, 252, 246],
    [232, 220, 200],
    smoothstep(0.1, 0.85, t),
    lerp(0.76, 0.28, smoothstep(0.1, 0.85, t))
  );

  // Dynamic knob glass palette
  const knobBgTop = mixRgba([218, 213, 207], [46, 42, 38], smoothstep(0.06, 0.72, t), 0.94);
  const knobBgBot = mixRgba([162, 156, 149], [16, 15, 14], smoothstep(0.06, 0.72, t), 0.96);
  const knobRingColor =
    eclipseGlow > 0.04
      ? mixRgba([255, 248, 236], [251, 211, 126], eclipseGlow * 0.82, lerp(0.56, 0.72, eclipseGlow))
      : mixRgba([255, 255, 255], [240, 229, 212], smoothstep(0.1, 0.9, t), lerp(0.7, 0.34, t));

  const rayStroke = mixRgba([18, 18, 20], [255, 224, 148], rayGolden, 0.98);
  const moonFill = mixRgba([255, 231, 168], [255, 255, 255], smoothstep(0.55, 0.86, t), 1);

  const label =
    darkModePreference === 'auto'
      ? `Modo ${effectiveDark ? 'Oscuro' : 'Claro'} (Automático) · clic para cambiar a ${effectiveDark ? 'Claro' : 'Oscuro'}`
      : effectiveDark
        ? 'Modo Oscuro · clic para cambiar a Modo Claro'
        : 'Modo Claro · clic para cambiar a Modo Oscuro';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={effectiveDark}
      aria-label={label}
      title={label}
      onClick={onToggle}
      className="eclipse-toggle shrink-0"
      style={{
        background: `linear-gradient(155deg, ${trackBgStart} 0%, ${trackBgMid} 52%, ${trackBgEnd} 100%)`,
        borderColor: trackBorder,
        boxShadow: `
          inset 0 2px 5px rgba(0, 0, 0, ${lerp(0.24, 0.66, t).toFixed(2)}),
          inset 0 -1px 2px rgba(255, 248, 236, ${lerp(0.42, 0.16, t).toFixed(2)}),
          0 0 ${Math.round(eclipseGlow * 14)}px rgba(251, 198, 92, ${(eclipseGlow * 0.42).toFixed(3)}),
          0 2px 8px rgba(0, 0, 0, ${lerp(0.14, 0.36, t).toFixed(2)})
        `
      }}
    >
      {/* Subtle golden eclipse ambient aura inside the glass track */}
      <span
        aria-hidden="true"
        className="eclipse-toggle__aura"
        style={{
          opacity: eclipseGlow * 0.72
        }}
      />

      {/* Recessed left-side track Sun outline (visible in Dark Mode) */}
      <span
        aria-hidden="true"
        className="eclipse-toggle__track-icon eclipse-toggle__track-icon--left"
        style={{ opacity: leftTrackSunOpacity }}
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none">
          <circle cx="12" cy="12" r="3.4" stroke="rgba(244,238,228,0.88)" strokeWidth="1.25" />
          {RAY_ANGLES.map(deg => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={12 + Math.cos(rad) * 5.6}
                y1={12 + Math.sin(rad) * 5.6}
                x2={12 + Math.cos(rad) * 7.5}
                y2={12 + Math.sin(rad) * 7.5}
                stroke="rgba(244,238,228,0.82)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      </span>

      {/* Recessed right-side track Crescent Moon outline (visible in Light Mode) */}
      <span
        aria-hidden="true"
        className="eclipse-toggle__track-icon eclipse-toggle__track-icon--right"
        style={{ opacity: rightTrackMoonOpacity }}
      >
        <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none">
          <path
            d="M15.8 14.9A5.9 5.9 0 0 1 9.1 8.2a5.8 5.8 0 0 1 .45-2.25 6.1 6.1 0 1 0 8.5 8.5 5.8 5.8 0 0 1-2.25.45Z"
            stroke="rgba(255,255,255,0.92)"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      {/* Sliding Frosted Metallic Glass Knob */}
      <span
        aria-hidden="true"
        className="eclipse-toggle__knob"
        style={{
          left: `calc(3px + ${t.toFixed(4)} * (100% - var(--eclipse-knob-size) - 6px))`,
          background: `radial-gradient(circle at 32% 24%, ${knobBgTop} 0%, ${knobBgBot} 85%)`,
          borderColor: knobRingColor,
          boxShadow: `
            inset 0 1.5px 2.5px rgba(255, 255, 255, ${lerp(0.55, 0.24, t).toFixed(2)}),
            inset 0 -2px 4px rgba(0, 0, 0, ${lerp(0.22, 0.58, t).toFixed(2)}),
            0 0 ${Math.round(coronaPeak * 12)}px rgba(253, 210, 118, ${(coronaPeak * 0.55).toFixed(3)}),
            0 2px 6px rgba(0, 0, 0, ${lerp(0.28, 0.56, t).toFixed(2)})
          `
        }}
      >
        {/* Celestial SVG Choreography: Sun → Golden Solar Eclipse → White Crescent Moon */}
        <svg viewBox="0 0 24 24" className="eclipse-toggle__svg" fill="none">
          <defs>
            <radialGradient id={`corona-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="48%" stopColor="#FFF7D6" stopOpacity="0.95" />
              <stop offset="66%" stopColor="#F8C864" stopOpacity="0.62" />
              <stop offset="86%" stopColor="#E69B2E" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#E69B2E" stopOpacity="0" />
            </radialGradient>

            <filter id={`glow-${uid}`} x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="1.35" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <mask id={`crescent-${uid}`}>
              <rect x="0" y="0" width="24" height="24" fill="black" />
              <circle cx="12" cy="12" r="5.35" fill="white" />
              <circle
                cx={12 + occluderDx}
                cy={12 + occluderDy}
                r={occluderR}
                fill="black"
              />
            </mask>
          </defs>

          {/* 1. Golden Solar Eclipse outer atmospheric bloom */}
          {coronaPeak > 0.01 && (
            <circle
              cx="12"
              cy="12"
              r={lerp(6.8, 9.8, coronaPeak)}
              fill={`url(#corona-${uid})`}
              opacity={coronaPeak * 0.92}
            />
          )}

          {/* 2. Eight Radial Sun Rays (crisp charcoal in Light, golden glow while retracting/blooming) */}
          {rayPresence > 0.01 && (
            <g
              opacity={rayPresence}
              filter={rayGolden > 0.12 ? `url(#glow-${uid})` : undefined}
            >
              {RAY_ANGLES.map(deg => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <line
                    key={deg}
                    x1={12 + Math.cos(rad) * rayInnerR}
                    y1={12 + Math.sin(rad) * rayInnerR}
                    x2={12 + Math.cos(rad) * rayOuterR}
                    y2={12 + Math.sin(rad) * rayOuterR}
                    stroke={rayStroke}
                    strokeWidth={lerp(1.55, 1.3, rayGolden)}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          )}

          {/* 3. Luminous Solar Eclipse Rim Ring (peaks sharply right at t = 0.5) */}
          {coronaPeak > 0.01 && (
            <circle
              cx="12"
              cy="12"
              r={5.15}
              stroke="#FFF3BE"
              strokeWidth={lerp(0.8, 1.45, coronaPeak)}
              opacity={coronaPeak}
              filter={`url(#glow-${uid})`}
            />
          )}

          {/* 4. Dark Solar / Eclipse Core Disc */}
          {darkCoreOpacity > 0.01 && (
            <circle
              cx="12"
              cy="12"
              r={sunCoreRadius}
              fill={eclipseGlow > 0.2 ? '#08080A' : '#141416'}
              opacity={darkCoreOpacity}
            />
          )}

          {/* 5. Glowing White Crescent Moon (carved smoothly out of the Eclipse!) */}
          {moonOpacity > 0.01 && (
            <circle
              cx="12"
              cy="12"
              r="5.35"
              fill={moonFill}
              mask={`url(#crescent-${uid})`}
              opacity={moonOpacity}
              filter={`url(#glow-${uid})`}
            />
          )}
        </svg>
      </span>
    </button>
  );
};
