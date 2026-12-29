import React, { useEffect, useRef, useState } from 'react';
import {
  COCCOLE_LOGO_HEIGHT,
  COCCOLE_LOGO_WIDTH,
  COCCOLE_WORD_PATHS,
  FIT_WORD_PATHS
} from '../data/coccoleLogoPaths';
import { purgeSessionIfExpired } from '../utils/sessionExpiration';

interface NeonPalette {
  core: string;
  mid: string;
  glow: string;
  auraRgb: string;
}

const THEME_NEON_PALETTES: Record<string, NeonPalette> = {
  azul: {
    core: '#7BE8FF',
    mid: '#22B8FF',
    glow: '#0284C7',
    auraRgb: '14, 165, 233'
  },
  magenta: {
    core: '#FF7EC0',
    mid: '#FF2A85',
    glow: '#C2185B',
    auraRgb: '255, 42, 133'
  },
  morado: {
    core: '#D1B3FF',
    mid: '#9B4DFF',
    glow: '#6D28D9',
    auraRgb: '155, 77, 255'
  },
  fucsia: {
    core: '#FF9CFF',
    mid: '#EE46FF',
    glow: '#C026D3',
    auraRgb: '238, 70, 255'
  },
  lila: {
    core: '#E4D0FF',
    mid: '#B689FF',
    glow: '#7E52BA',
    auraRgb: '182, 137, 255'
  }
};

interface SampledContour {
  path2D: Path2D;
  points: Float32Array; // [x0, y0, x1, y1, ...]
  count: number;
  length: number;
  staggerIndex: number;
  isFit: boolean;
}

const ALL_CONTOUR_SPECS: Array<{ d: string; isFit: boolean }> = [
  ...COCCOLE_WORD_PATHS.map(d => ({ d, isFit: false })),
  ...FIT_WORD_PATHS.map(d => ({ d, isFit: true }))
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function sampleContours(): SampledContour[] {
  const svgNS = 'http://www.w3.org/2000/svg';
  const tempPath = document.createElementNS(svgNS, 'path');

  return ALL_CONTOUR_SPECS.map((spec, idx) => {
    tempPath.setAttribute('d', spec.d);
    const totalLen = Math.max(1, tempPath.getTotalLength());
    const sampleCount = Math.max(90, Math.min(260, Math.round(totalLen / 3.2)));
    const points = new Float32Array(sampleCount * 2);

    for (let i = 0; i < sampleCount; i++) {
      const pt = tempPath.getPointAtLength((i / sampleCount) * totalLen);
      points[i * 2] = pt.x;
      points[i * 2 + 1] = pt.y;
    }

    return {
      path2D: new Path2D(spec.d),
      points,
      count: sampleCount,
      length: totalLen,
      staggerIndex: idx,
      isFit: spec.isFit
    };
  });
}

function drawPartialContour(
  ctx: CanvasRenderingContext2D,
  contour: SampledContour,
  startNorm: number,
  endNorm: number
) {
  const { points, count } = contour;
  const startIdx = Math.floor(startNorm * count);
  const endIdx = Math.ceil(endNorm * count);
  if (endIdx <= startIdx) return;

  ctx.beginPath();
  for (let i = startIdx; i <= endIdx; i++) {
    const wrapped = ((i % count) + count) % count;
    const x = points[wrapped * 2];
    const y = points[wrapped * 2 + 1];
    if (i === startIdx) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawTaperedComet(
  ctx: CanvasRenderingContext2D,
  contour: SampledContour,
  headNorm: number,
  tailLenNorm: number,
  intensity: number,
  palette: NeonPalette
) {
  if (intensity <= 0.01) return;
  const { points, count } = contour;
  const segments = 20;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Cola luminosa degradada del color del tema hacia blanco incandescente
  for (let s = 0; s < segments; s++) {
    const t0 = s / segments; // 0 = cola final, 1 = punta brillante
    const t1 = (s + 1) / segments;
    const segStart = headNorm - tailLenNorm * (1 - t0);
    const segEnd = headNorm - tailLenNorm * (1 - t1);

    const alpha = Math.pow(t1, 1.85) * intensity;
    if (alpha < 0.015) continue;

    const width = 1.1 + Math.pow(t1, 1.4) * 3.4;
    const isHotTip = t1 > 0.72;

    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.lineWidth = width;
    ctx.strokeStyle = isHotTip ? '#FFFFFF' : t1 > 0.4 ? palette.core : palette.mid;
    ctx.shadowColor = isHotTip ? '#FFFFFF' : palette.mid;
    ctx.shadowBlur = isHotTip ? 14 : 9;
    drawPartialContour(ctx, contour, segStart, segEnd);
    ctx.restore();
  }

  // Chispa blanca incandescente en la cabeza del cometa
  const headIdx = ((Math.round(headNorm * count) % count) + count) % count;
  const hx = points[headIdx * 2];
  const hy = points[headIdx * 2 + 1];

  ctx.save();
  ctx.globalAlpha = clamp01(intensity);
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = '#FFFFFF';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(hx, hy, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function getActivePalette(): NeonPalette {
  if (typeof document === 'undefined') return THEME_NEON_PALETTES.azul;
  const theme = document.documentElement.getAttribute('data-theme') || 'azul';
  return THEME_NEON_PALETTES[theme] || THEME_NEON_PALETTES.azul;
}

function hasStoredLoggedInSession(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    if (purgeSessionIfExpired()) return false;
    const savedRole = window.localStorage.getItem('coccole_active_user_role');
    if (
      savedRole &&
      savedRole.trim() !== '' &&
      savedRole !== 'null' &&
      savedRole !== 'undefined'
    ) {
      return true;
    }
    const sesionStr = window.localStorage.getItem('coccole_sesion');
    if (sesionStr) {
      const parsed = JSON.parse(sesionStr);
      if (parsed && (parsed.id || parsed.rol)) {
        return true;
      }
    }
    const winSes = (window as unknown as { sesionActual?: { id?: string; rol?: string } })
      .sesionActual;
    if (winSes && (winSes.id || winSes.rol)) {
      return true;
    }
  } catch {
    // Si falla la lectura de almacenamiento, asumir que no hay sesión activa
  }
  return false;
}

export const SplashIntro: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => !hasStoredLoggedInSession());
  const [exiting, setExiting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const exitingRef = useRef(false);

  useEffect(() => {
    if (!visible) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const HOLD_MS = prefersReduced ? 850 : 4450;
    const EXIT_MS = prefersReduced ? 260 : 540;

    let rafId = 0;
    let contours: SampledContour[] = [];
    try {
      contours = sampleContours();
    } catch {
      contours = [];
    }

    // Cargar máscara HD oficial (895x440) para el slogan "Placer sin culpa" y el destello final
    let sloganCanvas: HTMLCanvasElement | null = null;
    let fullTintedCanvas: HTMLCanvasElement | null = null;
    let maskLoaded = false;

    const maskImg = new Image();
    maskImg.crossOrigin = 'anonymous';
    maskImg.onload = () => {
      try {
        const pal = getActivePalette();

        // 1. Slogan ultra-HD ("Placer sin culpa" -> y >= 346 en el lienzo 895x440)
        const sc = document.createElement('canvas');
        sc.width = COCCOLE_LOGO_WIDTH;
        sc.height = COCCOLE_LOGO_HEIGHT;
        const sctx = sc.getContext('2d');
        if (sctx) {
          sctx.save();
          sctx.beginPath();
          sctx.rect(0, 346, COCCOLE_LOGO_WIDTH, COCCOLE_LOGO_HEIGHT - 346);
          sctx.clip();
          sctx.drawImage(maskImg, 0, 0, COCCOLE_LOGO_WIDTH, COCCOLE_LOGO_HEIGHT);
          sctx.globalCompositeOperation = 'source-in';
          sctx.fillStyle = pal.core;
          sctx.fillRect(0, 346, COCCOLE_LOGO_WIDTH, COCCOLE_LOGO_HEIGHT - 346);
          sctx.restore();
          sloganCanvas = sc;
        }

        // 2. Emblema completo tintado para el destello sutil de cristal al clímax
        const fc = document.createElement('canvas');
        fc.width = COCCOLE_LOGO_WIDTH;
        fc.height = COCCOLE_LOGO_HEIGHT;
        const fctx = fc.getContext('2d');
        if (fctx) {
          fctx.drawImage(maskImg, 0, 0, COCCOLE_LOGO_WIDTH, COCCOLE_LOGO_HEIGHT);
          fctx.globalCompositeOperation = 'source-in';
          const grad = fctx.createLinearGradient(0, 0, COCCOLE_LOGO_WIDTH, COCCOLE_LOGO_HEIGHT);
          grad.addColorStop(0, '#FFFFFF');
          grad.addColorStop(0.5, pal.core);
          grad.addColorStop(1, pal.mid);
          fctx.fillStyle = grad;
          fctx.fillRect(0, 0, COCCOLE_LOGO_WIDTH, COCCOLE_LOGO_HEIGHT);
          fullTintedCanvas = fc;
        }

        maskLoaded = true;
      } catch {
        maskLoaded = false;
      }
    };
    maskImg.src = '/logo-mask.png';

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 2, 3);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(vw * dpr));
      canvas.height = Math.max(1, Math.floor(vh * dpr));
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const startTime = performance.now();

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      const t = elapsed / 1000; // segundos
      const palette = getActivePalette();

      const dpr = Math.min(window.devicePixelRatio || 2, 3);
      const vw = canvas.width / dpr;
      const vh = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Fondo negro puro OLED
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, vw, vh);

      // Escala proporcional centrada para iPhone / Tablet / Desktop
      const targetLogoW = Math.min(vw * 0.82, 460);
      const scale = targetLogoW / COCCOLE_LOGO_WIDTH;
      const targetLogoH = COCCOLE_LOGO_HEIGHT * scale;

      // Escala sutil respirando con la coreografía
      const entranceScale = prefersReduced ? 1 : 0.94 + 0.06 * easeOutCubic(t / 1.0);
      const breatheScale = prefersReduced ? 1 : 1 + 0.012 * Math.sin(t * 1.45);
      const activeScale = scale * entranceScale * breatheScale;

      // Intensidades por acto (4.45s coreografiados como el video de referencia)
      let outlineAlpha = 1;
      let haloAlpha = 0.7;
      let sloganAlpha = 0;
      let sheenAlpha = 0;

      if (prefersReduced) {
        outlineAlpha = 0.95;
        haloAlpha = 0.65;
        sloganAlpha = 0.9;
      } else {
        // Acto 1 (0.0 - 1.35s): Aparición + dibujo láser progresivo
        // Acto 2 (1.35 - 2.65s): Primera órbita luminosa completa + brillo neón lleno
        // Acto 3 (2.65 - 3.18s): Respiración oscura dramática (como 00:05 del video)
        // Acto 4 (3.18 - 4.45s): Segunda ignición blanca incandescente + clímax brillante
        if (t < 1.35) {
          outlineAlpha = 0.35 + 0.65 * easeOutCubic(t / 1.1);
          haloAlpha = 0.12 + 0.65 * easeOutCubic(t / 1.3);
          sloganAlpha = easeOutCubic((t - 0.95) / 0.6) * 0.85;
        } else if (t < 2.65) {
          outlineAlpha = 0.96;
          haloAlpha = 0.78 + 0.14 * Math.sin((t - 1.35) * 3.5);
          sloganAlpha = 0.85 + 0.1 * Math.sin((t - 1.35) * 2.5);
        } else if (t < 3.18) {
          // Oscurecimiento elegante antes del segundo destello
          const dimP = easeInOutCubic((t - 2.65) / 0.45);
          outlineAlpha = 0.96 - 0.78 * dimP;
          haloAlpha = 0.82 - 0.72 * dimP;
          sloganAlpha = 0.88 - 0.72 * dimP;
        } else {
          // Segundo encendido incandescente + brillo final de máxima nitidez
          const igniteP = easeOutCubic((t - 3.18) / 0.65);
          outlineAlpha = 0.18 + 0.82 * igniteP;
          haloAlpha = 0.1 + 0.92 * igniteP;
          sloganAlpha = 0.16 + 0.84 * easeOutCubic((t - 3.35) / 0.55);
          sheenAlpha = Math.sin(clamp01((t - 3.55) / 0.85) * Math.PI) * 0.28;
        }
      }

      // Halo atmosférico radial detrás del logo (profundidad OLED real)
      const cx = vw * 0.5;
      const cy = vh * 0.5;
      const auraRadius = Math.max(targetLogoW, targetLogoH) * 0.78;
      const radial = ctx.createRadialGradient(cx, cy, auraRadius * 0.05, cx, cy, auraRadius);
      radial.addColorStop(0, `rgba(${palette.auraRgb}, ${(0.24 * haloAlpha).toFixed(3)})`);
      radial.addColorStop(0.45, `rgba(${palette.auraRgb}, ${(0.09 * haloAlpha).toFixed(3)})`);
      radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, vw, vh);

      // Transformar al sistema de coordenadas nativo 895x440 centrado
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(activeScale, activeScale);
      ctx.translate(-COCCOLE_LOGO_WIDTH / 2, -COCCOLE_LOGO_HEIGHT / 2);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // --- CAPA 1 y 2: CONTORNOS NEÓN MULTI-CAPA DE COCCOLE + FIT ---
      for (let i = 0; i < contours.length; i++) {
        const c = contours[i];

        // Progreso de dibujo en Acto 1 (0 -> 1 escalonado suavemente)
        const staggerStart = c.isFit ? 0.36 + (i - 10) * 0.09 : i * 0.045;
        const drawProgress = prefersReduced ? 1 : easeInOutCubic((t - staggerStart) / 0.85);
        if (drawProgress <= 0.005) continue;

        // 1A: Halo exterior ancho (efecto tubo de neón difuso)
        ctx.save();
        ctx.globalAlpha = clamp01(haloAlpha * 0.58);
        ctx.strokeStyle = palette.glow;
        ctx.lineWidth = 7.2;
        ctx.shadowColor = palette.mid;
        ctx.shadowBlur = 28;
        if (drawProgress >= 0.999) {
          ctx.stroke(c.path2D);
        } else {
          drawPartialContour(ctx, c, 0, drawProgress);
        }
        ctx.restore();

        // 1B: Brillo medio vibrante
        ctx.save();
        ctx.globalAlpha = clamp01(outlineAlpha * 0.88);
        ctx.strokeStyle = palette.mid;
        ctx.lineWidth = 3.2;
        ctx.shadowColor = palette.core;
        ctx.shadowBlur = 11;
        if (drawProgress >= 0.999) {
          ctx.stroke(c.path2D);
        } else {
          drawPartialContour(ctx, c, 0, drawProgress);
        }
        ctx.restore();

        // 1C: Filamento neón ultra-nítido (núcleo HD)
        ctx.save();
        ctx.globalAlpha = clamp01(outlineAlpha);
        ctx.strokeStyle = palette.core;
        ctx.lineWidth = 1.65;
        if (drawProgress >= 0.999) {
          ctx.stroke(c.path2D);
        } else {
          drawPartialContour(ctx, c, 0, drawProgress);
        }
        ctx.restore();

        // Punta láser blanca durante el trazado inicial (Acto 1)
        if (!prefersReduced && drawProgress > 0.02 && drawProgress < 0.99) {
          drawTaperedComet(ctx, c, drawProgress, 0.16, 1.0, palette);
        }
      }

      // --- CAPA 3: COMETAS BLANCOS INCANDESCENTES EN ÓRBITA (ACTOS 2 Y 4) ---
      if (!prefersReduced) {
        // Órbita 1 (1.22s - 2.68s)
        for (let i = 0; i < contours.length; i++) {
          const c = contours[i];
          const delay = i * 0.042;
          const p1 = (t - (1.22 + delay)) / 1.15;
          if (p1 > 0 && p1 < 1) {
            const easeP = easeInOutCubic(p1);
            const env = Math.sin(p1 * Math.PI);
            drawTaperedComet(ctx, c, easeP, 0.22, env, palette);
          }

          // Órbita 2 tras el respiro oscuro (3.12s - 4.30s)
          const p2 = (t - (3.12 + delay * 0.75)) / 0.95;
          if (p2 > 0 && p2 < 1) {
            const easeP2 = easeOutCubic(p2);
            const env2 = Math.sin(p2 * Math.PI);
            drawTaperedComet(ctx, c, (0.35 + easeP2 * 0.95) % 1, 0.26, env2 * 1.1, palette);
          }
        }
      }

      // --- CAPA 4: BRILLO SUTIL DE CRISTAL SOBRE EL LOGO EN CLÍMAX ---
      if (maskLoaded && fullTintedCanvas && sheenAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = clamp01(sheenAlpha);
        ctx.shadowColor = palette.core;
        ctx.shadowBlur = 18;
        ctx.drawImage(fullTintedCanvas, 0, 0);
        ctx.restore();
      }

      // --- CAPA 5: SLOGAN "PLACER SIN CULPA" ULTRA-HD CON RESPLANDOR NEÓN ---
      if (maskLoaded && sloganCanvas && sloganAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = clamp01(sloganAlpha * 0.92);
        ctx.shadowColor = palette.mid;
        ctx.shadowBlur = 14;
        ctx.drawImage(sloganCanvas, 0, 0);
        ctx.restore();

        // Segunda pasada nítida sin blur para legibilidad Retina perfecta
        ctx.save();
        ctx.globalAlpha = clamp01(sloganAlpha);
        ctx.drawImage(sloganCanvas, 0, 0);
        ctx.restore();
      }

      ctx.restore();
      ctx.restore();

      if (!exitingRef.current || elapsed < HOLD_MS + EXIT_MS + 100) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    const exitTimer = window.setTimeout(() => {
      exitingRef.current = true;
      setExiting(true);
    }, HOLD_MS);

    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, HOLD_MS + EXIT_MS);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  const handleSkip = () => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setExiting(true);
    window.setTimeout(() => setVisible(false), 320);
  };

  return (
    <div
      role="presentation"
      onClick={handleSkip}
      className={`coccole-splash-overlay fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden select-none touch-none ${
        exiting ? 'coccole-splash-exiting' : ''
      }`}
    >
      <canvas
        ref={canvasRef}
        aria-label="Coccole Fit"
        className="coccole-splash-canvas block w-full h-full"
      />
    </div>
  );
};

export default SplashIntro;
