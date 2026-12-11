import React, { useEffect, useState } from 'react';
import { niceError } from '../api/common.js';
import { ICON } from '../lib/catalog.js';
import { t } from '../i18n/index.js';

export default function Link({ api, data, onDone }) {
  const [couple, setCouple] = useState(data.couple);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => { if (!couple) { try { setCouple(await api.createCouple()); } catch (e) { setErr(niceError(e)); } } })();
  }, []); // eslint-disable-line

  // لما ينضم الشريك بكودي، منكمّل لحالنا
  useEffect(() => {
    if (!couple) return;
    const off = api.watchJoin(couple.id, (c) => { if (c && c.user_b) onDone(); });
    const t = setInterval(() => onDone().catch(() => {}), 6000);
    return () => { off(); clearInterval(t); };
  }, [couple?.id]); // eslint-disable-line

  const join = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await api.joinCouple(code); await onDone(); } catch (x) { setErr(niceError(x)); }
    setBusy(false);
  };
  const link = typeof location !== 'undefined' ? location.origin : '';
  const share = t('حمّلت تطبيق «مساحتنا» إلنا التنين. فوت عالرابط وسجّل وحط كودي: {c}', { c: couple?.code || '' }) + '\n' + link;
  const logout = async () => { await api.logout(); location.reload(); };

  return (
    <div className="center">
      <img src={ICON.logo} alt="" style={{ width: 90, height: 90, margin: '0 auto' }} />
      <div style={{ textAlign: 'center' }}>
        <div className="ttl" style={{ fontSize: 24 }}>{t('أهلا {n}', { n: data.me.name })}</div>
        <div className="mut">{t('خطوة أخيرة: اربط حسابك مع شريكك')}</div>
      </div>
      <div className="card" style={{ padding: 16, textAlign: 'center' }}>
        <div className="ttl" style={{ fontSize: 16 }}>{t('كودك')}</div>
        <div className="mut" style={{ fontSize: 13 }}>{t('ابعته لشريكك ليحطه عنده')}</div>
        <div style={{ margin: '10px 0', background: 'var(--soft)', borderRadius: 14, padding: 10, fontSize: 30, fontWeight: 800, letterSpacing: 5, direction: 'ltr' }}>{couple ? couple.code : '...'}</div>
        <div className="grid2">
          <button className="pill" onClick={async () => { try { await navigator.clipboard.writeText(couple.code); setCopied(true); } catch { setCopied(false); } }}>{copied ? t('انتسخ') : t('انسخ الكود')}</button>
          <a className="pill" style={{ background: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} href={'https://wa.me/?text=' + encodeURIComponent(share)} target="_blank" rel="noopener">{t('ابعته واتساب')}</a>
        </div>
        <div className="mut" style={{ fontSize: 12, marginTop: 8 }}>{t('بس شريكك يحط الكود، بتفوتوا سوا لحالكن')}</div>
      </div>
      <form className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }} onSubmit={join}>
        <label className="ttl" htmlFor="cd" style={{ fontSize: 16 }}>{t('أو حط كود شريكك')}</label>
        <input id="cd" className="input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8} placeholder="7K9M3A" style={{ direction: 'ltr', textAlign: 'center', letterSpacing: 4, fontWeight: 800 }} />
        {err && <div className="err" role="alert">{err}</div>}
        <button className="pill" style={{ minHeight: 48 }} disabled={busy || code.trim().length < 4}>{busy ? t('لحظة...') : t('اربط')}</button>
      </form>
      <button onClick={logout} style={{ border: 0, background: 'none', color: 'var(--mut)', textDecoration: 'underline' }}>{t('طلوع من الحساب')}</button>
    </div>
  );
}
