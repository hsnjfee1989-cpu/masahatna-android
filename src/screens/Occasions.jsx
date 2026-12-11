import React, { useEffect, useState } from 'react';
import { useApp, daysBetween } from '../ctx.js';
import { ICON } from '../lib/catalog.js';
import { CARD_TEMPLATES } from '../lib/phrases.js';
import { todayBeirut } from '../api/common.js';
import { t, lang } from '../i18n/index.js';
import { Gem } from '../App.jsx';

// أقرب تاريخ جاي للمناسبة (كل سنة)
export const nextDate = (date) => {
  const tdy = todayBeirut(); const y = +tdy.slice(0, 4); const md = String(date).slice(4, 10);
  let d = y + md; if (d < tdy) d = (y + 1) + md; return d;
};
const nextIn = (date) => daysBetween(todayBeirut(), nextDate(date));
// نص الليل بتوقيت بيروت لتاريخ معيّن
const beirutMidnight = (d) => {
  const [y, m, dd] = d.split('-').map(Number);
  let ts = Date.UTC(y, m - 1, dd, 0, 0) - 2 * 3600e3;
  for (let i = 0; i < 2; i++) {
    const h = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Beirut', hour: '2-digit', hourCycle: 'h23' }).format(new Date(ts));
    if (h !== 0) ts -= (h > 12 ? h - 24 : h) * 3600e3;
  }
  return new Date(ts).toISOString();
};
const fmtDay = (d) => new Intl.DateTimeFormat(lang(), { day: 'numeric', month: 'long', timeZone: 'Asia/Beirut' }).format(new Date(d));

export default function Occasions() {
  const { api, data, run, refresh, say, go } = useApp();
  const p = data.partner?.name || t('شريكك');
  const PRESETS = [[t('عيد ميلادي'), 'bday_me'], [t('عيد ميلاد {p}', { p }), 'bday_partner'], [t('ذكرى التعارف'), 'anniv'], [t('الخطوبة'), 'anniv'], [t('الزواج'), 'anniv']];
  const [name, setName] = useState(''); const [kind, setKind] = useState('custom'); const [date, setDate] = useState('');
  const [card, setCard] = useState(null);
  const [cards, setCards] = useState([]);
  const loadCards = () => api.myCards().then(setCards).catch(() => {});
  useEffect(() => { loadCards(); }, []); // eslint-disable-line
  const occ = data.occasions || [];
  const cost = occ.length >= 3 ? 30 : 0;
  // عيد ميلاد الشريك من بروفايله بيبين لحاله
  const list = occ.map((o) => ({ ...o, left: nextIn(o.date) }));
  if (data.partner?.birthday && !occ.some((o) => o.kind === 'bday_partner')) list.push({ id: 'pb', title: t('عيد ميلاد {p}', { p }), date: data.partner.birthday, kind: 'bday_partner', auto: true, left: nextIn(data.partner.birthday) });
  list.sort((a, b) => a.left - b.left);
  const add = async () => {
    if (cost && (data.me.gems || 0) < cost) { say(t('بدك {c} جوهرة، معك {g}. كل إعلان بـ 10 جواهر', { c: cost, g: data.me.gems || 0 })); return; }
    const r = await run(() => api.addOccasion(name.trim(), date, kind));
    if (r) { await refresh(); setName(''); setDate(''); setKind('custom'); say(t('انضافت المناسبة، وبتبين عند التنين')); }
  };
  return (
    <>
      <div className="row"><img src={ICON.cal} alt="" style={{ width: 34, height: 34 }} /><span className="ttl" style={{ fontSize: 17 }}>{t('المناسبات والتذكيرات')}</span></div>
      <div className="card" style={{ padding: '4px 14px' }}>
        {list.length === 0 && <div className="mut" style={{ padding: '10px 0', fontSize: 13 }}>{t('ضيفوا أعياد الميلاد والذكريات. أول 3 ببلاش.')}</div>}
        {list.map((o) => (
          <div key={o.id} style={{ padding: '10px 0', borderBottom: '1px solid #F6D2DD' }}>
            <div className="between">
              <div><div style={{ fontSize: 15, fontWeight: 800 }}>{o.title}</div><div className="mut" style={{ fontSize: 12 }}>{fmtDay(o.date)}</div></div>
              <div className="row" style={{ gap: 6 }}><span className="tag" style={{ fontSize: 13, color: 'var(--deep)' }}>{o.left === 0 ? t('اليوم!') : t('باقي {n} يوم', { n: o.left })}</span>
                {!o.auto && <button aria-label={t('شيل')} onClick={async () => { if (confirm(t('أكيد بدك تشيل «{w}»؟', { w: o.title }))) { await run(() => api.delOccasion(o.id)); await refresh(); } }} style={{ border: 0, background: 'none', color: 'var(--mut)', fontSize: 20 }}>×</button>}</div>
            </div>
            {o.kind !== 'bday_me' && <button className="pill soft" style={{ marginTop: 6, width: '100%', minHeight: 36, fontSize: 13 }} onClick={() => setCard(o)}>🎁 {t('جهّز كرت لـ {p}', { p })}</button>}
          </div>
        ))}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '10px 0' }}>
          <div className="chips">{PRESETS.map(([x, k]) => <button key={x} className={'pill ' + (name === x ? '' : 'soft')} style={{ flexShrink: 0, minHeight: 32, fontSize: 12 }} onClick={() => { setName(x); setKind(k); }}>{x}</button>)}</div>
          <input id="on" className="input" value={name} onChange={(e) => { setName(e.target.value); setKind('custom'); }} placeholder={t('اسم المناسبة')} maxLength={40} aria-label={t('اسم المناسبة')} />
          <input id="od" className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label={t('التاريخ')} />
          <button className="pill" disabled={!name.trim() || !date} onClick={add} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            {cost ? <>{t('ضيف مناسبة بـ {c}', { c: cost })} <Gem /></> : t('+ ضيف مناسبة (ببلاش)')}
          </button>
          <div className="mut" style={{ fontSize: 11 }}>{t('أول 3 مناسبات ببلاش، وكل وحدة زيادة بـ 30 جوهرة (3 إعلانات).')}</div>
        </div>
      </div>
      {cards.length > 0 && (
        <div className="card" style={{ padding: 12 }}>
          <div className="ttl" style={{ fontSize: 15 }}>⏰ {t('كروت مجدولة')}</div>
          {cards.map((c) => (
            <div key={c.id} className="between" style={{ padding: '8px 0', borderBottom: '1px solid #F6D2DD', gap: 8 }}>
              <div style={{ minWidth: 0 }}><b style={{ fontSize: 13 }}>{c.title}</b><div className="mut" style={{ fontSize: 11 }}>{t('بتوصل {d} الساعة 12 بالليل', { d: fmtDay(c.send_at) })}</div></div>
              <button className="pill ghost" style={{ minHeight: 32, fontSize: 12 }} onClick={async () => { if (confirm(t('تلغي الكرت؟ بيرجعلك يلي دفعته'))) { const r = await run(() => api.cancelCard(c.id)); if (r) { await refresh(); loadCards(); say(t('انلغى الكرت ورجعولك')); } } }}>{t('ألغي')}</button>
            </div>
          ))}
        </div>
      )}
      {card && <CardSheet o={card} onClose={() => setCard(null)} onDone={() => { setCard(null); loadCards(); }} />}
    </>
  );
}

function CardSheet({ o, onClose, onDone }) {
  const { api, data, run, refresh, say, go } = useApp();
  const p = data.partner?.name || t('شريكك');
  const type = /bday/.test(o.kind) ? 'bday' : o.kind === 'anniv' ? 'anniv' : 'other';
  const tpl = CARD_TEMPLATES[type];
  const [body, setBody] = useState(tpl[0]);
  const [pay, setPay] = useState('coins');
  const [busy, setBusy] = useState(false);
  const day = nextDate(o.date);
  const send = async (scheduled) => {
    if (busy || !body.trim()) return;
    if (pay === 'coins' && data.me.coins < 100) { say(t('ما معك عملات كفاية، فيك تشوف إعلانات واربح')); return; }
    if (pay === 'gems' && (data.me.gems || 0) < 10) { say(t('بدك {c} جوهرة، معك {g}. كل إعلان بـ 10 جواهر', { c: 10, g: data.me.gems || 0 })); return; }
    setBusy(true);
    const r = await run(() => api.sendCard(o.title, body.trim(), pay, scheduled ? beirutMidnight(day) : null));
    setBusy(false);
    if (r) { await refresh(); if (r.sent) { say(t('انبعت الكرت لـ {p}', { p })); go('chat'); } else { say(t('تجدول الكرت، بيوصل لـ {p} الساعة 12 بالليل', { p })); } onDone(); }
  };
  return (
    <div className="overlay" role="dialog" aria-label={t('كرت مناسبة')} style={{ justifyContent: 'flex-end', padding: 0 }}>
      <div style={{ background: 'var(--bg)', color: 'var(--ink)', width: '100%', maxWidth: 520, borderRadius: '20px 20px 0 0', padding: 14, display: 'flex', flexDirection: 'column', gap: 8, maxHeight: '88vh', overflowY: 'auto' }}>
        <div className="between"><b style={{ fontSize: 16 }}>🎉 {o.title}</b><button onClick={onClose} aria-label={t('سكّر')} style={{ border: 0, background: 'none', fontSize: 22 }}>×</button></div>
        <div className="mut" style={{ fontSize: 12 }}>{t('نقّي رسالة جاهزة أو اكتب رسالتك')}</div>
        <div className="chips">{tpl.map((x, i) => <button key={i} className="lchip" style={{ borderColor: body === x ? '#E73C6E' : undefined }} onClick={() => setBody(x)}>{x}</button>)}</div>
        <textarea className="input" rows={4} maxLength={500} value={body} onChange={(e) => setBody(e.target.value)} style={{ padding: 10, lineHeight: 1.6, minHeight: 96 }} aria-label={t('الرسالة')} />
        <div style={{ borderRadius: 16, border: '1.5px solid #F6C453', background: 'linear-gradient(160deg,#FFF3D6,#FFE1EA)', textAlign: 'center', padding: 10 }}>
          <div style={{ fontSize: 11 }} className="mut">{t('معاينة')}</div><div style={{ fontSize: 22 }}>🎉</div>
          <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--deep)' }}>{o.title}</div>
          <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'pre-wrap' }}>{body}</div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className={'pill ' + (pay === 'coins' ? '' : 'soft')} style={{ flex: 1, minHeight: 38 }} onClick={() => setPay('coins')}>100 🪙</button>
          <button className={'pill ' + (pay === 'gems' ? '' : 'soft')} style={{ flex: 1, minHeight: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }} onClick={() => setPay('gems')}>10 <Gem /></button>
        </div>
        {o.left > 0 && <button className="pill gold" disabled={busy} style={{ minHeight: 46 }} onClick={() => send(true)}>⏰ {t('جدولها: بتوصل {d} الساعة 12 بالليل', { d: fmtDay(day) })}</button>}
        <button className="pill" disabled={busy} style={{ minHeight: 46 }} onClick={() => send(false)}>{t('ابعتها هلق')}</button>
      </div>
    </div>
  );
}
