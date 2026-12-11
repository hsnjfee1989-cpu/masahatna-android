import { isNative, nativeBioAvailable, nativeBioVerify } from './native.js';
// قفل التطبيق: رمز 6 أرقام (محفوظ مشفّر بالهاش عالتلفون) + البصمة/الوجه عن طريق WebAuthn
const KEY = 'mz-lock';
const enc = new TextEncoder();
const b64 = (a) => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };

export const lockCfg = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
const saveCfg = (c) => { try { if (c) localStorage.setItem(KEY, JSON.stringify(c)); else localStorage.removeItem(KEY); } catch {} };
export const lockOn = () => !!(lockCfg() && lockCfg().on);

async function hashPin(pin, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: unb64(salt), iterations: 120000, hash: 'SHA-256' }, base, 256));
}
export async function setLockPin(pin) {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  const c = lockCfg() || {};
  saveCfg({ ...c, on: true, salt, hash: await hashPin(pin, salt), fails: 0 });
}
export async function checkLockPin(pin) {
  const c = lockCfg(); if (!c) return true;
  const ok = (await hashPin(pin, c.salt)) === c.hash;
  saveCfg({ ...c, fails: ok ? 0 : (c.fails || 0) + 1 });
  return ok;
}
export const lockFails = () => (lockCfg() || {}).fails || 0;
export const lockOff = () => saveCfg(null);

export async function bioAvailable() {
  if (isNative()) return nativeBioAvailable();
  try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { return false; }
}
export async function bioEnroll() {
  if (isNative()) { await nativeBioVerify(); saveCfg({ ...(lockCfg() || {}), bio: 'native' }); return; }
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)),
    rp: { name: 'Masahatna', id: location.hostname },
    user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'masahatna', displayName: 'Masahatna' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
    timeout: 60000
  } });
  if (!cred) throw new Error('bio_failed');
  saveCfg({ ...(lockCfg() || {}), bio: b64(cred.rawId) });
}
export const bioOn = () => !!(lockCfg() && lockCfg().bio);
export const bioOff = () => { const c = lockCfg(); if (c) { delete c.bio; saveCfg(c); } };
export async function bioUnlock() {
  const c = lockCfg(); if (!c || !c.bio) return false;
  if (isNative()) return nativeBioVerify();
  const r = await navigator.credentials.get({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)),
    rpId: location.hostname,
    allowCredentials: [{ type: 'public-key', id: unb64(c.bio), transports: ['internal'] }],
    userVerification: 'required', timeout: 60000
  } });
  return !!r;
}
