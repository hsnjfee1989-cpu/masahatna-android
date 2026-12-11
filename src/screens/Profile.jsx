import React, { useRef, useState } from 'react';
import { useApp } from '../ctx.js';
import { GIFTS, img, CAPS } from '../lib/catalog.js';
import { PHRASES_AR, PHRASES_EN, PHRASES_LONG } from '../lib/phrases.js';
import { t, itemName, lang } from '../i18n/index.js';
import { compressImage, niceError } from '../api/common.js';
import { Avatar, FramePanel, Chevron, CapTag } from '../App.jsx';

// صفحة البروفايل: الصورة، عيد الميلاد، آخر الهدايا وآخر رسايل الحب يلي وصلته
export default function Profile() {
  const { api, data, msgs, who, go, prev, run, refresh, say, setPanel } = useApp();
  const isMe = who === 'me';
  const p = isMe ? data.me : data.partner;
  const other = isMe ? data.partner : data.me;
  const [cap, setCap] = useState(p.caption || '');
  const [bd, setBd] = useState(p.birthday || '');
  const [allG, setAllG] = useState(false);
  const [openL, setOpenL] = useState(null);
  const [frames, setFrames] = useState(false);
  const [busy, setBusy] = useState(false);
  const file = useRef();
  // يلي وصل لهالشخص = يلي بعتو التاني
  const got = msgs.filter((m) => m.sender === other?.id);
  const gifts = got.filter((m) => m.kind === 'gift').reverse();
  const letters = got.filter((m) => m.kind === 'love').reverse().slice(0, 5);
  const pics = msgs.filter((m) => m.kind === 'image' && m.body && !m.deleted).reverse();
  const fmtD = (d) => (d ? new Intl.DateTimeFormat(lang(), { day: 'numeric', month: 'long' }).format(new Date(d)) : t('ما انضاف'));
  const onFile = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    setBusy(true);
    try { const blob = await compressImage(f, 512, 0.85); const url = await api.upload(blob, data.me.id); await api.updateMe({ avatar_url: url }); await refresh(); say(t('تغيّرت صورتك')); }
    catch (err) { say(niceError(err)); }
    setBusy(false); e.target.value = '';
  };
  return (
    <div>
      <div className="hdr" style={{ paddingTop: 12 }}>
        <button className="back" aria-label={t('رجوع')} onClick={() => go(prev && prev !== 'profile' ? prev : 'home')}><Chevron /></button>
        <div className="photo" style={{ width: 170, height: 170, margin: '28px auto 0' }}><Avatar p={p} size={170} frameId={p.frame_id} /></div>
        <div className="ttl" style={{ fontSize: 26, marginTop: 4 }}>{p.name}</div>
        {(p.caption || p.cap_id) ? <div style={{ margin: '4px auto 0', display: 'flex', justifyContent: 'center' }}><CapTag p={p} w={220} /></div> : null}
        <div className="mut" style={{ fontSize: 13, marginTop: 4 }}>{t('عيد الميلاد')}: {fmtD(p.birthday)}</div>
      </div>
      <div className="pad">
        {isMe && (
          <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input ref={file} type="file" accept="image/*" onChange={onFile} style={{ display: 'none' }} />
            <div className="grid2">
              <button className="pill soft" disabled={busy} onClick={() => file.current.click()}>{busy ? t('عم يرفع...') : t('غيّر الصورة')}</button>
              <button className="pill soft" onClick={() => setFrames((x) => !x)}>{t('غيّر الإطار')}</button>
            </div>
            <label className="label" htmlFor="capIn">{t('كلمتي: تحت صورتي بالرئيسية (قصيرة)')}</label>
            <div className="row" style={{ gap: 6 }}>
              <input id="capIn" className="input" maxLength={24} value={cap} onChange={(e) => setCap(e.target.value)} placeholder={t('مثلاً: سندك، أميرتك...')} />
              <button className="pill" onClick={async () => { await run(() => api.updateMe({ caption: cap.trim() })); await refresh(); say(t('انحفظت')); }}>{t('احفظ')}</button>
            </div>
            <CapStyle cap={cap} />
            <label className="label" htmlFor="bdIn">{t('عيد ميلادك')}</label>
            <div className="row" style={{ gap: 6 }}>
              <input id="bdIn" className="input" type="date" value={bd || ''} onChange={(e) => setBd(e.target.value)} />
              <button className="pill" onClick={async () => { await run(() => api.updateMe({ birthday: bd || null })); await refresh(); say(t('انحفظ')); }}>{t('احفظ')}</button>
            </div>
          </div>
        )}
        {frames && isMe && <div style={{ margin: '0 -12px' }}><FramePanel /></div>}
        <div className="between"><span className="ttl" style={{ fontSize: 17 }}>{t('الهدايا يلي وصلت')} ({gifts.length})</span>{gifts.length > 5 && <button onClick={() => setAllG((x) => !x)} style={{ border: 0, background: 'none', color: 'var(--deep)', fontWeight: 800, fontSize: 13 }}>{allG ? t('أقل') : t('عرض الكل')}</button>}</div>
        {gifts.length === 0 ? <div className="card mut" style={{ padding: 12, textAlign: 'center', fontSize: 13 }}>{t('بعد ما وصل هدايا')}</div> : (
          <div className={allG ? 'grid4' : 'chips'}>
            {(allG ? gifts : gifts.slice(0, 5)).map((m) => { const g = GIFTS[m.meta?.gift_id] || GIFTS[0]; return (
              <div key={m.id} className="card item" style={{ flexShrink: 0, width: allG ? 'auto' : 76, padding: 4 }}><img src={img(g[0])} alt="" style={{ width: 56, height: 56 }} /><div style={{ fontSize: 10, fontWeight: 800, lineHeight: 1.2 }}>{itemName(g[1], g[3])}</div></div>); })}
          </div>
        )}
        <div className="ttl" style={{ fontSize: 17 }}>{t('رسايل الحب يلي وصلت')}</div>
        {letters.length === 0 ? <div className="card mut" style={{ padding: 12, textAlign: 'center', fontSize: 13 }}>{t('بعد ما وصل رسايل')}</div> : <>
          <div className="chips">
            {letters.map((m) => <button key={m.id} className="lchip" style={{ borderColor: openL === m.id ? '#E73C6E' : undefined }} onClick={() => setOpenL(openL === m.id ? null : m.id)}>{m.body}</button>)}
          </div>
          {openL && <div className="env open pop" style={{ width: '100%' }}><div className="ttl" style={{ fontSize: 12 }}>{t('رسالة حب من {p}', { p: other?.name })}</div><div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.8, marginTop: 4 }}>{letters.find((m) => m.id === openL)?.body}</div></div>}
        </>}
        <div className="between"><span className="ttl" style={{ fontSize: 17 }}>📷 {t('صورنا')} ({pics.length})</span>{pics.length > 0 && <button onClick={() => go('photos')} style={{ border: 0, background: 'none', color: 'var(--deep)', fontWeight: 800, fontSize: 13 }}>{t('عرض الكل')}</button>}</div>
        {pics.length === 0 ? <div className="card mut" style={{ padding: 12, textAlign: 'center', fontSize: 13 }}>{t('بعد ما في صور. ابعتوا صور بالشات وبتتجمّع هون.')}</div> : (
          <div className="chips">{pics.slice(0, 8).map((m) => <button key={m.id} onClick={() => go('photos')} style={{ flexShrink: 0, width: 76, height: 76, border: 0, padding: 0, borderRadius: 12, overflow: 'hidden' }}><img src={m.body} alt={t('صورة')} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></button>)}</div>
        )}
        <div className="mut" style={{ fontSize: 11, textAlign: 'center' }}>{t('من آخر 200 رسالة بالشات')}</div>
      </div>
    </div>
  );
}

// تزيين الكلمة: جمل جاهزة + إطارات (ببلاش عادي، أو بعملات أو جواهر)
function CapStyle({ cap }) {
  const { api, data, run, refresh, say } = useApp();
  const [tab, setTab] = useState(null);
  const [ph, setPh] = useState(data.me.cap_phrase || '');
  const own = (id) => (data.owned || []).some((o) => o.owner === data.me.id && o.item_type === 'cap' && o.item_id === id);
  const ar = lang() === 'ar' || lang() === 'fa';
  const list = PHRASES_LONG.concat(ar ? PHRASES_AR.concat(PHRASES_EN) : PHRASES_EN.concat(PHRASES_AR));
  const savePh = async (x) => { setPh(x); await run(() => api.updateMe({ cap_phrase: x })); await refresh(); say(t('انحفظت')); };
  const useFrame = async (id) => { let ok = true; await run(async () => { try { await api.setCap(id); } catch (e) { ok = false; throw e; } }); if (ok) { await refresh(); say(t('تغيّر شكل كلمتك')); } };
  const buy = async (c, pay) => {
    const r = await run(() => api.buyCap(c[0], pay));
    if (r) { await run(() => api.setCap(c[0])); await refresh(); say(t('صار عندك «{g}»', { g: c[1] })); }
  };
  const preview = { ...data.me, caption: cap || data.me.caption };
  return (
    <>
      <label className="label" htmlFor="phIn">{t('جملتي: بالإطار براس الشات عند شريكي')}</label>
      <div className="row" style={{ gap: 6 }}>
        <input id="phIn" className="input" maxLength={80} value={ph} onChange={(e) => setPh(e.target.value)} placeholder={t('مثلاً: إنت كل دنيتي، إنت دقات قلبي...')} />
        <button className="pill" onClick={() => savePh(ph.trim())}>{t('احفظ')}</button>
      </div>
      {data.me.cap_id ? <div style={{ display: 'flex', justifyContent: 'center' }}><CapTag p={data.me} text={ph || cap || ''} w={240} /></div> : null}
      <div className="grid2">
        <button className={'pill ' + (tab === 'ph' ? '' : 'soft')} onClick={() => setTab(tab === 'ph' ? null : 'ph')}>💬 {t('جمل جاهزة')}</button>
        <button className={'pill ' + (tab === 'fr' ? '' : 'soft')} onClick={() => setTab(tab === 'fr' ? null : 'fr')}>✨ {t('إطارات الكلمة')}</button>
      </div>
      {tab === 'ph' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 260, overflowY: 'auto', padding: 2 }}>
          {list.map((x) => <button key={x} className={'pill ' + (ph === x ? '' : 'soft')} style={{ minHeight: 32, fontSize: 12, padding: '4px 10px', textAlign: 'start', lineHeight: 1.4 }} onClick={() => savePh(x)}>{x}</button>)}
        </div>
      )}
      {tab === 'fr' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="pick" style={{ padding: 10, borderColor: !data.me.cap_id ? '#E73C6E' : undefined }}>
            <div className="between"><span className="cap ro">{cap || t('كلمتك')}</span>
              {!data.me.cap_id ? <b style={{ color: 'var(--green-ink)', fontSize: 12 }}>{t('مستعمل')}</b> : <button className="pill soft" style={{ minHeight: 30, fontSize: 12 }} onClick={() => useFrame(0)}>{t('عادي · ببلاش')}</button>}</div>
          </div>
          <div className="grid2" style={{ gap: 8 }}>
            {[...CAPS].sort((a, b) => a[2] - b[2]).map((c) => {
              const o = own(c[0]), cur = data.me.cap_id === c[0];
              return (
                <div key={c[0]} className="card" style={{ padding: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, borderColor: cur ? '#E73C6E' : undefined }}>
                  <CapTag p={{ ...preview, cap_id: c[0] }} w={150} />
                  <div style={{ fontSize: 11, fontWeight: 800 }}>{c[1]}</div>
                  {cur ? <b style={{ color: 'var(--green-ink)', fontSize: 12 }}>{t('مستعمل')}</b> : o ? <button className="pill soft" style={{ minHeight: 30, fontSize: 12, width: '100%' }} onClick={() => useFrame(c[0])}>{t('استعمل')}</button> : (
                    <div className="row" style={{ gap: 4, width: '100%' }}>
                      <button className="pill" style={{ flex: 1, minHeight: 30, fontSize: 11, padding: 0 }} onClick={() => buy(c, 'coins')}>{c[2]} 🪙</button>
                      <button className="pill dark" style={{ flex: 1, minHeight: 30, fontSize: 11, padding: 0 }} onClick={() => buy(c, 'gems')}>{c[3]} 💎</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
