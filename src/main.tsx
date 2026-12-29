import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary';
import GlobalFeedbackHost from './components/GlobalFeedbackHost';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SplashIntro } from './components/SplashIntro';
import './index.css';
import {
  applyThemeToDocument,
  getSavedColorTheme,
  getSavedDarkModePreference,
  resolveEffectiveDarkMode
} from './utils/theme';
import './lib/realtimeProductivityModule';
import './lib/realtimeSalesModule';
import './lib/realtimeInventoryModule';

applyThemeToDocument(
  getSavedColorTheme(),
  resolveEffectiveDarkMode(getSavedDarkModePreference())
);

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        registrations.forEach((reg) => {
          void reg.unregister();
        });
      })
      .catch(() => {});
  } else {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        registrations.forEach((reg) => {
          void reg.update();
        });
      })
      .catch(() => {});
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary moduleName="Coccole Fit POS">
      <SplashIntro />
      <OfflineIndicator />
      <App />
      <GlobalFeedbackHost />
    </ErrorBoundary>
  </StrictMode>,
);
