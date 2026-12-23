const isElectronRuntime =
  typeof navigator !== 'undefined' &&
  navigator.userAgent.toLowerCase().includes('electron');

/**
 * Controls whether the web Landing + Sign Up / Login flow is shown.
 * Automatically disabled inside Electron, or when `VITE_OFFLINE_DESKTOP=true`
 * is set in env for offline desktop builds.
 */
export const ENABLE_WEB_AUTH_LANDING =
  !isElectronRuntime && import.meta.env.VITE_OFFLINE_DESKTOP !== 'true';
