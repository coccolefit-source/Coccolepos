import React, { useId } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';

interface AuthVerificationOverlayProps {
  phase: 'verifying' | 'verified';
  mode: 'pin' | 'password';
  userName?: string;
}

// Smooth 8-lobe scalloped verified seal path (C-infinity smooth crests & valleys)
const VERIFIED_SEAL_PATH = (() => {
  const cx = 50;
  const cy = 50;
  const lobes = 8;
  const baseR = 39.2;
  const amp = 4.5;
  const samples = 128;
  const pts: string[] = [];

  for (let i = 0; i < samples; i++) {
    const theta = (i / samples) * Math.PI * 2 - Math.PI / 2;
    const r = baseR + amp * Math.cos(lobes * theta);
    const x = cx + r * Math.cos(theta);
    const y = cy + r * Math.sin(theta);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `${pts.join(' ')} Z`;
})();

const PILL_ANGLES = [45, 135, 225, 315];

export const AuthVerificationOverlay: React.FC<AuthVerificationOverlayProps> = ({
  phase,
  mode,
  userName
}) => {
  const uid = useId().replace(/:/g, '');
  const isVerified = phase === 'verified';

  const heading = isVerified
    ? 'Acceso verificado'
    : mode === 'pin'
      ? 'Verificando tu PIN'
      : 'Verificando contraseña';

  const subtitle = isVerified
    ? userName
      ? `Bienvenido de nuevo, ${userName}.`
      : 'Bienvenido de nuevo a Coccole Fit.'
    : 'Validando acceso seguro...';

  return (
    <div
      role="status"
      aria-live="polite"
      className="auth-verify-overlay absolute inset-0 z-30 rounded-2xl flex flex-col items-center justify-center px-6 py-8 text-center select-none"
    >
      {/* Top Lock / Security Badge */}
      <div
        className={`auth-verify-lock w-12 h-12 rounded-2xl flex items-center justify-center mb-5 transition-all duration-300 ${
          isVerified ? 'auth-verify-lock--verified' : ''
        }`}
      >
        {isVerified ? (
          <ShieldCheck className="w-5 h-5 stroke-[1.9]" />
        ) : (
          <Lock className="w-5 h-5 stroke-[1.9]" />
        )}
      </div>

      {/* Animated Heading & Subtitle */}
      <div key={phase} className="auth-verify-text-enter space-y-1.5 max-w-[270px]">
        <h2 className="auth-verify-title text-[22px] font-bold tracking-[-0.02em] leading-tight">
          {heading}
        </h2>
        <p className="auth-verify-subtitle text-[13px] font-medium leading-snug">
          {subtitle}
        </p>
      </div>

      {/* Center Stage: 4 Glowing Rotating Pills → Scalloped Verified Seal */}
      <div className="relative w-28 h-28 mt-8 flex items-center justify-center">
        {/* Soft Ambient Glow Aura */}
        <div
          aria-hidden="true"
          className={`auth-verify-aura absolute inset-2 rounded-full pointer-events-none transition-all duration-500 ${
            isVerified ? 'scale-110 opacity-90' : 'scale-95 opacity-75'
          }`}
        />

        {!isVerified ? (
          <svg
            viewBox="0 0 100 100"
            className="auth-verify-pills w-24 h-24 overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`pill-grad-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="var(--splash-neon, #38BDF8)" />
                <stop offset="100%" stopColor="var(--theme-primary, #4B9CD3)" />
              </linearGradient>
            </defs>
            {PILL_ANGLES.map((angle, idx) => (
              <g key={angle} transform={`rotate(${angle} 50 50)`}>
                <rect
                  x="43.5"
                  y="9"
                  width="13"
                  height="27"
                  rx="6.5"
                  fill={`url(#pill-grad-${uid})`}
                  className="auth-verify-pill"
                  style={{ animationDelay: `${idx * 140}ms` }}
                />
              </g>
            ))}
          </svg>
        ) : (
          <svg
            viewBox="0 0 100 100"
            className="auth-verify-seal w-24 h-24 overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id={`seal-grad-${uid}`} cx="38%" cy="30%" r="72%">
                <stop offset="0%" stopColor="var(--splash-neon, #38BDF8)" />
                <stop offset="68%" stopColor="var(--theme-primary, #4B9CD3)" />
                <stop offset="100%" stopColor="var(--theme-primary-hover, #3A82B4)" />
              </radialGradient>
            </defs>
            <path d={VERIFIED_SEAL_PATH} fill={`url(#seal-grad-${uid})`} />
            <path
              d="M 35 51.5 L 45.2 61.5 L 66 40"
              fill="none"
              className="auth-verify-check"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
    </div>
  );
};
