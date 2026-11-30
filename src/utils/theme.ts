export type ColorThemeId = 'azul' | 'magenta' | 'morado' | 'fucsia' | 'lila';
export type DarkModePreference = 'auto' | 'light' | 'dark';

export interface ColorThemeOption {
  id: ColorThemeId;
  label: string;
  primary: string;
  soft: string;
  border: string;
}

export const COLOR_THEMES: ColorThemeOption[] = [
  {
    id: 'magenta',
    label: 'Magenta',
    primary: '#C2185B',
    soft: '#FCE4EC',
    border: '#F48FB1'
  },
  {
    id: 'morado',
    label: 'Morado',
    primary: '#7C3AED',
    soft: '#F3E8FF',
    border: '#C4B5FD'
  },
  {
    id: 'fucsia',
    label: 'Fucsia',
    primary: '#D946EF',
    soft: '#FAE8FF',
    border: '#F0ABFC'
  },
  {
    id: 'lila',
    label: 'Lila',
    primary: '#9B72CF',
    soft: '#F5F0FF',
    border: '#D8C4F5'
  },
  {
    id: 'azul',
    label: 'Azul Original',
    primary: '#4B9CD3',
    soft: '#EBF5FB',
    border: '#AED6F1'
  }
];

const COLOR_THEME_STORAGE_KEY = 'coccole_color_theme';
const DARK_MODE_STORAGE_KEY = 'coccole_dark_mode';

const VALID_COLOR_THEMES = new Set<ColorThemeId>(['azul', 'magenta', 'morado', 'fucsia', 'lila']);
const VALID_DARK_MODES = new Set<DarkModePreference>(['auto', 'light', 'dark']);

export function getSavedColorTheme(): ColorThemeId {
  try {
    if (typeof window === 'undefined') return 'azul';
    const saved = localStorage.getItem(COLOR_THEME_STORAGE_KEY) as ColorThemeId | null;
    if (saved && VALID_COLOR_THEMES.has(saved)) return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'azul';
}

export function saveColorTheme(theme: ColorThemeId): void {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(COLOR_THEME_STORAGE_KEY, theme);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getSavedDarkModePreference(): DarkModePreference {
  try {
    if (typeof window === 'undefined') return 'auto';
    const saved = localStorage.getItem(DARK_MODE_STORAGE_KEY) as DarkModePreference | null;
    if (saved && VALID_DARK_MODES.has(saved)) return saved;
  } catch {
    // Ignore storage access errors
  }
  // Predeterminado: Modo Dark Automático
  return 'auto';
}

export function saveDarkModePreference(pref: DarkModePreference): void {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(DARK_MODE_STORAGE_KEY, pref);
    }
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Determina si es horario nocturno (6:00 PM a 5:59 AM hora Colombia)
 * para activar el modo oscuro automáticamente además de respetar el sistema.
 */
export function isAutomaticNightTime(): boolean {
  try {
    const hourStr = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Bogota',
      hour: 'numeric',
      hour12: false
    }).format(new Date());
    const hour = Number(hourStr);
    if (!Number.isNaN(hour)) {
      return hour >= 18 || hour < 6;
    }
  } catch {
    // Fallback a hora local del dispositivo
  }
  const localHour = new Date().getHours();
  return localHour >= 18 || localHour < 6;
}

export function isSystemDarkPreferred(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolveEffectiveDarkMode(pref: DarkModePreference): boolean {
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  // Modo Automático: se activa si el sistema está en modo oscuro O es de noche (6 PM - 6 AM)
  return isSystemDarkPreferred() || isAutomaticNightTime();
}

export function applyThemeToDocument(colorTheme: ColorThemeId, isDark: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', colorTheme);
  root.classList.toggle('dark', isDark);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    if (isDark) {
      metaTheme.setAttribute('content', '#0F111A');
    } else {
      const option = COLOR_THEMES.find(t => t.id === colorTheme);
      metaTheme.setAttribute('content', option?.primary || '#4B9CD3');
    }
  }
}
