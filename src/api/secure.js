// غلاف فوق الـ API: بيشفّر قبل ما يبعت وبيفك بعد ما يستلم، فباقي التطبيق بيشوف نص عادي
import { makeE2E, isEnc } from '../lib/e2e.js';
import { t } from '../i18n/index.js';

export function withE2E(base) {
  const E = makeE2E();
  let state = 'off';
  const imgCache = new Map();

  async function openMsg(m) {
    if (!m || m.deleted || !isEnc(m.body)) return m;
    const r = await E.open(base, m.body, m.sender).catch(() => null);
    if (!r) return { ...m, body: m.kind === 'image' ? '' : t('🔒 رسالة مشفّرة ما فينا نفتحها على هالتلفون'), locked: true, e2e: true };
    if (m.kind !== 'image') return { ...m, body: r.text, e2e: true };
    if (imgCache.has(m.id)) return { ...m, body: imgCache.get(m.id), e2e: true };
    try {
      const { u } = JSON.parse(r.text);
      const buf = await (await fetch(u)).arrayBuffer();
      const url = URL.createObjectURL(new Blob([await E.openBytes(r.key, buf)], { type: 'image/jpeg' }));
      imgCache.set(m.id, url); return { ...m, body: url, e2e: true };
    } catch { return { ...m, body: '', locked: true, e2e: true }; }
  }
  const openAll = (rows) => Promise.all((rows || []).map(openMsg));

  return {
    ...base,
    e2e: E,
    e2eState: () => state,
    async load() {
      const d = await base.load();
      try { state = await E.init(base, d); } catch (e) { console.error(e); state = 'off'; }
      return { ...d, e2e: state };
    },
    e2eSetup() { if (!this._sp) this._sp = E.setup(base).then((c) => { state = 'ready'; return c; }).finally(() => { setTimeout(() => { this._sp = null; }, 0); }); return this._sp; },
    async e2eFresh() { const c = await E.fresh(base); state = 'ready'; return c; },
    async e2eRestore(code) { await E.restore(base, code); state = 'ready'; return true; },
    async deleteAccount() { const id = E.S.uid; await base.deleteAccount(); try { if (id) localStorage.removeItem('mz-e2e-' + id); } catch {} },
    async messages(limit) { return openAll(await base.messages(limit)); },
    async send(x) {
      if (x.kind === 'text' && state === 'ready') {
        const body = await E.lock(base, x.body);
        if (body) { const m = await base.send({ ...x, body }); return m && { ...m, body: x.body, e2e: true }; }
      }
      return base.send(x);
    },
    // الصور: الملف نفسه بيتشفّر قبل الرفع، والرابط كمان جوّا الرسالة المشفّرة
    async sendImage(blob) {
      if (state === 'ready' && E.canEncrypt()) {
        const bytes = await E.lockBytes(base, new Uint8Array(await blob.arrayBuffer()));
        if (bytes) {
          const u = await base.upload(new Blob([bytes], { type: 'image/jpeg' }));
          const body = await E.lock(base, JSON.stringify({ u }));
          const m = await base.send({ kind: 'image', body });
          const url = URL.createObjectURL(blob); if (m) imgCache.set(m.id, url);
          return m && { ...m, body: url, e2e: true };
        }
      }
      const url = await base.upload(blob);
      return base.send({ kind: 'image', body: url });
    },
    async sendCard(title, body, pay, at) {
      const b = state === 'ready' ? (await E.lock(base, body)) || body : body;
      return base.sendCard(title, b, pay, at);
    },
    async myCards() {
      const rows = await base.myCards();
      return Promise.all((rows || []).map(async (c) => (isEnc(c.body) ? { ...c, body: ((await E.open(base, c.body, E.S.uid).catch(() => null)) || {}).text || '🔒' } : c)));
    },
    subscribe(h) {
      return base.subscribe({ ...h, message: h.message && ((m) => openMsg(m).then(h.message)) });
    }
  };
}
