// Stable builds default to stable updates; Beta builds subscribe to Beta updates.
const KEY = 'taxfold.beta_updates';
const DEFAULT_BETA = /-[0-9A-Za-z]/.test(import.meta.env.VITE_APP_VERSION || '');

export function betaUpdatesEnabled(): boolean {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === null ? DEFAULT_BETA : saved === '1';
  } catch { return DEFAULT_BETA; }
}

export function setBetaUpdatesEnabled(on: boolean): void {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* Keep the build default if storage is unavailable. */ }
}
