import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../ctx.js';
import { img } from '../lib/catalog.js';
import { niceError } from '../api/common.js';
import { t } from '../i18n/index.js';

export const GAMES = () => [
  ['ttt', '❤️🌹', t('قلب ووردة'), t('متل إكس-أو: 3 ورا بعض بتربح')],
  ['c4', '🔴🩷', t('وصّل 4 قلوب'), t('نزّل قلوبك وصّل 4 ورا بعض')],
  ['rps', '✊✋✌️', t('حجر ورقة مقص'), t('أول واحد بيوصل لـ 3 بيربح')],
  ['mem', '🃏', t('لعبة الذاكرة'), t('لاقوا الجوز المتشابه، ومين بيلاقي أكتر')]
];

export default function Games() {
  const { api, data, say, gameId } = useApp();
  const [home, setHome] = useState(null);
  const [cur, setCur] = useState(gameId || null);
  const load = () => api.gamesHome().then(setHome).catch((e) => say(niceError(e)));
  useEffect(() => { load(); const tm = setInterval(() => { if (!cur) load(); }, 5000); return () => clearInterval(tm); }, [cur]); // eslint-disable-line
  if (cur) return <Board id={cur} onBack={() => { setCur(null); load(); }} />;
  if (!home) return <div className="pad"><div className="spin" /></div>;
  const pn = data.partner?.name || t('شريكك');
  const start = async (k) => { try { const g = await api.gameNew(k); setCur(g.id); } catch (e) { say(niceError(e)); } };
  return (
    <div className="pad">
      <WinRate home={home} pn={pn} />
      {GAMES().map(([k, ic, name, sub]) => {
        const h = home[k] || {}; const act = h.active; const mine = act && (act.kind === 'rps' ? !act.state?.mine : act.turn === data.me.id);
        return (
          <div key={k} className="card" style={{ padding: 12 }}>
            <div className="row" style={{ gap: 10 }}>
              <div style={{ fontSize: 30, minWidth: 64, textAlign: 'center' }}>{ic}</div>
              <div style={{ flex: 1 }}><div className="ttl" style={{ fontSize: 16 }}>{name}</div><div className="mut" style={{ fontSize: 12 }}>{sub}</div>
                <div style={{ fontSize: 13, fontWeight: 800, marginTop: 4 }}>{t('إنت')} {h.me || 0} · {pn} {h.partner || 0}{h.draw ? ' · ' + t('تعادل') + ' ' + h.draw : ''}</div></div>
            </div>
            <button className={'pill ' + (act && mine ? 'gold' : '')} style={{ marginTop: 8, width: '100%', minHeight: 40 }} onClick={() => start(k)}>
              {act ? (mine ? t('دورك! كمّل اللعبة') : t('كمّل اللعبة (دور {p})', { p: pn })) : t('العب مع {p}', { p: pn })}
            </button>
          </div>
        );
      })}
      <div className="mut" style={{ fontSize: 12, textAlign: 'center' }}>{t('كل واحد بيلعب من تلفونه، وبيوصل للتاني إشعار لما يجي دوره')}</div>
    </div>
  );
}

function Board({ id, onBack }) {
  const { api, data, say } = useApp();
  const [g, setG] = useState(null);
  const busy = useRef(false);
  const [hideLast, setHideLast] = useState('');
  const prevB = useRef(null);
  const [drop, setDrop] = useState(-1);
  const lastKey = g && g.kind === 'mem' ? JSON.stringify(g.state?.last || []) + g.turn : '';
  useEffect(() => { if (!lastKey || lastKey.startsWith('[]')) return; const tm = setTimeout(() => setHideLast(lastKey), 1300); return () => clearTimeout(tm); }, [lastKey]);
  useEffect(() => {
    if (!g || g.kind !== 'c4') return; const b = g.state?.b || [];
    if (prevB.current) { const i = b.findIndex((v, k) => v && !prevB.current[k]); if (i >= 0) { setDrop(i); setTimeout(() => setDrop(-1), 500); } }
    prevB.current = b;
  }, [g]);
  const me = data.me.id, pn = data.partner?.name || t('شريكك');
  const load = () => api.gameGet(id).then(setG).catch(() => {});
  useEffect(() => { load(); const tm = setInterval(load, 1500); return () => clearInterval(tm); }, [id]); // eslint-disable-line
  if (!g) return <div className="pad"><div className="spin" /></div>;
  const st = g.state || {};
  const myTurn = g.status === 'active' && (g.kind === 'rps' ? !st.mine : g.turn === me);
  const move = async (mv) => { if (busy.current || !myTurn) return; busy.current = true; try { setG(await api.gameMove(id, mv)); } catch (e) { say(niceError(e)); } busy.current = false; };
  const sym = (u) => (u === me ? '❤️' : u ? '🌹' : '');
  const name = GAMES().find((x) => x[0] === g.kind)[2];
  const status = g.status === 'done' ? (g.winner === me ? t('ربحت! 🎉') : g.winner ? t('{p} ربح هالمرة', { p: pn }) : t('تعادل')) : myTurn ? t('دورك') : t('دور {p}...', { p: pn });
  const again = async () => { try { const n = await api.gameNew(g.kind); setG(n); } catch (e) { say(niceError(e)); } };
  return (
    <div className="pad">
      <div className="between"><button className="pill soft" style={{ minHeight: 34 }} onClick={onBack}>{t('رجوع')}</button><b style={{ fontSize: 16 }}>{name}</b>
        {g.status === 'active' ? <button className="pill ghost" style={{ minHeight: 34, fontSize: 12 }} onClick={async () => { if (confirm(t('تستسلم؟ بيربح {p}', { p: pn }))) { try { setG(await api.gameQuit(id)); } catch (e) { say(niceError(e)); } } }}>{t('استسلم')}</button> : <span />}</div>
      <div className="card" style={{ padding: 10, textAlign: 'center', fontWeight: 800, fontSize: 16, background: g.status === 'done' ? 'var(--warm)' : myTurn ? 'var(--green-s)' : undefined }}>
        {status}{g.kind !== 'rps' && g.kind !== 'mem' && <div className="mut" style={{ fontSize: 12 }}>{t('إنت')} ❤️ · {pn} {g.kind === 'c4' ? '🩷' : '🌹'}</div>}
      </div>
      {g.kind === 'ttt' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, maxWidth: 300, margin: '0 auto', width: '100%' }}>
          {st.b.map((v, i) => <button key={i} onClick={() => !v && move({ i })} style={{ aspectRatio: '1', fontSize: 44, border: 0, borderRadius: 16, background: 'var(--w)', boxShadow: '0 2px 6px rgba(231,60,110,.12)' }}>{sym(v)}</button>)}
        </div>
      )}
      {g.kind === 'c4' && (
        <div style={{ maxWidth: 360, width: '100%', margin: '0 auto' }}>
          <div className="mut" style={{ fontSize: 12, textAlign: 'center', marginBottom: 4 }}>{t('كبّس على العمود، والقلب بينزل لتحت لحاله')}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 4, padding: '0 6px', direction: 'ltr' }}>
            {[...Array(7)].map((_, c) => <button key={c} disabled={!myTurn || st.b[c]} onClick={() => move({ c })} style={{ border: 0, background: myTurn && !st.b[c] ? 'var(--soft)' : 'transparent', borderRadius: 10, fontSize: 18, padding: '4px 0', color: 'var(--deep)' }}>▼</button>)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 4, background: '#E73C6E', padding: 6, borderRadius: 14, boxSizing: 'border-box', direction: 'ltr', marginTop: 4 }}>
            {st.b.map((v, i) => <button key={i} onClick={() => move({ c: i % 7 })} style={{ aspectRatio: '1', border: 0, borderRadius: '50%', background: 'var(--soft2)', fontSize: 22, padding: 0, overflow: 'hidden' }}><span className={i === drop ? 'c4drop' : ''} style={{ display: 'inline-block' }}>{v ? (v === me ? '❤️' : '🩷') : ''}</span></button>)}
          </div>
        </div>
      )}
      {g.kind === 'rps' && <Rps st={st} me={me} pn={pn} move={move} done={g.status === 'done'} />}
      {g.kind === 'mem' && (
        <>
          <div className="mut" style={{ fontSize: 13, textAlign: 'center' }}>{t('إنت')} {Object.values(st.found || {}).filter((x) => x === me).length / 2} · {pn} {Object.values(st.found || {}).filter((x) => x !== me).length / 2}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6, maxWidth: 340, width: '100%', margin: '0 auto' }}>
            {st.cards.map((c0, i) => { const f = st.found?.[i]; const hid = !f && hideLast === lastKey && (st.last || []).includes(i); const c = hid ? null : c0; return (
              <button key={i} disabled={!!f} onClick={() => !c && move({ i })} style={{ aspectRatio: '1', border: 0, borderRadius: 14, background: f ? (f === me ? 'var(--soft)' : 'var(--warm)') : c ? 'var(--w)' : 'linear-gradient(135deg,#E73C6E,#9C1B4E)', padding: 4, opacity: f ? 0 : 1, visibility: f ? 'hidden' : 'visible', transition: 'opacity .5s, visibility .5s' }}>
                {c ? <img src={img(c)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <span style={{ color: '#fff', fontSize: 22 }}>♡</span>}
              </button>); })}
          </div>
        </>
      )}
      {g.status === 'done' && <button className="pill gold" style={{ minHeight: 44 }} onClick={again}>{t('لعبة جديدة')}</button>}
    </div>
  );
}

const RPS = { r: '✊', p: '✋', s: '✌️' };
function Rps({ st, me, pn, move, done }) {
  const sc = st.score || {}; const mine = sc[me] || 0; const his = Object.entries(sc).filter(([k]) => k !== me).reduce((a, [, v]) => a + v, 0);
  const last = st.last; const lastOp = last ? Object.entries(last).find(([k]) => k !== me && k !== 'win')?.[1] : null;
  return (
    <>
      <div className="card" style={{ padding: 10, textAlign: 'center' }}><b style={{ fontSize: 22 }}>{mine} : {his}</b><div className="mut" style={{ fontSize: 12 }}>{t('إنت')} · {pn} · {t('الجولة {n}', { n: st.round })}</div></div>
      {last && <div className="card" style={{ padding: 10, textAlign: 'center', fontSize: 15 }}>{t('الجولة يلي فاتت')}: {RPS[last[me]]} {t('ضد')} {RPS[lastOp]} · <b>{last.win === me ? t('إلك') : last.win ? t('لـ {p}', { p: pn }) : t('تعادل')}</b></div>}
      {!done && (st.mine ? <div className="card" style={{ padding: 14, textAlign: 'center', fontWeight: 800 }}>{t('نقّيت')} {RPS[st.mine]} · {st.partner_picked ? '...' : t('ناطرين {p} ينقّي', { p: pn })}</div> : (
        <div className="grid3">{Object.entries(RPS).map(([k, e]) => <button key={k} className="card" onClick={() => move({ pick: k })} style={{ fontSize: 46, padding: 14 }}>{e}</button>)}</div>
      ))}
      {!done && !st.mine && st.partner_picked && <div className="mut" style={{ textAlign: 'center', fontSize: 12 }}>{t('{p} نقّى، دورك', { p: pn })}</div>}
    </>
  );
}

// نسبة الفوز بكل الألعاب سوا
export function WinRate({ home, pn }) {
  if (!home) return null;
  const v = Object.values(home); const a = v.reduce((x, h) => x + (h.me || 0), 0), b = v.reduce((x, h) => x + (h.partner || 0), 0), d = v.reduce((x, h) => x + (h.draw || 0), 0);
  const tot = a + b; const pa = tot ? Math.round((a / tot) * 100) : 50, pb = tot ? 100 - pa : 50;
  return (
    <div className="card" style={{ padding: 12 }}>
      <div className="between" style={{ fontWeight: 800, fontSize: 15 }}><span>{t('إنت')} {tot ? pa + '%' : '—'}</span><span className="mut" style={{ fontSize: 12 }}>{t('نسبة الفوز')}</span><span>{pn} {tot ? pb + '%' : '—'}</span></div>
      <div style={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', marginTop: 6, background: 'var(--line)', direction: 'ltr' }}>
        <div style={{ width: pa + '%', background: '#E73C6E', transition: 'width .5s' }} /><div style={{ width: pb + '%', background: '#F6C453', transition: 'width .5s' }} />
      </div>
      <div className="mut" style={{ fontSize: 11, textAlign: 'center', marginTop: 4 }}>{t('{a} ربح لإلك · {b} لـ {p}', { a, b, p: pn })}{d ? ' · ' + t('تعادل') + ' ' + d : ''}</div>
    </div>
  );
}
