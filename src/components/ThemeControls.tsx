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

  const handleCycleDarkMode = () => {
    const next: DarkModePreference =
      darkModePreference === 'auto'
        ? 'dark'
        : darkModePreference === 'dark'
          ? 'light'
          : 'auto';
    onChangeDarkModePreference(next);
  };

  const darkModeTitle =
    darkModePreference === 'auto'
      ? `Modo Dark Automático (${effectiveDark ? 'Oscuro activo' : 'Claro activo'} · clic para forzar Oscuro)`
      : darkModePreference === 'dark'
        ? 'Modo Dark activado manualmente (clic para Claro)'
        : 'Modo Claro activado manualmente (clic para Automático)';

  return (
    <div ref={containerRef} className="relative flex items-center gap-1 sm:gap-1.5 shrink-0">
      {/* Botón Selector de Tema de Color */}
      <button
        type="button"
        onClick={() => setMenuOpen(prev => !prev)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        aria-label={`Cambiar tema de color (actual: ${activeThemeMeta.label})`}
        title={`Tema de color: ${activeThemeMeta.label}`}
        className="relative p-1.5 bg-white hover:bg-slate-50 border border-[#E2E8F0] rounded-lg transition-all flex items-center justify-center cursor-pointer text-slate-600"
      >
        <Palette className="w-3.5 h-3.5 sm:w-4 sm:h-4" style={{ color: activeThemeMeta.primary }} />
        <span
          className="w-2 h-2 rounded-full absolute -top-0.5 -right-0.5 ring-1 ring-white"
          style={{ backgroundColor: activeThemeMeta.primary }}
        />
      </button>

      {/* Botón Modo Dark (Automático por defecto) */}
      <button
        type="button"
        onClick={handleCycleDarkMode}
        aria-label={darkModeTitle}
        title={darkModeTitle}
        className={`relative p-1.5 rounded-lg border transition-all flex items-center justify-center cursor-pointer ${
          darkModePreference === 'auto'
            ? 'bg-[#EBF5FB] text-[#4B9CD3] border-[#AED6F1]'
            : darkModePreference === 'dark'
              ? 'bg-slate-800 text-amber-300 border-slate-700'
              : 'bg-white text-amber-500 border-[#E2E8F0] hover:bg-slate-50'
        }`}
      >
        {darkModePreference === 'auto' ? (
          <>
            <SunMoon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="text-[7px] font-black leading-none absolute -bottom-0.5 -right-0.5 px-1 py-0.5 rounded bg-[#4B9CD3] text-white">
              A
            </span>
          </>
        ) : darkModePreference === 'dark' ? (
          <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        ) : (
          <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        )}
      </button>

      {/* Menú desplegable de Temas de Color y Modo Dark */}
      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-60 bg-white border border-[#E2E8F0] rounded-xl shadow-lg p-3 z-50 space-y-3"
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                Color del Tema
              </span>
              <span className="text-[10px] font-semibold text-slate-400">
                Fondo blanco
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
