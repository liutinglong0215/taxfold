// Beta updates are opt-in; read directly by update queries and the About page toggle.  
const KEY = 'taxfold.beta_updates';  
  
export function betaUpdatesEnabled(): boolean {  
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }  
}  
  
export function setBetaUpdatesEnabled(on: boolean): void {  
  try {  
    if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY);  
  } catch {}  
}  
