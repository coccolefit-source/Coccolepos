import React, { useState, useRef, useEffect } from 'react';
import { Palette, Sun, Moon, SunMoon, Check } from 'lucide-react';
import {
  COLOR_THEMES,
  ColorThemeId,
  DarkModePreference
} from '../utils/theme';

interface ThemeControlsProps {
  colorTheme: ColorThemeId;
  onSelectColorTheme: (theme: ColorThemeId) => void;
  darkModePreference: DarkModePreference;
  effectiveDark: boolean;
  onChangeDarkModePreference: (pref: DarkModePreference) => void;
}

export const ThemeControls: React.FC<ThemeControlsProps> = ({
  colorTheme,
  onSelectColorTheme,
  darkModePreference,
  effectiveDark,
  onChangeDarkModePreference
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeThemeMeta =
    COLOR_THEMES.find(t => t.id === colorTheme) || COLOR_THEMES[COLOR_THEMES.length - 1];

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const handleToggleDarkMode = () => {
    onChangeDarkModePreference(effectiveDark ? 'light' : 'dark');
  };

  const darkToggleLabel =
    darkModePreference === 'auto'
      ? `Modo ${effectiveDark ? 'Oscuro' : 'Claro'} (Automático) · clic para cambiar`
      : effectiveDark
        ? 'Cambiar a modo claro'
        : 'Cambiar a modo oscuro';

  return (
    <div ref={containerRef} className="relative flex items-center gap-1 sm:gap-1.5 shrink-0">
      {/* Botón Selector de Tema de Color (icono minimalista) */}
      <button
        type="button"
        onClick={() => setMenuOpen(prev => !prev)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-label={`Cambiar tema de color (actual: ${activeThemeMeta.label})`}
        title={`Tema de color: ${activeThemeMeta.label}`}
        className="p-2 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 active:scale-95 transition-all flex items-center justify-center cursor-pointer"
      >
        <Palette className="w-[19px] h-[19px] stroke-[1.6]" />
      </button>

      {/* Botón Modo Claro / Oscuro (icono minimalista) */}
      <button
        type="button"
        role="switch"
        aria-checked={effectiveDark}
        aria-label={darkToggleLabel}
        title={darkToggleLabel}
        onClick={handleToggleDarkMode}
        className="p-2 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 active:scale-95 transition-all flex items-center justify-center cursor-pointer"
      >
        {effectiveDark ? (
          <Moon className="w-[19px] h-[19px] stroke-[1.6]" />
        ) : (
          <Sun className="w-[19px] h-[19px] stroke-[1.6]" />
        )}
      </button>

      {/* Menú desplegable de Temas de Color y Modo Dark */}
      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2.5 w-60 bg-white border border-slate-200/80 rounded-2xl shadow-[0_12px_32px_rgba(15,23,42,0.12)] p-3.5 z-50 space-y-3"
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-slate-500">
                Color del tema
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                Fondo claro
              </span>
            </div>

            <div className="space-y-1">
              {COLOR_THEMES.map(theme => {
                const isSelected = theme.id === colorTheme;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => {
                      onSelectColorTheme(theme.id);
                      setMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-[#EBF5FB] border-[#AED6F1] text-[#2C3E50]'
                        : 'border-transparent hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className="w-4 h-4 rounded-full shrink-0 border border-black/10 shadow-2xs"
                        style={{ backgroundColor: theme.primary }}
                      />
                      <span>{theme.label}</span>
                    </span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 shrink-0" style={{ color: theme.primary }} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-2.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                Modo Oscuro
              </span>
              <span className="text-[10px] font-bold text-[#4B9CD3]">
                {darkModePreference === 'auto'
                  ? effectiveDark
                    ? 'Auto · Noche/OS'
                    : 'Auto · Día'
                  : darkModePreference === 'dark'
                    ? 'Oscuro'
                    : 'Claro'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
              {(
                [
                  { id: 'auto', label: 'Auto', icon: SunMoon },
                  { id: 'light', label: 'Claro', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon }
                ] as const
              ).map(opt => {
                const Icon = opt.icon;
                const active = darkModePreference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeDarkModePreference(opt.id)}
                    className={`flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#4B9CD3] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
