import React, { useEffect, useState } from 'react';
import { useApp } from '../ctx.js';
import { t } from '../i18n/index.js';
import { qText } from './Home.jsx';

// كل واحد بيكتب جوابه، بيوصل للشريك مع 3 خيارات تانية، وبينقّي، والنتيجة لحالها
export default function Quiz() {
  const { api, data, run } = useApp();
  const [q, setQ] = useState(null);
  const [txt, setTxt] = useState('');
  const [busy, setBusy] = useState(false);
  const p = data.partner?.name || t('شريكك');
  const load = () => api.todayQuestion().then(setQ).catch(() => {});
  useEffect(() => { load(); const tm = setInterval(load, 8000); return () => clearInterval(tm); }, []); // eslint-disable-line
  if (!q) return <div className="pad"><div className="spin" /></div>;
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '—');
  const act = async (fn) => { setBusy(true); const r = await run(fn); if (r) { setQ(r); setTxt(''); } setBusy(false); };
  const Box = ({ label, val, ok }) => (
    <div style={{ padding: 10, borderRadius: 14, background: ok == null ? 'var(--soft)' : ok ? 'var(--green-s)' : 'var(--soft)' }}>
      <div className="mut" style={{ fontSize: 12, fontWeight: 700 }}>{label}</div><div style={{ fontSize: 16, fontWeight: 800 }}>{val}</div>
    </div>
  );
  return (
    <div className="pad">
      <div className="grid2">
        <div className="card stat" style={{ background: '#E73C6E', border: 0, color: '#fff' }}><div style={{ fontSize: 12 }}>{t('قديش بتعرف {p}', { p })}</div><div style={{ fontSize: 30, fontWeight: 800 }}>{pct(q.ok, q.total)}</div><div style={{ fontSize: 11 }}>{t('{a} صح من {b}', { a: q.ok, b: q.total })}</div></div>
        <div className="card stat"><div className="l">{t('قديش {p} بيعرفك', { p })}</div><div className="v" style={{ fontSize: 30 }}>{pct(q.partner_ok, q.partner_total)}</div><div className="mut" style={{ fontSize: 11 }}>{t('{a} صح من {b}', { a: q.partner_ok, b: q.partner_total })}</div></div>
      </div>
      <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="ttl" style={{ fontSize: 13 }}>{t('سؤال اليوم')}</div>
        <div style={{ fontSize: 19, fontWeight: 800 }}>{qText(q)}</div>

        {/* 1. جوابي عن حالي */}
        {!q.my_self ? <>
          <label className="label" htmlFor="qs">{t('١. اكتب جوابك إنت (الحقيقي)')}</label>
          {Array.isArray(q.options) && <div className="chips">{q.options.map((o) => <button key={o} type="button" className={'pill ' + (txt === o ? '' : 'soft')} style={{ flexShrink: 0, minHeight: 36, fontSize: 13 }} onClick={() => setTxt(o)}>{o}</button>)}</div>}
          <input id="qs" className="input" maxLength={60} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={t('اكتب جوابك أو نقّي من فوق...')} />
          <button className="pill" style={{ minHeight: 46 }} disabled={busy || !txt.trim()} onClick={() => act(() => api.answerSelf(txt.trim()))}>{t('ابعت جوابي')}</button>
          <div className="mut" style={{ fontSize: 12 }}>{t('{p} رح يشوف جوابك بين 4 خيارات، ولازم ينقّي الصح.', { p })}</div>
        </> : <>
          <Box label={t('جوابك')} val={q.my_self} />
          {Array.isArray(q.my_choices) && <div className="mut" style={{ fontSize: 12 }}>{t('الخيارات يلي وصلت لـ {p}:', { p })} {q.my_choices.join(' · ')}</div>}
        </>}

        {/* 2. بنقّي جواب شريكي من الخيارات */}
        {q.my_self && !q.partner_self_done && <div style={{ padding: 12, borderRadius: 14, background: 'var(--soft)', fontWeight: 700, textAlign: 'center' }}>{t('ناطرين {p} يجاوب، وبعدها بتنقّي جوابه.', { p })}</div>}
        {!q.my_guess && Array.isArray(q.partner_choices) && <>
          <label className="label">{t('٢. شو جاوب {p}؟ نقّي واحد', { p })}</label>
          <div className="grid2">
            {q.partner_choices.map((c) => <button key={c} className="pill soft" style={{ minHeight: 52, fontSize: 15 }} disabled={busy} onClick={() => act(() => api.answerGuess(c))}>{c}</button>)}
          </div>
        </>}
        {q.my_guess && <>
          <Box label={t('نقّيت')} val={q.my_guess} ok={q.my_guess_ok} />
          {!q.my_guess_ok && <Box label={t('جواب {p} الحقيقي', { p })} val={q.partner_self} />}
          <div style={{ fontSize: 16, textAlign: 'center', fontWeight: 800, color: q.my_guess_ok ? '#2F855A' : '#C53030' }}>{q.my_guess_ok ? t('صح! بتعرف {p} منيح 💖', { p }) : t('لا، مش هيك 😅')}</div>
        </>}

        {/* 3. شو نقّى شريكي عني */}
        {q.partner_guess && (
          <div style={{ borderTop: '1px dashed #F6D2DD', paddingTop: 10 }}>
            <Box label={t('{p} نقّى إنك جاوبت', { p })} val={q.partner_guess} ok={q.partner_guess_ok} />
          </div>
        )}
      </div>
      <div className="mut" style={{ fontSize: 12, textAlign: 'center', lineHeight: 1.6 }}>{t('سؤال جديد كل يوم. اللعبة للتسلية، مش مقياس للعلاقة.')}</div>
    </div>
  );
}
