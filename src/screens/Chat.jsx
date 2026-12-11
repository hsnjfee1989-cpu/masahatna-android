import React, { useEffect, useRef, useState } from 'react';
import { useApp, timeOf, dayOf, owns } from '../ctx.js';
import { GIFTS, STICKERS, FRAMES, CAPS, capOf, img, ICON } from '../lib/catalog.js';
import { CapTag, Gem } from '../App.jsx';
import { priceOf } from '../ctx.js';
import { GAMES } from './Games.jsx';
import { countWords } from '../lib/words.js';
import { compressImage, niceError, todayBeirut } from '../api/common.js';
import { t, itemName } from '../i18n/index.js';

// رسالة الحب: ظرف بينفتح بكبسة (بنحفظ يلي انفتح عالجهاز)
export const opened = () => { try { return JSON.parse(localStorage.getItem('mz-opened') || '[]'); } catch { return []; } };
export function LoveCard({ m, mine, partnerName }) {
  const [open, setOpen] = useState(mine || opened().includes(m.id));
  const doOpen = () => { setOpen(true); try { localStorage.setItem('mz-opened', JSON.stringify(opened().concat(m.id).slice(-500))); } catch {} window.dispatchEvent(new Event('mz-seen')); };
  if (!open) return <button className="env" onClick={doOpen}><div className="seal"><svg width="24" height="24" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.1 4.3 2.4h2c.7-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg></div><div style={{ fontWeight: 800 }}>{t('رسالة حب من {p}', { p: partnerName })}</div><div style={{ fontSize: 12 }}>{t('دوس لتفتحها')}</div></button>;
  return <div className="env open pop"><div className="ttl" style={{ fontSize: 12 }}>{mine ? t('رسالة حب بعتّها') : t('رسالة حب من {p}', { p: partnerName })}</div><div style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.6, marginTop: 2 }}>{m.body}</div></div>;
}

const toBottom = () => { const s = document.getElementById('main-scroll'); if (s) s.scrollTop = s.scrollHeight; };

export default function Chat() {
  const { data, msgs, chatSt, api, setMsgs, run } = useApp();
  // كبسة طويلة على رسالتك: حذف للطرفين
  const lp = React.useRef();
  const askDel = async (m) => {
    if (!confirm(t('تحذف هالرسالة عندك وعند {p}؟', { p: data.partner?.name || t('شريكك') }))) return;
    const r = await run(() => api.deleteMessage(m.id));
    if (r) setMsgs((l) => l.map((x) => (x.id === m.id ? { ...x, deleted: true, body: '', meta: {} } : x)));
  };
  const hold = (m) => (m.sender === data.me.id && !m.deleted && ['text', 'sticker', 'image'].includes(m.kind) ? {
    onPointerDown: () => { clearTimeout(lp.current); lp.current = setTimeout(() => askDel(m), 600); },
    onPointerUp: () => clearTimeout(lp.current), onPointerLeave: () => clearTimeout(lp.current), onPointerMove: (e) => { if (Math.abs(e.movementY) > 4) clearTimeout(lp.current); },
    onContextMenu: (e) => { e.preventDefault(); clearTimeout(lp.current); askDel(m); }
  } : {});
  const tick = (m) => { const st = !chatSt ? 0 : m.id <= chatSt.read_id ? 2 : m.id <= chatSt.delivered_id ? 1 : 0; return <span className={'tick t' + st} title={[t('انبعتت'), t('وصلت'), t('انقرت')][st]}>{st ? '♥' : '♡'}</span>; };
  const labels = Object.fromEntries((data.words || []).map((w) => [String(w.id), t(w.label)]));
  const pn = data.partner?.name || t('شريكك');
  useEffect(() => { setTimeout(toBottom, 30); }, [msgs.length]);
  // الرسايل يلي ما انقرت: منحفظ آخر مرة فتحت الشات قبل ما ينفتح، ومنحط خط وزر بياخدك لعندها
  const [seenAt] = useState(() => { try { return localStorage.getItem('mz-seen-chat-' + data.me.id) || ''; } catch { return ''; } });
  // رسالة الحب بتضل «ما انقرت» لحتى تفتحها، والباقي حسب آخر مرة فتحت الشات
  const [opAtMount] = useState(() => opened());
  const unread = msgs.filter((m) => m.sender !== data.me.id && !m.deleted && (m.kind === 'love' ? !opAtMount.includes(m.id) : m.created_at > seenAt));
  const firstUnread = unread.length ? unread[0].id : null;
  const [chip, setChip] = useState(true);
  const goUnread = () => { const el = document.getElementById('unread-mark'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); setChip(false); };
  let lastDay = '';
  return (
    <div style={{ padding: '4px 12px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {msgs.length === 0 && <div className="card mut" style={{ padding: 16, textAlign: 'center', fontSize: 14 }}>{t('ابعتوا أول رسالة. كل «بحبك» بتنعدّ للتحدي، حتى bhbk و b7bk')}</div>}
      {msgs.map((m) => {
        const mine = m.sender === data.me.id;
        const d = dayOf(m.created_at); const showDay = d !== lastDay; lastDay = d;
        const badge = Object.entries(m.counts || {}).filter(([k]) => labels[k]).map(([k, v]) => '+' + v + ' ' + labels[k]).join(' · ');
        return (
          <React.Fragment key={m.id}>
            {m.id === firstUnread && <div id="unread-mark" className="unreadline"><span>{t('رسايل ما قريتها')}</span></div>}
            {showDay && <div style={{ alignSelf: 'center', background: 'var(--line)', padding: '1px 12px', borderRadius: 10, fontSize: 12, fontWeight: 700 }}>{d === todayBeirut() ? t('اليوم') : d}</div>}
            <div className="msg" style={{ alignSelf: mine ? 'flex-start' : 'flex-end' }} {...hold(m)}>
              {m.deleted && <div className="bubble delmsg" style={{ background: mine ? 'var(--w)' : 'var(--bub2)' }}>🚫 {mine ? t('حذفت هالرسالة') : t('انحذفت هالرسالة')}<div className="mut" style={{ fontSize: 11 }}>{timeOf(m.created_at)}</div></div>}
              {!m.deleted && m.kind === 'text' && <div className="bubble" style={{ background: mine ? 'var(--w)' : 'var(--bub2)' }}>{m.body}<div className="mut" style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>{timeOf(m.created_at)}{mine && tick(m)}</div></div>}
              {!m.deleted && m.kind === 'sticker' && <Sticker k={m.body} size={78} />}
              {!m.deleted && m.kind === 'image' && !m.body && <div className="bubble delmsg">🔒 {t('صورة مشفّرة ما فينا نفتحها على هالتلفون')}</div>}
              {!m.deleted && m.kind === 'image' && m.body && <a href={m.body} target="_blank" rel="noopener" style={{ display: 'block', background: 'var(--w)', padding: 5, borderRadius: 18 }}><img src={m.body} alt={t('صورة')} style={{ width: 180, maxHeight: 240, objectFit: 'cover', borderRadius: 12, display: 'block' }} /><div className="mut" style={{ fontSize: 11, padding: '2px 6px' }}>{timeOf(m.created_at)}</div></a>}
              {!m.deleted && m.kind === 'gift' && (
                <div className="giftrow">
                  <img src={img((GIFTS[m.meta?.gift_id] || GIFTS[0])[0])} alt="" />
                  <span>{mine ? t('بعتّ «{g}»', { g: itemName(m.body, (GIFTS[m.meta?.gift_id] || [])[3]) }) : t('وصلتك «{g}»', { g: itemName(m.body, (GIFTS[m.meta?.gift_id] || [])[3]) })}</span>
                  <small>{timeOf(m.created_at)}</small>
                </div>
              )}
              {!m.deleted && m.kind === 'love' && <LoveCard m={m} mine={mine} partnerName={pn} />}
              {!m.deleted && m.kind === 'present' && <PresentCard m={m} mine={mine} pn={pn} />}
              {!m.deleted && m.kind === 'game' && <GameInvite m={m} mine={mine} pn={pn} />}
              {!m.deleted && (m.kind === 'question' || m.kind === 'guess') && <QuizRow m={m} mine={mine} pn={pn} />}
              {!m.deleted && m.kind === 'occasion' && (
                <div className="pop" style={{ width: 230, borderRadius: 16, overflow: 'hidden', border: '1.5px solid #F6C453', background: 'linear-gradient(160deg,#FFF3D6,#FFE1EA)', color: '#4A2A35', textAlign: 'center', padding: '8px 12px' }}>
                  <div style={{ fontSize: 26 }}>🎉</div>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#C2185B' }}>{m.meta?.title}</div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.6, marginTop: 4, whiteSpace: 'pre-wrap' }}>{m.body}</div>
                  <div style={{ fontSize: 10, marginTop: 4, color: '#7E5D68' }}>{mine ? t('كرت بعتّه') : t('كرت من {p}', { p: pn })} · {timeOf(m.created_at)}</div>
                </div>
              )}
              {mine && !m.deleted && m.kind !== 'text' && <div style={{ textAlign: 'start', marginTop: 1 }}>{tick(m)}</div>}
              {badge && <div className="badge">{badge}</div>}
            </div>
          </React.Fragment>
        );
      })}
      {firstUnread && chip && <button className="unreadchip" onClick={goUnread}>↑ {unread.length === 1 ? t('رسالة وحدة ما قريتها') : t('{n} رسايل ما قريتها', { n: unread.length })}</button>}
    </div>
  );
}

Chat.Composer = function Composer() {
  const { api, data, setMsgs, run, refresh, say, acquire } = useApp();
  const pn = data.partner?.name || t('شريكك');
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [gifts, setGifts] = useState(false);
  const [tab, setTab] = useState('e');
  const [busy, setBusy] = useState(false);
  const file = useRef();
  const push = (m) => { if (m) setMsgs((l) => (l.some((x) => x.id === m.id) ? l : [...l, m])); setTimeout(toBottom, 30); };

  const sendText = async () => {
    const t = text.trim(); if (!t || busy) return;
    setBusy(true); setText('');
    const counts = countWords(t, data.words);
    const m = await run(() => api.send({ kind: 'text', body: t, counts }));
    push(m); setBusy(false);
    if (m && Object.keys(m.counts || {}).length) refresh();
  };
  const pack = { e: 0, t: 1, a: 2 }[tab];
  const unlocked = pack === 0 || owns(data, 'stk', pack) || (pack === 2 && data.me.plus);
  const sendSticker = async (key) => {
    if (!unlocked) { if (await acquire('stk', pack)) say(t('تفتّحت الحزمة')); return; }
    push(await run(() => api.send({ kind: 'sticker', body: key })));
  };
  const onFile = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    setBusy(true);
    try { const blob = await compressImage(f); push(await api.sendImage(blob)); }
    catch (err) { say(niceError(err)); }
    setBusy(false); e.target.value = '';
  };
  const sendGift = async (i) => {
    if (busy) return; setBusy(true);
    const r = await run(() => api.sendGift(i));
    if (r) { await refresh(); setGifts(false); say(t('انبعتت «{g}» لـ {p}', { g: itemName(GIFTS[i][1], GIFTS[i][3]), p: pn })); }
    setBusy(false);
  };
  return (
    <div className="composer">
      {gifts && <GiftSheet pn={pn} busy={busy} sendGift={sendGift} />}
      {open && (
        <div style={{ padding: '6px 10px 0' }}>
          <div className="tabs" style={{ gridTemplateColumns: 'repeat(3,1fr)', padding: 2, marginBottom: 0 }}>
            {[['e', t('ثابتة')], ['t', t('مكتوبة')], ['a', t('متحركة')]].map(([k, l]) => <button key={k} className={'tab' + (tab === k ? ' on' : '')} style={{ minHeight: 32, fontSize: 12 }} onClick={() => setTab(k)}>{l}</button>)}
          </div>
          {!unlocked && <div className="mut" style={{ fontSize: 12, textAlign: 'center', paddingTop: 4 }}>{pack === 1 ? t('دوس على أي ستيكر لتفتح الحزمة بإعلان') : t('هالحزمة لمشتركين Plus')}</div>}
          <div className="hscroll2">
            {STICKERS[tab].map(([k, name]) => (
              <button key={k} aria-label={name} onClick={() => sendSticker(k)} style={{ border: 0, background: 'none', padding: 0, height: 62, minWidth: tab === 't' ? 76 : undefined, opacity: unlocked ? 1 : 0.5 }}>
                <Sticker k={k} size={60} />
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="row" style={{ padding: '8px 10px', gap: 6 }}>
        <button className="iconbtn" aria-label={t('هدايا')} onClick={() => { document.activeElement?.blur(); setGifts((o) => !o); setOpen(false); }} style={{ fontSize: 24 }}>🎁</button>
        <button className="iconbtn" aria-label={t('ستيكرات')} onClick={() => { document.activeElement?.blur(); setOpen((o) => !o); setGifts(false); }}><img src={img('e01')} alt="" style={{ width: 34, height: 34 }} /></button>
        <button className="iconbtn" aria-label={t('صورة')} onClick={() => file.current.click()} disabled={busy}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#C2185B" strokeWidth="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-8 8" /></svg>
        </button>
        <input ref={file} type="file" accept="image/*" onChange={onFile} style={{ display: 'none' }} />
        <label className="sr" htmlFor="msgIn">{t('اكتب رسالة')}</label>
        <input id="msgIn" className="input" style={{ borderRadius: 22, minHeight: 44 }} value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') sendText(); }} onFocus={() => { setOpen(false); setGifts(false); }} placeholder={t('اكتب رسالة من قلبك...')} maxLength={2000} />
        <button className="iconbtn" style={{ background: '#E73C6E' }} aria-label={t('إرسال')} onClick={sendText} disabled={busy}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" aria-hidden="true"><path d="M20 4L3 11l7 2 2 7 8-16z" /></svg>
        </button>
      </div>
    </div>
  );
};

// سعر إطار الصورة كهدية (متل السيرفر)
const frameGiftPrice = (pr) => (/^\d+$/.test(String(pr)) ? +pr : pr === 'ad' ? 100 : pr === 'plus' ? 400 : null);

function GiftSheet({ pn, busy, sendGift }) {
  const { api, data, run, refresh, say } = useApp();
  const [tab, setTab] = useState('g');
  const [amt, setAmt] = useState('');
  const [b2, setB2] = useState(false);
  const give = async (type, id, amount, pay, label) => {
    if (b2) return; setB2(true);
    const r = await run(() => api.givePartner(type, id, amount, pay));
    setB2(false);
    if (r) { await refresh(); setAmt(''); say(t('انبعتت الهدية لـ {p}: {g}', { p: pn, g: label })); }
  };
  const tabs = [['g', '🎁 ' + t('هدايا')], ['f', '🖼️ ' + t('إطار صورة')], ['c', '✨ ' + t('إطار كلمة')], ['coins', '🪙 ' + t('عملات')], ['gems', '💎 ' + t('جواهر')]];
  const cell = { border: '1px solid #F6D2DD', background: 'var(--w)', borderRadius: 12, padding: 3 };
  return (
    <div style={{ padding: '6px 10px 0' }}>
      <div className="between" style={{ fontSize: 12, fontWeight: 800 }}><span>{t('ابعت هدية لـ {p}', { p: pn })}</span><span className="row" style={{ gap: 6 }}><span className="row" style={{ gap: 2 }}><img src={ICON.coin} alt="" style={{ width: 16 }} />{data.me.coins}</span><span className="row" style={{ gap: 2 }}><Gem s={14} />{data.me.gems || 0}</span></span></div>
      <div className="chips" style={{ marginTop: 4 }}>{tabs.map(([k, l]) => <button key={k} className={'pill ' + (tab === k ? '' : 'soft')} style={{ flexShrink: 0, minHeight: 28, fontSize: 11, padding: '0 10px' }} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'g' && (
        <div className="hscroll2" style={{ gridAutoColumns: '78px' }}>
          {GIFTS.map((g, i) => (
            <button key={g[0]} onClick={() => sendGift(i)} disabled={busy} style={{ ...cell, opacity: data.me.coins < g[2] ? 0.5 : 1 }}>
              <img src={img(g[0])} alt="" loading="lazy" style={{ width: 44, height: 44, objectFit: 'contain' }} />
              <div style={{ fontSize: 9, fontWeight: 700, height: 13, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{itemName(g[1], g[3])}</div>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--deep)' }}>{g[2]} 🪙</div>
            </button>
          ))}
        </div>
      )}
      {tab === 'f' && (
        <div className="hscroll2" style={{ gridAutoColumns: '82px' }}>
          {FRAMES.map((f, i) => { const pr = frameGiftPrice(priceOf(data, 'frame', i)); if (pr == null) return null; return (
            <button key={f[0]} disabled={b2} onClick={() => give('frame', i, 0, 'coins', itemName(f[1], f[4]))} style={{ ...cell, opacity: data.me.coins < pr ? 0.5 : 1 }}>
              <img src={img(f[0])} alt="" loading="lazy" style={{ width: 46, height: 46, objectFit: 'contain' }} />
              <div style={{ fontSize: 9, fontWeight: 700, height: 13, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{itemName(f[1], f[4])}</div>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--deep)' }}>{pr} 🪙</div>
            </button>); })}
        </div>
      )}
      {tab === 'c' && (
        <div className="hscroll2" style={{ gridAutoColumns: '128px', gridTemplateRows: 'repeat(1, auto)' }}>
          {[...CAPS].sort((a, b) => a[2] - b[2]).map((c) => (
            <div key={c[0]} style={{ ...cell, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
              <CapTag p={{ cap_id: c[0], caption: '' }} text={data.partner?.caption || pn} w={118} />
              <div style={{ fontSize: 9, fontWeight: 700 }}>{c[1]}</div>
              <div className="row" style={{ gap: 3, width: '100%' }}>
                <button className="pill" disabled={b2} style={{ flex: 1, minHeight: 26, fontSize: 10, padding: 0 }} onClick={() => give('cap', c[0], 0, 'coins', c[1])}>{c[2]} 🪙</button>
                <button className="pill dark" disabled={b2} style={{ flex: 1, minHeight: 26, fontSize: 10, padding: 0 }} onClick={() => give('cap', c[0], 0, 'gems', c[1])}>{c[3]} 💎</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {(tab === 'coins' || tab === 'gems') && (
        <div style={{ padding: '8px 0 4px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="row" style={{ gap: 6 }}>
            {(tab === 'coins' ? [50, 100, 500, 1000] : [5, 10, 50, 100]).map((v) => (
              <button key={v} className="pill soft" disabled={b2} style={{ flex: 1, minHeight: 34, fontSize: 12 }} onClick={() => give(tab, 0, v, null, v + ' ' + (tab === 'coins' ? t('عملة') : t('جوهرة')))}>{v} {tab === 'coins' ? '🪙' : '💎'}</button>
            ))}
          </div>
          <div className="row" style={{ gap: 6 }}>
            <input className="input" inputMode="numeric" style={{ flex: 1, minHeight: 38 }} value={amt} onChange={(e) => setAmt(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder={tab === 'coins' ? t('عدد العملات') : t('عدد الجواهر')} />
            <button className="pill" disabled={b2 || !amt} style={{ minHeight: 38, fontSize: 13 }} onClick={() => give(tab, 0, +amt, null, amt + ' ' + (tab === 'coins' ? t('عملة') : t('جوهرة')))}>{t('ابعت')}</button>
          </div>
          <div className="mut" style={{ fontSize: 11 }}>{tab === 'coins' ? t('من 10 لـ 100,000 عملة، بتنقص من رصيدك') : t('من 1 لـ 10,000 جوهرة، بتنقص من رصيدك')}</div>
        </div>
      )}
    </div>
  );
}

function PresentCard({ m, mine, pn }) {
  const { api, data, run, refresh, say } = useApp();
  const x = m.meta || {};
  const f = x.type === 'frame' ? FRAMES[x.id] : null, c = x.type === 'cap' ? capOf(x.id) : null;
  const title = x.type === 'frame' ? t('إطار صورة «{g}»', { g: f ? itemName(f[1], f[4]) : m.body }) : x.type === 'cap' ? t('إطار كلمة «{g}»', { g: c ? c[1] : '' }) : x.type === 'coins' ? t('{n} عملة', { n: x.amount }) : t('{n} جوهرة', { n: x.amount });
  const inUse = (x.type === 'frame' && data.me.frame_id === x.id) || (x.type === 'cap' && data.me.cap_id === x.id);
  const use = async () => {
    let ok = true;
    await run(async () => { try { if (x.type === 'frame') await api.setFrame(x.id); else await api.setCap(x.id); } catch (e) { ok = false; throw e; } });
    if (ok) { await refresh(); say(t('لبست هديتك')); }
  };
  return (
    <div className="giftrow">
      {f ? <img src={img(f[0])} alt="" /> : c ? <span style={{ width: 54, flexShrink: 0, display: 'inline-flex' }}><CapTag p={{ cap_id: c[0] }} text="♡" w={54} /></span> : <b style={{ fontSize: 20 }}>{x.type === 'coins' ? '🪙' : '💎'}</b>}
      <span>{mine ? t('أهديت {p}', { p: pn }) : t('{p} أهداك', { p: pn })}: <b style={{ color: 'var(--deep)' }}>{title}</b></span>
      {!mine && (f || c) && !inUse && <button className="pill" style={{ minHeight: 24, fontSize: 10, padding: '0 8px', flexShrink: 0 }} onClick={use}>{t('لبّسني ياها')}</button>}
      <small>{timeOf(m.created_at)}</small>
    </div>
  );
}

function GameInvite({ m, mine, pn }) {
  const { go } = useApp();
  const g = GAMES().find((x) => x[0] === m.meta?.kind) || GAMES()[0];
  return (
    <div className="giftrow" style={{ background: 'var(--purple-s)', borderColor: '#B794F4' }}>
      <b style={{ fontSize: 16 }}>🎮</b>
      <span>{mine ? t('عزمت {p} يلعب {g}', { p: pn, g: g[2] }) : t('{p} عزمك تلعبوا {g}', { p: pn, g: g[2] })}</span>
      <button className="pill" style={{ minHeight: 24, fontSize: 10, padding: '0 10px', flexShrink: 0, background: '#805AD5' }} onClick={() => go('games', { game: m.meta?.game_id })}>{t('العب')}</button>
      <small>{timeOf(m.created_at)}</small>
    </div>
  );
}

function QuizRow({ m, mine, pn }) {
  const { go } = useApp();
  const q = m.kind === 'question';
  const txt = q ? (mine ? t('جاوبت على سؤال اليوم') : t('{p} جاوب على سؤال اليوم', { p: pn }))
    : mine ? t('خمّنت جواب {p}', { p: pn }) : t('{p} خمّن جوابك: {r}', { p: pn, r: m.meta?.ok ? t('صح ✅') : t('غلط ❌') });
  return (
    <div className="giftrow" style={{ background: 'var(--blue-s)', borderColor: '#90CDF4' }}>
      <b style={{ fontSize: 16 }}>❓</b>
      <span>{txt}</span>
      {!mine && <button className="pill" style={{ minHeight: 24, fontSize: 10, padding: '0 10px', flexShrink: 0, background: '#3182CE' }} onClick={() => go('quiz')}>{q ? t('خمّن جوابه') : t('شوف')}</button>}
      <small>{timeOf(m.created_at)}</small>
    </div>
  );
}

// الستيكرز المكتوبة: القلب صورة، والكلمة تحته بخط واضح بدل الكتابة الصغيرة يلي كانت بالصورة
const STK_TXT = Object.fromEntries((STICKERS.t || []).map(([k, n]) => [k, n]));
export function Sticker({ k, size }) {
  if (/^t\d\d$/.test(k) && STK_TXT[k]) return (
    <span className="stk" style={{ width: size, height: size }}>
      <img src={'/a/' + k + 'h.webp'} alt="" loading="lazy" />
      <span className="stkt" style={{ fontSize: size < 70 ? 9.5 : 12.5 }}>{STK_TXT[k]}</span>
    </span>
  );
  return <img src={img(k)} alt={t('ستيكر')} loading="lazy" style={{ width: size, height: size, objectFit: 'contain', display: 'block' }} />;
}
