import { COLOMBIA_TIMEZONE, getColombiaDateString } from './dateColombia';

export const SESSION_STORAGE_KEY = 'coccole_sesion';
export const SESSION_ROLE_KEY = 'coccole_active_user_role';
export const SESSION_DATE_KEY = 'coccole_session_date';
export const MIDNIGHT_LOGOUT_NOTICE_KEY = 'coccole_midnight_logout_notice';

/**
 * Obtiene la fecha operativa actual (YYYY-MM-DD) en hora oficial de Colombia (America/Bogota).
 */
export function getCurrentSessionDayKey(now?: Date): string {
  return getColombiaDateString(now);
}

/**
 * Calcula los milisegundos exactos restantes hasta las 12:00 a. m. (00:00:00)
 * del día siguiente en hora de Colombia (America/Bogota).
 */
export function getMsUntilNextMidnight(now: Date = new Date()): number {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: COLOMBIA_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    const parts = formatter.formatToParts(now);
    const pick = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find(p => p.type === type)?.value || '0');

    const rawHour = pick('hour');
    const hour = rawHour === 24 ? 0 : rawHour;
    const minute = pick('minute');
    const second = pick('second');
    const ms = now.getMilliseconds();

    const elapsedSeconds = hour * 3600 + minute * 60 + second;
    const remainingMs = (86400 - elapsedSeconds) * 1000 - ms + 300;
    return Math.max(1000, remainingMs);
  } catch {
    const next = new Date(now);
    next.setHours(24, 0, 0, 300);
    return Math.max(1000, next.getTime() - now.getTime());
  }
}

/**
 * Registra el día actual en el almacenamiento local cuando se inicia sesión
 * para garantizar que la sesión caduque exactamente a las 12:00 a. m.
 */
export function markSessionDateForToday(): string {
  const today = getCurrentSessionDayKey();
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SESSION_DATE_KEY, today);
      window.sessionStorage?.removeItem(MIDNIGHT_LOGOUT_NOTICE_KEY);
    }
  } catch {
    // Ignorar errores de almacenamiento privado
  }
  return today;
}

/**
 * Limpia todas las claves locales y en memoria asociadas a la sesión activa.
 */
export function clearStoredSessionKeys(): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage?.removeItem(SESSION_STORAGE_KEY);
      window.localStorage?.removeItem(SESSION_ROLE_KEY);
      window.localStorage?.removeItem(SESSION_DATE_KEY);
      (window as unknown as { sesionActual?: { rol: null; nombre: null } }).sesionActual = {
        rol: null,
        nombre: null
      };
    }
  } catch {
    // Ignorar errores de almacenamiento
  }
}

/**
 * Verifica si existe una sesión guardada de un día anterior (antes de las 12:00 a. m. de hoy).
 * Si la sesión ya venció, la limpia inmediatamente y retorna `true`.
 * Si la sesión existía antes de activar esta regla (sin fecha guardada), la asocia al día de hoy
 * para que venza en la próxima medianoche.
 */
export function purgeSessionIfExpired(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;

    const savedRole = window.localStorage.getItem(SESSION_ROLE_KEY);
    const savedSessionRaw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    const hasAnySession = Boolean(
      (savedRole && savedRole.trim() !== '' && savedRole !== 'null' && savedRole !== 'undefined') ||
      savedSessionRaw
    );

    if (!hasAnySession) return false;

    const today = getCurrentSessionDayKey();
    let storedDate = window.localStorage.getItem(SESSION_DATE_KEY);

    if (!storedDate && savedSessionRaw) {
      try {
        const parsed = JSON.parse(savedSessionRaw);
        if (parsed && typeof parsed.sessionDate === 'string' && parsed.sessionDate.trim()) {
          storedDate = parsed.sessionDate.trim();
        }
      } catch {
        // Ignorar JSON inválido
      }
    }

    if (!storedDate) {
      // Migración suave para sesiones previas: fijar fecha de hoy para vencer a las 12:00 a. m.
      window.localStorage.setItem(SESSION_DATE_KEY, today);
      return false;
    }

    if (storedDate !== today) {
      clearStoredSessionKeys();
      try {
        window.sessionStorage?.setItem(
          MIDNIGHT_LOGOUT_NOTICE_KEY,
          'Tu sesión se cerró automáticamente a las 12:00 a. m. Vuelve a ingresar para continuar.'
        );
      } catch {
        // Ignorar errores de sessionStorage
      }
      return true;
    }
  } catch {
    // Ignorar errores de lectura
  }
  return false;
}

/**
 * Consume (lee y limpia) un aviso pendiente de cierre automático a medianoche para mostrarlo en el Login.
 */
export function consumeMidnightLogoutNotice(): string {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return '';
    const msg = window.sessionStorage.getItem(MIDNIGHT_LOGOUT_NOTICE_KEY) || '';
    if (msg) {
      window.sessionStorage.removeItem(MIDNIGHT_LOGOUT_NOTICE_KEY);
    }
    return msg;
  } catch {
    return '';
  }
}
