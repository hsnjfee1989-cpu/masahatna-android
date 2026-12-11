// التشفير من طرف لطرف: كل حساب إلو مفتاحين (عام وخاص). الخاص بيضل عالتلفون،
// والسيرفر بيشوف بس المفتاح العام ونسخة احتياطية مقفولة بكود الاسترجاع (الكود ما بيطلع من التلفون).
// مفتاح الرسايل = ECDH(خاصّي، عام الشريك) → AES-GCM 256، فحتى الأدمن ما بيقدر يقرا.
const subtle = () => (globalThis.crypto && crypto.subtle) || null;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (buf) => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, '0')).join('');
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const EC = { name: 'ECDH', namedCurve: 'P-256' };

export const supported = () => !!(subtle() && globalThis.localStorage);
export const isEnc = (s) => typeof s === 'string' && s.startsWith('e1.');

// كود الاسترجاع: 24 حرف/رقم (120 بت)، مقسوم 6 مجموعات
export function newCode() {
  const r = crypto.getRandomValues(new Uint8Array(24));
  const s = [...r].map((x) => ALPH[x % 32]).join('');
  return s.match(/.{4}/g).join('-');
}
export const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0').replace(/I/g, '1');

async function codeKey(code, uid) {
  const base = await subtle().importKey('raw', enc.encode(normCode(code)), 'PBKDF2', false, ['deriveKey']);
  return subtle().deriveKey({ name: 'PBKDF2', salt: enc.encode('mz-e2e:' + uid), iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(key, bytes) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle().encrypt({ name: 'AES-GCM', iv }, key, bytes);
  return { iv, ct: new Uint8Array(ct) };
}

export function makeE2E() {
  const S = { uid: null, pid: null, mine: {}, cur: null, code: null, theirs: {}, pcur: null, derived: new Map(), rowsAt: 0, imgs: new Map() };
  const lsKey = () => 'mz-e2e-' + S.uid;
  const readLocal = () => { try { return JSON.parse(localStorage.getItem(lsKey())) || null; } catch { return null; } };
  const writeLocal = (o) => { try { localStorage.setItem(lsKey(), JSON.stringify(o)); } catch {} };

  async function importLocal() {
    S.mine = {}; S.cur = null; S.code = null; S.derived.clear();
    const o = readLocal(); if (!o || !o.keys) return;
    for (const [kid, jwk] of Object.entries(o.keys)) {
      try { S.mine[kid] = await subtle().importKey('jwk', jwk, EC, false, ['deriveKey']); } catch {}
    }
    S.cur = o.cur && S.mine[o.cur] ? o.cur : Object.keys(S.mine).pop() || null;
    S.code = o.code || null;
  }
  async function loadRows(api, force) {
    if (!force && Date.now() - S.rowsAt < 60000) return S.rows || [];
    const rows = await api.e2eKeys().catch(() => null); if (!rows) return S.rows || [];
    S.rows = rows; S.rowsAt = Date.now();
    const theirs = rows.filter((r) => r.user_id === S.pid).sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
    for (const r of theirs) if (!S.theirs[r.kid]) { try { S.theirs[r.kid] = await subtle().importKey('jwk', r.pub, EC, false, []); } catch {} }
    S.pcur = theirs.length ? theirs[theirs.length - 1].kid : null;
    return rows;
  }
  async function shared(myKid, theirKid) {
    const k = myKid + ':' + theirKid; if (S.derived.has(k)) return S.derived.get(k);
    const priv = S.mine[myKid], pub = S.theirs[theirKid]; if (!priv || !pub) return null;
    const key = await subtle().deriveKey({ name: 'ECDH', public: pub }, priv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    S.derived.set(k, key); return key;
  }
  async function makeKey(api) {
    const pair = await subtle().generateKey(EC, true, ['deriveKey']);
    const priv = await subtle().exportKey('jwk', pair.privateKey), pub = await subtle().exportKey('jwk', pair.publicKey);
    const kid = hex(8), code = S.code || newCode();
    const ck = await codeKey(code, S.uid);
    const { iv, ct } = await seal(ck, enc.encode(JSON.stringify({ kid, jwk: priv })));
    await api.e2eSave(kid, { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y }, b64(iv) + '.' + b64(ct));
    const o = readLocal() || { keys: {} }; o.keys = { ...(o.keys || {}), [kid]: priv }; o.cur = kid; o.code = code; writeLocal(o);
    await importLocal(); S.rowsAt = 0;
    return code;
  }

  const E = {
    S,
    // الحالة: ready / setup (أول مرة) / restore (في مفتاح عالسيرفر بس مش عهالتلفون) / off
    async init(api, d) {
      if (!supported() || !d || !d.me) return 'off';
      const changed = S.uid !== d.me.id; S.uid = d.me.id; S.pid = d.partner ? d.partner.id : null;
      if (changed) { S.theirs = {}; S.pcur = null; S.rowsAt = 0; S.imgs.clear(); await importLocal(); }
      const rows = await loadRows(api, changed);
      const mineRows = rows.filter((r) => r.user_id === S.uid);
      if (S.cur && mineRows.some((r) => r.kid === S.cur)) return 'ready';
      if (S.cur && !mineRows.length && S.rows) {
        // المفتاح محلي بس ما انرفع (انقطع النت مثلاً): منرفعه كمان مرة
        return 'setup';
      }
      return mineRows.length ? 'restore' : 'setup';
    },
    setup: (api) => makeKey(api),
    async fresh(api) { S.code = null; const o = readLocal() || { keys: {} }; delete o.code; writeLocal(o); return makeKey(api); },
    async restore(api, code) {
      const rows = (await loadRows(api, true)).filter((r) => r.user_id === S.uid && r.backup);
      const ck = await codeKey(code, S.uid); const got = {}; let last = null;
      for (const r of rows.sort((a, b) => (a.created_at < b.created_at ? -1 : 1))) {
        try { const [iv, ct] = r.backup.split('.'); const pt = await subtle().decrypt({ name: 'AES-GCM', iv: unb64(iv) }, ck, unb64(ct)); const j = JSON.parse(dec.decode(pt)); got[j.kid] = j.jwk; last = j.kid; } catch {}
      }
      if (!last) throw new Error('bad_recovery');
      const o = readLocal() || { keys: {} }; o.keys = { ...(o.keys || {}), ...got }; o.cur = last; o.code = normCode(code).match(/.{1,4}/g).join('-'); writeLocal(o);
      await importLocal(); return true;
    },
    code: () => S.code,
    canEncrypt: () => !!(S.cur && S.pcur && S.theirs[S.pcur]),
    async lock(api, text) {
      if (!E.canEncrypt()) { await loadRows(api, true); if (!E.canEncrypt()) return null; }
      const key = await shared(S.cur, S.pcur); if (!key) return null;
      const { iv, ct } = await seal(key, enc.encode(text));
      return `e1.${S.cur}.${S.pcur}.${b64(iv)}.${b64(ct)}`;
    },
    async lockBytes(api, bytes) {
      if (!E.canEncrypt()) return null;
      const key = await shared(S.cur, S.pcur); const { iv, ct } = await seal(key, bytes);
      const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out;
    },
    // فك رسالة: m.sender بيحدد مين أنا بالرسالة
    async open(api, s, sender) {
      const p = s.split('.'); if (p.length !== 5) return null;
      const [, ks, kr, iv, ct] = p; const mineSent = sender === S.uid;
      const myKid = mineSent ? ks : kr, theirKid = mineSent ? kr : ks;
      if (!S.mine[myKid]) return null;
      if (!S.theirs[theirKid]) { await loadRows(api, true); if (!S.theirs[theirKid]) return null; }
      const key = await shared(myKid, theirKid);
      try { return { text: dec.decode(await subtle().decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct))), key }; } catch { return null; }
    },
    async openBytes(key, buf) {
      const a = new Uint8Array(buf);
      return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: a.subarray(0, 12) }, key, a.subarray(12)));
    }
  };
  return E;
}
