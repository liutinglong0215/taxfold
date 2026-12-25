// "Remember account" and "remember password" on the sign-in page.
// The password is scrambled with a key that is kept next to it, which stops casual reading only.
// It does not protect against someone who can open this browser profile's storage.
const EMAIL_KEY = 'dl_remember_email';
const PASSWORD_KEY = 'dl_remember_pass';
const KEY_KEY = 'dl_remember_key';

const enc = new TextEncoder();
const dec = new TextDecoder();

async function key(): Promise<CryptoKey> {
  let raw = localStorage.getItem(KEY_KEY);
  if (!raw) {
    raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
    localStorage.setItem(KEY_KEY, raw);
  }
  const bytes = Uint8Array.from(atob(raw), c => c.charCodeAt(0));
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export function loadRememberedEmail(): string {
  return localStorage.getItem(EMAIL_KEY) || '';
}

export async function loadRememberedPassword(): Promise<string> {
  const saved = localStorage.getItem(PASSWORD_KEY);
  if (!saved) return '';
  try {
    const [iv, data] = saved.split('.').map(part => Uint8Array.from(atob(part), c => c.charCodeAt(0)));
    return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await key(), data));
  } catch {
    return '';
  }
}

export async function saveRemembered(email: string, password: string | null): Promise<void> {
  if (email) localStorage.setItem(EMAIL_KEY, email);
  else localStorage.removeItem(EMAIL_KEY);
  if (!password) {
    localStorage.removeItem(PASSWORD_KEY);
    return;
  }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(), enc.encode(password)));
  const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
  localStorage.setItem(PASSWORD_KEY, `${b64(iv)}.${b64(data)}`);
}
