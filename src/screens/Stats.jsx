import React, { useEffect, useRef, useState } from 'react';
import { useApp, fmt, dayOf, daysBetween } from '../ctx.js';
import { ICON } from '../lib/catalog.js';
import { readyCount } from '../lib/awards.js';
import { todayBeirut } from '../api/common.js';
import { t } from '../i18n/index.js';
import Occasions from './Occasions.jsx';

export default function Stats() {
  const { api, data, msgs, go, run, refresh, say } = useApp();
  const [edit, setEdit] = useState(false);
  const [kind, setKind] = useState(data.couple.since_kind || 'met');
  const [date, setDate] = useState(data.couple.since_set ? String(data.couple.since).slice(0, 10) : '');
  const saveSince = async () => { if (!date) return; const r = await run(() => api.setSince(date, kind)); if (r) { await refresh(); setEdit(false); say(t('انحفظ تاريخكن')); } };
  const [tab, setTab] = useState(0);
  const words = data.words || [];
  const love = words.find((w) => w.rx === 'love');
  const ready = readyCount(data);
  const n = tab === 0 ? 7 : 30;
  const days = [...Array(n)].map((_, i) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Beirut' }).format(new Date(Date.now() - (n - 1 - i) * 864e5)));
  const per = days.map((d) => msgs.filter((m) => dayOf(m.created_at) === d).length);
  const max = Math.max(1, ...per);
  const together = daysBetween(String(data.couple.since).slice(0, 10), todayBeirut()) + 1;
  const KINDS = [['met', t('التعارف')], ['engaged', t('الخطوبة')], ['married', t('الزواج')]];
  const UNITS = [['years', t('سنين')], ['months', t('أشهر')], ['weeks', t('أسابيع')], ['days', t('أيام')], ['hours', t('ساعات')], ['minutes', t('دقايق')], ['seconds', t('ثواني')]];
  const [now, setNow] = useState(Date.now());
  const units = [data.me.counter_unit || 'days', ...(data.me.counter_extra || [])];
  const live = units.some((u) => u === 'seconds' || u === 'minutes' || u === 'hours');
  useEffect(() => { if (!live) return; const tm = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(tm); }, [live]);
  const start = beirutStart(String(data.couple.since).slice(0, 10));
  const sinceLbl = data.couple.since_set ? (KINDS.find((x) => x[0] === data.couple.since_kind) || KINDS[0])[1] : t('دوس لتحط التاريخ');
  const unitName = (u) => (UNITS.find((x) => x[0] === u) || UNITS[3])[1];
  const setUnit = async (u) => { let ok = true; await run(async () => { try { await api.setCounterUnit(u); } catch (e) { ok = false; throw e; } }); if (ok) await refresh(); };
  const addUnit = async (u) => { if ((data.me.gems || 0) < 30) { say(t('بدك {c} جوهرة، معك {g}. كل إعلان بـ 10 جواهر', { c: 30, g: data.me.gems || 0 })); return; } const r = await run(() => api.addCounter(u)); if (r) { await refresh(); say(t('انضاف مربع بـ «{u}»', { u: unitName(u) })); } };
  const delUnit = async (u) => { if (!confirm(t('تشيل مربع «{u}»؟', { u: unitName(u) }))) return; await run(async () => { await api.removeCounter(u); }); await refresh(); };
  return (
    <div className="pad">
      <div className="grid2">
        <button className="card" style={{ padding: 10, color: 'inherit' }} onClick={() => go('words', { wtab: 'w' })}><div className="ttl" style={{ fontSize: 15 }}>{t('كلماتنا')}</div><div className="mut" style={{ fontSize: 12 }}>{t('ضيف وبدّل الكلمات يلي بتنعدّ')}</div></button>
        <button className="card" style={{ padding: 10, color: 'inherit', background: 'var(--warm)', borderColor: '#F6C453' }} onClick={() => go('words', { wtab: 'a' })}><div className="ttl" style={{ fontSize: 15 }}>{t('الجوائز')}</div><div className="mut" style={{ fontSize: 12 }}>{ready ? t('{n} جوائز ناطرتكن', { n: ready }) : t('كمّلوا للجايزة الجاية')}</div></button>
      </div>
      <div className="card row" style={{ padding: '12px 14px' }}>
        <div style={{ flex: 1 }}><div style={{ fontSize: 18, fontWeight: 800 }}>{t('قلتو لبعض «بحبك»')}</div><div><span style={{ fontSize: 34, fontWeight: 800, color: '#E73C6E' }}>{fmt(love?.count)}</span> <b>{t('مرة')}</b></div><div className="mut" style={{ fontSize: 12 }}>{t('بكل اللغات وبلغة النت')}</div></div>
        <img src={ICON.stats} alt="" style={{ width: 100, height: 100 }} />
      </div>
      <Tiles tiles={[
        { k: 'msgs', l: t('الرسايل'), v: fmt(data.couple.msg_count), u: t('رسالة') },
        ...units.map((u, i) => ({ k: i ? 'together_' + u : 'together', l: t('سوا بالـ{u}', { u: unitName(u) }), v: counterVal(u, start, now), tk: tickOf(u, start, now), u: sinceLbl, hot: true, onTap: () => setEdit(true) })),
        { k: 'streak', l: 'Streak', v: fmt(data.couple.streak), u: t('يوم ورا بعض') }
      ].concat(words.filter((w) => w.rx !== 'love').map((w) => ({ k: 'w' + w.id, l: t(w.label), v: fmt(w.count), u: t('مرة') })))} />
      <div className="mut" style={{ fontSize: 11, textAlign: 'center', marginTop: -4 }}>{t('كبسة طويلة على أي مربع وسحبه لتغيّر الترتيب')}</div>
      {edit && (
        <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="between"><span className="ttl" style={{ fontSize: 16 }}>{t('أيامنا سوا')}: {fmt(together)} {t('يوم')}</span><button onClick={() => setEdit(false)} style={{ border: 0, background: 'none', fontSize: 20 }} aria-label={t('سكّر')}>×</button></div>
          <div className="mut" style={{ fontSize: 12 }}>{data.couple.since_set ? t('من {k} · {d}', { k: (KINDS.find((x) => x[0] === data.couple.since_kind) || KINDS[0])[1], d: String(data.couple.since).slice(0, 10) }) : t('من يوم ما ربطتو الحسابات. حطّوا تاريخ التعارف أو الخطوبة أو الزواج')}</div>
          <div className="row" style={{ gap: 6 }}>{KINDS.map(([k, l]) => <button key={k} className={'pill ' + (kind === k ? '' : 'soft')} style={{ flex: 1, minHeight: 36, fontSize: 13 }} onClick={() => setKind(k)}>{l}</button>)}</div>
          <input id="sinceIn" type="date" className="input" value={date} max={todayBeirut()} onChange={(e) => setDate(e.target.value)} />
          <button className="pill" disabled={!date} onClick={saveSince}>{t('احفظ')}</button>
          <div className="label" style={{ marginTop: 6 }}>{t('كيف بدك تشوفها؟')}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{UNITS.map(([u, l]) => <button key={u} className={'pill ' + (units[0] === u ? '' : 'soft')} style={{ minHeight: 32, fontSize: 12, padding: '0 12px' }} onClick={() => setUnit(u)}>{l}</button>)}</div>
          <div className="label" style={{ marginTop: 6 }}>{t('زيد مربع تاني بوحدة تانية · 30 جوهرة')}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{UNITS.filter(([u]) => !units.includes(u)).map(([u, l]) => <button key={u} className="pill dark" style={{ minHeight: 32, fontSize: 12, padding: '0 12px' }} onClick={() => addUnit(u)}>+ {l} · 30 💎</button>)}</div>
          {(data.me.counter_extra || []).length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{data.me.counter_extra.map((u) => <button key={u} className="pill ghost" style={{ minHeight: 30, fontSize: 11, padding: '0 10px' }} onClick={() => delUnit(u)}>× {unitName(u)}</button>)}</div>}
        </div>
      )}
      <Occasions />
      <div className="card" style={{ padding: 12 }}>
        <div style={{ fontSize: 16, fontWeight: 800 }}>{t('نشاطنا بالشات')}</div>
        <div className="row" style={{ gap: 6, margin: '8px 0' }}>{[t('آخر أسبوع'), t('آخر شهر')].map((l, i) => <button key={l} className={'pill ' + (tab === i ? '' : 'soft')} style={{ minHeight: 34, fontSize: 13 }} onClick={() => setTab(i)}>{l}</button>)}</div>
        <div style={{ height: 120, display: 'flex', alignItems: 'flex-end', gap: tab === 0 ? 8 : 2 }}>
          {per.map((v, i) => <div key={i} style={{ flex: 1, textAlign: 'center' }} title={days[i] + ': ' + v}>{v > 0 && <div style={{ fontSize: tab === 0 ? 10 : 7, fontWeight: 800, color: 'var(--deep)', lineHeight: 1.1 }}>{v}</div>}<div style={{ height: Math.max(3, (v / max) * 90), background: '#F48FB1', borderRadius: '6px 6px 3px 3px' }} />{tab === 0 && <div className="mut" style={{ fontSize: 10, marginTop: 3 }}>{days[i].slice(5)}</div>}</div>)}
        </div>
        <div className="mut" style={{ fontSize: 11, marginTop: 6 }}>{t('عدد الرسايل بكل يوم (من آخر 200 رسالة)')}</div>
      </div>
    </div>
  );
}

// مربعات الأرقام: كبسة طويلة وسحب لتغيير الترتيب (بينحفظ عالجهاز)
const OKEY = 'mz-stats-order';
function Tiles({ tiles }) {
  const [order, setOrder] = useState(() => { try { return JSON.parse(localStorage.getItem(OKEY) || '[]'); } catch { return []; } });
  const [drag, setDrag] = useState(null);
  const box = useRef(null);
  const st = useRef({ timer: 0, x: 0, y: 0, key: null, moved: false });
  const keys = tiles.map((x) => x.k);
  const sorted = [...order.filter((k) => keys.includes(k)), ...keys.filter((k) => !order.includes(k))];
  const save = (o) => { setOrder(o); try { localStorage.setItem(OKEY, JSON.stringify(o)); } catch {} };
  const moveTo = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest('[data-k]');
    const to = el?.getAttribute('data-k'); const from = st.current.key;
    if (!to || !from || to === from) return;
    const o = sorted.filter((k) => k !== from); o.splice(o.indexOf(to) + (sorted.indexOf(to) > sorted.indexOf(from) ? 1 : 0), 0, from); save(o);
  };
  const sortedRef = useRef(sorted); sortedRef.current = sorted;
  useEffect(() => {
    const el = box.current; if (!el) return;
    const tm = (e) => {
      const p = e.touches[0];
      if (st.current.key && drag) { e.preventDefault(); moveTo(p.clientX, p.clientY); return; }
      if (Math.abs(p.clientX - st.current.x) > 8 || Math.abs(p.clientY - st.current.y) > 8) { clearTimeout(st.current.timer); st.current.moved = true; }
    };
    el.addEventListener('touchmove', tm, { passive: false });
    return () => el.removeEventListener('touchmove', tm);
  });
  const start = (k, x, y) => {
    st.current = { ...st.current, x, y, key: k, moved: false };
    clearTimeout(st.current.timer);
    st.current.timer = setTimeout(() => { setDrag(k); try { navigator.vibrate && navigator.vibrate(30); } catch {} }, 450);
  };
  const end = (tile) => {
    clearTimeout(st.current.timer);
    const wasDrag = !!drag; setDrag(null); st.current.key = null;
    if (!wasDrag && !st.current.moved && tile.onTap) tile.onTap();
  };
  const byK = Object.fromEntries(tiles.map((x) => [x.k, x]));
  return (
    <div className="grid3" ref={box}>
      {sorted.map((k) => { const x = byK[k]; return (
        <div key={k} data-k={k} className="card stat" role={x.onTap ? 'button' : undefined}
          style={{ cursor: x.onTap ? 'pointer' : undefined, userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none', transform: drag === k ? 'scale(1.08)' : 'none', boxShadow: drag === k ? '0 8px 20px rgba(231,60,110,.35)' : undefined, borderColor: x.hot ? '#F48FB1' : undefined, background: x.hot ? 'var(--soft2)' : undefined, transition: 'transform .15s' }}
          onTouchStart={(e) => start(k, e.touches[0].clientX, e.touches[0].clientY)} onTouchEnd={() => end(x)}
          onMouseDown={(e) => start(k, e.clientX, e.clientY)} onMouseMove={(e) => { if (drag) moveTo(e.clientX, e.clientY); }} onMouseUp={() => end(x)} onContextMenu={(e) => e.preventDefault()}>
          <div className="l">{x.l}</div><div className="v" dir="ltr" style={{ fontSize: ((L) => (L > 11 ? 15 : L > 9 ? 17 : L > 7 ? 21 : undefined))(String(x.v).length + (x.tk ? Math.ceil(x.tk.length / 2) : 0)), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'clip' }}>{x.v}{x.tk && <small className="tk">{x.tk}</small>}</div><div className="mut" style={{ fontSize: 11 }}>{x.u}</div>
        </div>); })}
    </div>
  );
}

// بداية تاريخكن (نص الليل بتوقيت بيروت تقريباً)
function beirutStart(d) { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd) - 2 * 3600e3; }
// الدقايق والساعات بيتغيّروا كل دقيقة/ساعة، فمنحطّ جنبهن ثواني عم تمشي حتى يبيّن العداد شغّال
function tickOf(u, start, now) {
  const s = Math.floor(Math.max(0, now - start) / 1000); const p = (x) => String(x).padStart(2, '0');
  if (u === 'minutes') return ':' + p(s % 60);
  if (u === 'hours') return ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60);
  return null;
}
function counterVal(u, start, now) {
  const ms = Math.max(0, now - start); const n = (x) => Math.floor(x).toLocaleString('en');
  if (u === 'seconds') return n(ms / 1000);
  if (u === 'minutes') return n(ms / 60000);
  if (u === 'hours') return n(ms / 3600000);
  if (u === 'days') return n(ms / 86400000) ;
  if (u === 'weeks') return n(ms / (7 * 86400000));
  const a = new Date(start), b = new Date(now);
  let mo = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth()); if (b.getUTCDate() < a.getUTCDate()) mo--; mo = Math.max(0, mo);
  if (u === 'months') return n(mo);
  const y = Math.floor(mo / 12), r = mo % 12;
  return r ? y + '.' + r : String(y);
}
