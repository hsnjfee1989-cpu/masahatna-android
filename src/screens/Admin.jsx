import React, { useEffect, useState } from 'react';
import { useApp, fmt } from '../ctx.js';
import { t } from '../i18n/index.js';
import { niceError } from '../api/common.js';
import { Gem } from '../App.jsx';
import { CAPS } from '../lib/catalog.js';
import { isNative } from '../lib/native.js';

const KIND = { frame: 'إطارات', heart: 'قلوب', stk: 'حزم ستيكرات', gift: 'هدايا', love: 'رسايل حب', streak: 'رجعة Streak', plus: 'Plus (تجربة)', occasion: 'مناسبات' };

export default function Admin() {
  const { api, data, say } = useApp();
  const [days, setDays] = useState(30);
  const [s, setS] = useState(null);
  const [locked, setLocked] = useState([]);
  const [err, setErr] = useState('');
  const load = () => { setErr(''); api.adminStats(days).then(setS).catch((e) => setErr(niceError(e))); api.adminLocked().then(setLocked).catch(() => {}); };
  useEffect(load, [days]); // eslint-disable-line
  if (!data.admin) return <div className="pad"><div className="err">{t('هالصفحة للمدير بس')}</div></div>;
  if (err) return <div className="pad"><div className="err">{err}</div></div>;
  if (!s) return <div className="pad"><div className="spin" /></div>;
  const Card = ({ l, v, sub }) => <div className="card stat"><div className="l">{l}</div><div className="v">{v}</div>{sub && <div className="mut" style={{ fontSize: 11 }}>{sub}</div>}</div>;
  const max = Math.max(1, ...s.daily.map((d) => Math.max(d.ads, d.buys)));
  return (
    <div className="pad">
      <div className="tabs" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
        {[7, 30, 90, 365].map((d) => <button key={d} className={'tab' + (days === d ? ' on' : '')} onClick={() => setDays(d)}>{t('{n} يوم', { n: d })}</button>)}
      </div>
      <div className="ttl" style={{ fontSize: 16 }}>{t('الإعلانات')}</div>
      <div className="grid3">
        <Card l={t('انحضرت كلها')} v={fmt(s.ads_total)} />
        <Card l={t('بالفترة')} v={fmt(s.ads_period)} sub={t('منها {n} لفتح عناصر', { n: fmt(s.ads_unlock) })} />
        <Card l={t('اليوم')} v={fmt(s.ads_today)} />
      </div>
      <div className="ttl" style={{ fontSize: 16 }}>{t('المبيعات والاشتراكات')}</div>
      <div className="grid3">
        <Card l={t('مشتركين Plus')} v={fmt(s.plus_users)} />
        <Card l={t('عمليات شراء')} v={fmt(s.buys)} />
        <Card l={t('مدفوع حقيقي')} v={'$' + Number(s.usd || 0).toFixed(2)} sub={t('بعد ربط الدفع')} />
        <Card l={t('عملات انصرفت')} v={fmt(s.coins_spent)} />
        <Card l={t('جواهر انصرفت')} v={fmt(s.gems_spent)} />
      </div>
      <div className="card" style={{ padding: 12 }}>
        <div className="ttl" style={{ fontSize: 15, marginBottom: 6 }}>{t('شو انشرى')}</div>
        {s.by_kind.length === 0 && <div className="mut" style={{ fontSize: 13 }}>{t('بعد ما في شي')}</div>}
        {s.by_kind.map((k) => <div key={k.kind} className="between" style={{ padding: '6px 0', borderBottom: '1px solid #F6D2DD', fontSize: 14 }}><b>{t(KIND[k.kind] || k.kind)}</b><span>{t('{n} مرة', { n: fmt(k.count) })} · {fmt(k.coins)} {t('عملة')}{k.gems ? ' · ' + fmt(k.gems) + ' ' + t('جوهرة') : ''}{k.ad ? ' · ' + t('{n} بإعلان', { n: k.ad }) : ''}</span></div>)}
      </div>
      {s.top.length > 0 && <div className="card" style={{ padding: 12 }}>
        <div className="ttl" style={{ fontSize: 15, marginBottom: 6 }}>{t('الأكتر مبيعاً')}</div>
        {s.top.map((x, i) => <div key={i} className="between" style={{ padding: '5px 0', fontSize: 13 }}><span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '65%' }}>{i + 1}. {x.name}</span><b>{fmt(x.count)}</b></div>)}
      </div>}
      <div className="ttl" style={{ fontSize: 16 }}>{t('المستخدمين')}</div>
      <div className="grid3">
        <Card l={t('مسجلين')} v={fmt(s.users)} sub={t('{n} جداد', { n: fmt(s.users_new) })} />
        <Card l={t('كوبلز مربوطين')} v={fmt(s.couples)} />
        <Card l={t('ناشطين اليوم')} v={fmt(s.active_today)} />
        <Card l={t('رسايل')} v={fmt(s.messages)} />
        <Card l={t('حسابات مقفولة')} v={fmt(s.locked_users || 0)} />
        <Card l={t('عليهن إنذارات')} v={fmt(s.flagged_users || 0)} />
      </div>
      <div className="card" style={{ padding: 12 }}>
        <div className="ttl" style={{ fontSize: 15 }}>{t('آخر 14 يوم')}</div>
        <div className="row" style={{ gap: 10, fontSize: 11, margin: '4px 0' }}><span style={{ color: '#E73C6E' }}>■ {t('إعلانات')}</span><span style={{ color: '#F6C453' }}>■ {t('مشتريات')}</span></div>
        <div style={{ height: 120, display: 'flex', alignItems: 'flex-end', gap: 3 }}>
          {s.daily.map((d) => <div key={d.day} title={d.day} style={{ flex: 1, display: 'flex', gap: 1, alignItems: 'flex-end' }}>{[[d.ads, '#E73C6E'], [d.buys, '#D69E2E']].map(([v, c], j) => <div key={j} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end' }}>{v > 0 && <span style={{ fontSize: 8, fontWeight: 800, color: c, lineHeight: 1 }}>{v}</span>}<div style={{ width: '100%', height: Math.max(2, (v / max) * 90), background: j ? '#F6C453' : '#E73C6E', borderRadius: 3 }} /></div>)}</div>)}
        </div>
      </div>
      {locked.length > 0 && <div className="card" style={{ padding: 12 }}>
        <div className="ttl" style={{ fontSize: 15, marginBottom: 6 }}>{t('الحسابات المقفولة والإنذارات')}</div>
        {locked.map((u) => <div key={u.id} className="between" style={{ padding: '6px 0', borderBottom: '1px solid #F6D2DD', fontSize: 13 }}>
          <span>{u.name} · +{u.phone}<br /><span className="mut">{t('{n} إنذار', { n: u.strikes })}{u.reason ? ' · ' + u.reason : ''}</span></span>
          <button className={'pill ' + (u.locked ? '' : 'soft')} style={{ minHeight: 34, fontSize: 12 }} onClick={async () => { try { await api.adminUnlock(u.id); say(t('انفتح الحساب')); load(); } catch (e) { say(niceError(e)); } }}>{u.locked ? t('فك القفل') : t('صفّر')}</button>
        </div>)}
      </div>}
      <SpeedTest />
      <Support />
      <Users total={s.users} />
      <PushTest />
      <button className="pill soft" onClick={load}>{t('حدّث')}</button>
    </div>
  );
}

const PAGE = 30;
const dateOf = (x) => (x ? String(x).slice(0, 10) : '');

function Users({ total }) {
  const { api, say } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [list, setList] = useState([]);
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState(null);
  const fetch = async (reset) => {
    setBusy(true);
    try { const r = await api.adminUsers(q.trim(), PAGE, reset ? 0 : list.length); setCount(r.total); setList(reset ? r.users : [...list, ...r.users]); }
    catch (e) { say(niceError(e)); }
    setBusy(false);
  };
  useEffect(() => { if (!open) return; const h = setTimeout(() => fetch(true), 350); return () => clearTimeout(h); }, [open, q]); // eslint-disable-line
  const patch = (id, v) => setList((l) => l.map((u) => (u.id === id ? { ...u, ...v } : u)));
  return (
    <div className="card" style={{ padding: 12 }}>
      <button className="between" style={{ width: '100%', background: 'none', border: 0, padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer' }} onClick={() => setOpen(!open)} aria-expanded={open}>
        <b style={{ fontSize: 15 }}>{t('قائمة المستخدمين')} ({fmt(total)})</b>
        <span style={{ fontSize: 18, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}>⌄</span>
      </button>
      {open && <>
        <input id="uq" className="input" style={{ marginTop: 10 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('دوّر بالاسم أو الرقم')} />
        <div className="mut" style={{ fontSize: 12, margin: '6px 2px' }}>{t('{n} نتيجة', { n: fmt(count) })}</div>
        {list.map((u) => <div key={u.id} style={{ borderBottom: '1px solid #F6D2DD', padding: '8px 0' }}>
          <button className="between" style={{ width: '100%', background: 'none', border: 0, padding: 0, font: 'inherit', color: 'inherit', textAlign: 'start', cursor: 'pointer' }} onClick={() => setSel(sel === u.id ? null : u.id)}>
            <span style={{ fontSize: 14 }}><b>{u.name}</b>{u.plus_gift && <span className="badge" style={{ marginInlineStart: 6 }}>🎁 {u.plus_kind === 'year' ? t('Plus سنوي') : t('Plus شهري')}</span>}{u.locked && <span className="badge" style={{ marginInlineStart: 6, background: '#999' }}>{t('مقفول')}</span>}
              <br /><span className="mut" style={{ fontSize: 12 }} dir="ltr">+{u.phone}</span>
              <span className="mut" style={{ fontSize: 12 }}> · {dateOf(u.created_at)}{u.partner ? ' · ♥ ' + u.partner : ''}</span></span>
            <span className="row" style={{ gap: 4, fontSize: 13 }}><Gem />{fmt(u.gems)}</span>
          </button>
          {sel === u.id && <UserActions u={u} onChange={(v) => patch(u.id, v)} />}
        </div>)}
        {busy && <div className="spin" />}
        {!busy && list.length < count && <button className="pill soft" style={{ marginTop: 8 }} onClick={() => fetch(false)}>{t('اعرض أكتر')}</button>}
      </>}
    </div>
  );
}

// فحص السرعة: بيقيس السيرفر والتلفون، لنعرف وين البطء بالظبط
function SpeedTest() {
  const { api } = useApp();
  const [r, setR] = useState(null); const [busy, setBusy] = useState(false);
  const ms = (x) => Math.round(x) + ' ms';
  const time = async (fn) => { const t0 = performance.now(); await fn(); return performance.now() - t0; };
  const run = async () => {
    setBusy(true); const o = {};
    try {
      const pings = []; for (let i = 0; i < 3; i++) pings.push(await time(() => api.ping()));
      o.ping = Math.min(...pings); o.pingAvg = pings.reduce((a, b) => a + b, 0) / 3;
      o.load = await time(() => api.load());
      let n = 0; o.msgs = await time(async () => { n = (await api.messages()).length; }); o.n = n;
      o.fps = await new Promise((res) => { let f = 0; const s0 = performance.now(); const tick = () => { f++; if (performance.now() - s0 < 2000) requestAnimationFrame(tick); else res(f / 2); }; requestAnimationFrame(tick); });
      const t1 = performance.now(); let x = 0; for (let i = 0; i < 2e6; i++) x += Math.sqrt(i); o.cpu = performance.now() - t1 + (x < 0 ? 1 : 0);
    } catch (e) { o.err = niceError(e); }
    o.dev = `${isNative() ? 'APK' : 'Web'} · ${navigator.hardwareConcurrency || '?'} cores · ${navigator.deviceMemory || '?'} GB`;
    setR(o); setBusy(false);
  };
  const row = (l, v, good, bad, raw) => <div className="between" style={{ fontSize: 13, padding: '3px 0' }}><span>{l}</span><b style={{ color: raw == null ? undefined : raw <= good ? '#2F855A' : raw >= bad ? '#C53030' : '#B7791F' }}>{v}</b></div>;
  return (
    <div className="card" style={{ padding: 14 }}>
      <div className="between"><div className="ttl" style={{ fontSize: 16 }}>⚡ {t('فحص السرعة')}</div>
        <button className="pill" style={{ minHeight: 32, fontSize: 12 }} disabled={busy} onClick={run}>{busy ? t('لحظة...') : t('ابدأ الفحص')}</button></div>
      {r && <div style={{ marginTop: 8 }}>
        {r.err && <div className="err">{r.err}</div>}
        {row(t('السيرفر (أسرع رد)'), ms(r.ping), 150, 500, r.ping)}
        {row(t('السيرفر (معدّل)'), ms(r.pingAvg), 200, 600, r.pingAvg)}
        {row(t('تحميل الصفحة الرئيسية'), ms(r.load), 400, 1500, r.load)}
        {row(t('الرسايل ({n})', { n: r.n }), ms(r.msgs), 500, 2000, r.msgs)}
        {row(t('سلاسة الشاشة'), Math.round(r.fps) + ' fps', 999, 0, null)}
        {row(t('قوة التلفون'), ms(r.cpu), 40, 150, r.cpu)}
        <div className="mut" style={{ fontSize: 11, marginTop: 4 }} dir="ltr">{r.dev}</div>
      </div>}
    </div>
  );
}

// رسايل «تواصل معنا»
function Support() {
  const { api, say } = useApp();
  const [all, setAll] = useState(false);
  const [list, setList] = useState(null);
  const load = () => api.adminSupport(all).then(setList).catch((e) => say(niceError(e)));
  useEffect(() => { load(); }, [all]); // eslint-disable-line
  const open = (list || []).filter((x) => !x.done).length;
  return (
    <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="between"><div className="ttl" style={{ fontSize: 16 }}>✉️ {t('رسايل تواصل معنا')} {open > 0 && <span className="nbadge" style={{ position: 'static', display: 'inline-flex', marginInlineStart: 6 }}>{open}</span>}</div>
        <button className="pill ghost" style={{ minHeight: 30, fontSize: 12 }} onClick={() => setAll(!all)}>{all ? t('الجديدة بس') : t('الكل')}</button></div>
      {!list ? <div className="spin" /> : list.length === 0 ? <div className="mut" style={{ fontSize: 13 }}>{t('ما في رسايل جديدة')}</div> : list.map((m) => (
        <div key={m.id} style={{ background: 'var(--soft2)', borderRadius: 12, padding: 10, opacity: m.done ? 0.6 : 1 }}>
          <div className="between" style={{ fontSize: 12 }}><b>{m.name || '—'}</b><span className="mut" dir="ltr">+{m.phone} · {String(m.created_at).slice(0, 16).replace('T', ' ')}</span></div>
          <div style={{ fontSize: 14, lineHeight: 1.7, margin: '6px 0', whiteSpace: 'pre-wrap' }}>{m.body}</div>
          <div className="row" style={{ gap: 6 }}>
            {m.phone && <a className="pill" style={{ background: '#25D366', minHeight: 32, fontSize: 12, display: 'flex', alignItems: 'center', textDecoration: 'none', flex: 1, justifyContent: 'center' }} href={'https://wa.me/' + m.phone} target="_blank" rel="noopener">{t('رد عالواتساب')}</a>}
            {!m.done && <button className="pill soft" style={{ minHeight: 32, fontSize: 12, flex: 1 }} onClick={async () => { await api.adminSupportDone(m.id); load(); }}>✓ {t('خلص')}</button>}
          </div>
        </div>
      ))}
    </div>
  );
}

function UserActions({ u, onChange }) {
  const { api, say } = useApp();
  const [n, setN] = useState('');
  const [c, setC] = useState('');
  const [sN, setSN] = useState(u.streak != null ? String(u.streak) : '');
  const [capSel, setCapSel] = useState(CAPS[0][0]);
  const giveCap = () => go(async () => { await api.adminGiveCap(u.id, capSel); say(t('عطيته إطار «{g}»', { g: CAPS.find((c) => c[0] === capSel)[1] })); });
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState(null);
  const go = async (fn) => { if (busy) return; setBusy(true); try { await fn(); } catch (e) { say(niceError(e)); } setBusy(false); };
  const plus = (kind) => go(async () => { const r = await api.adminGrantPlus(u.id, kind); onChange(r); say(kind === 'none' ? t('انلغى الاشتراك') : t('عطيته Plus ببلاش')); });
  const coins = (amt) => go(async () => { const v = parseInt(amt, 10); if (!(v >= 1)) throw new Error('bad_amount'); const c = await api.adminGiveCoins(u.id, v); onChange({ coins: c }); setC(''); say(t('عطيته {n} عملة', { n: fmt(v) })); });
  const streak = () => go(async () => { const v = parseInt(sN, 10); if (!(v >= 0)) throw new Error('bad_amount'); await api.adminSetStreak(u.id, v); onChange({ streak: v }); say(t('صار الـ Streak {n}', { n: v })); });
  const gems = (amt) => go(async () => { const v = parseInt(amt, 10); if (!(v >= 1)) throw new Error('bad_amount'); const g = await api.adminGiveGems(u.id, v); onChange({ gems: g }); setN(''); say(t('عطيته {n} جوهرة', { n: fmt(v) })); });
  return (
    <div style={{ background: 'var(--soft2)', borderRadius: 12, padding: 10, marginTop: 8 }}>
      <div className="mut" style={{ fontSize: 12, marginBottom: 6 }}>
        {u.plus ? t('Plus لحد {d}', { d: dateOf(u.plus_until) || '∞' }) : t('ما عنده Plus')} · {fmt(u.coins)} {t('عملة')}
      </div>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <button className="pill" style={{ minHeight: 36, fontSize: 12, flex: 1 }} disabled={busy} onClick={() => plus('month')}>{t('شهر Plus ببلاش')}</button>
        <button className="pill" style={{ minHeight: 36, fontSize: 12, flex: 1 }} disabled={busy} onClick={() => plus('year')}>{t('سنة Plus ببلاش')}</button>
        {u.plus && <button className="pill soft" style={{ minHeight: 36, fontSize: 12 }} disabled={busy} onClick={() => plus('none')}>{t('ألغي')}</button>}
      </div>
      <div className="row" style={{ gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
        {[1000, 2000, 3000].map((v) => <button key={v} className="pill soft" style={{ minHeight: 34, fontSize: 12, flex: 1 }} disabled={busy} onClick={() => gems(v)}>+{fmt(v)} <Gem /></button>)}
      </div>
      <div className="row" style={{ gap: 6, marginTop: 8 }}>
        <input className="input" inputMode="numeric" style={{ flex: 1, minHeight: 38 }} value={n} onChange={(e) => setN(e.target.value.replace(/\D/g, '').slice(0, 7))} placeholder={t('عدد الجواهر')} />
        <button className="pill" style={{ minHeight: 38, fontSize: 13 }} disabled={busy || !n} onClick={() => gems(n)}>{t('عطيه')}</button>
      </div>
      <div className="row" style={{ gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
        {[500, 1000, 5000].map((v) => <button key={v} className="pill soft" style={{ minHeight: 34, fontSize: 12, flex: 1 }} disabled={busy} onClick={() => coins(v)}>+{fmt(v)} 🪙</button>)}
      </div>
      <div className="row" style={{ gap: 6, marginTop: 8 }}>
        <input className="input" inputMode="numeric" style={{ flex: 1, minHeight: 38 }} value={c} onChange={(e) => setC(e.target.value.replace(/\D/g, '').slice(0, 7))} placeholder={t('عدد العملات')} />
        <button className="pill" style={{ minHeight: 38, fontSize: 13 }} disabled={busy || !c} onClick={() => coins(c)}>{t('عطيه')}</button>
      </div>
      {u.partner && <div className="row" style={{ gap: 6, marginTop: 10 }}>
        <span style={{ fontSize: 13, fontWeight: 800 }}>Streak</span>
        <input className="input" inputMode="numeric" style={{ flex: 1, minHeight: 38 }} value={sN} onChange={(e) => setSN(e.target.value.replace(/\D/g, '').slice(0, 5))} placeholder="0" />
        <button className="pill" style={{ minHeight: 38, fontSize: 13 }} disabled={busy || sN === ''} onClick={streak}>{t('ثبّت')}</button>
      </div>}
      <div className="row" style={{ gap: 6, marginTop: 10 }}>
        <select className="input" style={{ flex: 1, minHeight: 38 }} value={capSel} onChange={(e) => setCapSel(+e.target.value)} aria-label={t('إطار الكلمة')}>
          {CAPS.map((c) => <option key={c[0]} value={c[0]}>{c[1]} · {c[2]}</option>)}
        </select>
        <button className="pill" style={{ minHeight: 38, fontSize: 13 }} disabled={busy} onClick={giveCap}>{t('عطيه إطار')}</button>
      </div>
      <div className="row" style={{ gap: 6, marginTop: 10 }}>
        {!pin ? <button className="pill soft" style={{ minHeight: 36, fontSize: 12, flex: 1 }} disabled={busy} onClick={() => { if (confirm(t('تصفّر رمز دخول {n}؟ رح ياخد رمز مؤقت ويغيّره بأول دخول.', { n: u.name }))) go(async () => setPin(await api.adminResetPin(u.id))); }}>🔑 {t('صفّر رمز الدخول')}</button>
          : <><span className="rcode" dir="ltr" style={{ flex: 1, padding: 6, fontSize: 18, textAlign: 'center' }}>{pin}</span>
            <a className="pill" style={{ background: '#25D366', minHeight: 36, fontSize: 12, display: 'flex', alignItems: 'center', textDecoration: 'none' }} href={'https://wa.me/' + u.phone + '?text=' + encodeURIComponent(t('رمز الدخول المؤقت لمساحتنا: {p}. فوت فيه وبيطلب منك تختار رمز جديد.', { p: pin }))} target="_blank" rel="noopener">{t('ابعته واتساب')}</a></>}
      </div>
      <div className="mut" style={{ fontSize: 11, marginTop: 6 }}>{u.push ? t('الإشعارات مفعّلة على {n} جهاز', { n: u.push }) : t('ما فعّل الإشعارات')}</div>
    </div>
  );
}

function PushTest() {
  const { api, say } = useApp();
  const [r, setR] = useState(null);
  const [log, setLog] = useState(null);
  const test = async () => { try { setR(await api.adminTestPush()); setTimeout(async () => { try { setLog(await api.adminPushLog()); } catch {} }, 4000); } catch (e) { say(niceError(e)); } };
  return (
    <div className="card" style={{ padding: 12 }}>
      <div className="ttl" style={{ fontSize: 15 }}>{t('فحص الإشعارات')}</div>
      <div className="mut" style={{ fontSize: 12, margin: '4px 0 8px' }}>{t('بيبعتلك إشعار تجريبي على أجهزتك. سكّر التطبيق بعد ما تكبس لتشوفه برّا.')}</div>
      <button className="pill" onClick={test}>{t('ابعتلي إشعار تجريبي')}</button>
      {r && <div style={{ fontSize: 12, marginTop: 8, direction: 'ltr', textAlign: 'left', fontFamily: 'monospace', wordBreak: 'break-all' }}>subs: {String(r.subs)} · config: {String(r.config)} · req: {String(r.request)}{r.error ? ' · ' + r.error : ''}</div>}
      {log && <div style={{ fontSize: 11, marginTop: 6, direction: 'ltr', textAlign: 'left', fontFamily: 'monospace', wordBreak: 'break-all', background: 'var(--soft2)', padding: 6, borderRadius: 8 }}>
        all subs: {String(log.subs_total)}{(log.log || []).map((x, i) => <div key={i}>{x.status_code ?? '-'} {x.body}</div>)}
      </div>}
    </div>
  );
}
