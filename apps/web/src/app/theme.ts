const KEY = 'taxfold_theme';

export function applyTheme(dark: boolean): void {
  document.documentElement.classList.toggle('dark', dark);
  try { localStorage.setItem(KEY, dark ? 'dark' : 'light'); } catch { /* Theme still works when storage is unavailable. */ }
}

export function restoreTheme(): void {
  try { document.documentElement.classList.toggle('dark', localStorage.getItem(KEY) === 'dark'); } catch { /* Keep the default theme. */ }
}
