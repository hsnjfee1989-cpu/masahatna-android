import React, { useState } from 'react';
import { useApp, fmt } from '../ctx.js';
import { ALSO, varsFor } from '../lib/words.js';
import { awardGroups } from '../lib/awards.js';
import { t } from '../i18n/index.js';

export default function Words() {
  const { api, data, run, refresh, say, wtab, setWtab } = useApp();
  const tab = wtab || 'w';
  const [edit, setEdit] = useState(null);
  const [editText, setEditText] = useState('');
  const [nw, setNw] = useState('');
  const [alt, setAlt] = useState('');
  const words = data.words || [];
  const also = (w) => w.rx !== 'gen' ? ALSO[w.rx] + (w.rx === 'love' ? " · je t'aime · te amo · ti amo" : '') : (w.vars || []).filter((v) => v !== w.label.replace(/^يا\s*/, '')).slice(0, 6).join(' · ') || 'بس متل ما هي';

  const add = async (label, vars) => {
    if (words.some((w) => w.label === label)) { say(t('هالكلمة موجودة')); return false; }
    const r = await run(() => api.addWord(label, vars));
    if (r) await refresh();
    return !!r;
  };
  const replace = async (w) => {
    const t2 = editText.trim(); if (!t2) return;
    if (await add(t2, varsFor(t2))) { await run(() => api.delWord(w.id)); await refresh(); setEdit(null); say(t('صارت «{a}» مكان «{b}»، والعداد بلّش من جديد', { a: t2, b: w.label })); }
  };
  const groups = awardGroups(data);
  const claim = async (key, n, r) => { const x = await run(() => api.claimAward(key)); if (x) { await refresh(); say(t('مبروك! وصلتو {n} وخدتو {r} عملة', { n: fmt(n), r })); } };

  return (
    <div className="pad">
      <div className="tabs" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <button className={'tab' + (tab === 'w' ? ' on' : '')} onClick={() => setWtab('w')}>{t('كلماتنا')}</button>
        <button className={'tab' + (tab === 'a' ? ' on' : '')} onClick={() => setWtab('a')}>{t('الجوائز')}</button>
      </div>
      {tab === 'w' && <>
        <div className="mut" style={{ fontSize: 12, textAlign: 'center', lineHeight: 1.7 }}>{t('كل كلمة هون بتنعدّ لحالها من الشات، بالعربي وبلغة النت، ومن التنين. فيكن تضيفوا كلمات أو تبدلوها، مثلاً «اشتقتلك» تصير «عيوني».')}</div>
        {words.map((w) => (
          <div key={w.id} className="card" style={{ padding: '12px 14px' }}>
            {edit !== w.id ? <>
              <div className="between">
                <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 18, fontWeight: 800 }}>{t(w.label)}</div><div className="mut" style={{ fontSize: 11, direction: 'ltr', textAlign: 'right' }}>{also(w)}</div></div>
                <div className="ttl" style={{ fontSize: 20 }}>{fmt(w.count)}</div>
              </div>
              {w.fixed
                ? <div style={{ marginTop: 6, fontSize: 11, fontWeight: 800, color: 'var(--gold-ink)' }}>{t('كلمة تحدي اليوم، ما بتتغير')}</div>
                : <div className="row" style={{ gap: 6, marginTop: 8 }}>
                    <button className="pill soft" style={{ flex: 1, minHeight: 34, fontSize: 13 }} onClick={() => { setEdit(w.id); setEditText(w.label); }}>{t('بدّلها بكلمة تانية')}</button>
                    <button className="pill ghost" style={{ minHeight: 34, fontSize: 13 }} onClick={async () => { if (confirm(t('أكيد بدك تشيل «{w}»؟ بيروح عدّادها', { w: w.label }))) { await run(() => api.delWord(w.id)); await refresh(); } }}>{t('شيلها')}</button>
                  </div>}
            </> : <>
              <label className="ttl" htmlFor={'ed' + w.id} style={{ fontSize: 13 }}>{t('بدّل «{w}» بـ:', { w: w.label })}</label>
              <div className="row" style={{ gap: 6, marginTop: 6 }}>
                <input id={'ed' + w.id} className="input" maxLength={20} value={editText} onChange={(e) => setEditText(e.target.value)} />
                <button className="pill" onClick={() => replace(w)}>{t('احفظ')}</button>
                <button className="pill ghost" onClick={() => setEdit(null)}>{t('لا')}</button>
              </div>
              <div className="mut" style={{ fontSize: 11, marginTop: 4 }}>{t('العداد بيبلش من صفر للكلمة الجديدة')}</div>
            </>}
          </div>
        ))}
        <div className="card" style={{ padding: '12px 14px', borderStyle: 'dashed', borderColor: '#E73C6E', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="between"><span className="ttl" style={{ fontSize: 15 }}>{t('ضيف كلمة')}</span><span className="mut" style={{ fontSize: 12 }}>{t('{n} باقيين من 8', { n: 8 - words.length })}</span></div>
          <label className="sr" htmlFor="nw">{t('الكلمة')}</label>
          <input id="nw" className="input" maxLength={20} value={nw} onChange={(e) => setNw(e.target.value)} placeholder={t('مثلاً: يا روحي، عيوني، قلبي، تقبرني')} />
          <label className="sr" htmlFor="na">{t('طرق كتابة تانية')}</label>
          <input id="na" className="input" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder={t('طرق كتابة تانية (اختياري): ro7i, rou7i')} style={{ direction: 'ltr', textAlign: 'right', fontSize: 14 }} />
          <div className="mut" style={{ fontSize: 11, lineHeight: 1.6 }}>{t('الكلمات المعروفة (روحي، عيوني، قلبي، حياتي، حبيبي، تقبرني...) بيعرف لغة النت تبعها لحاله')}</div>
          <button className="pill" style={{ minHeight: 44 }} disabled={!nw.trim() || words.length >= 8} onClick={async () => { const t3 = nw.trim(); if (await add(t3, varsFor(t3, alt))) { setNw(''); setAlt(''); say(t('انضافت «{w}»', { w: t3 })); } }}>{t('ضيف')}</button>
        </div>
      </>}
      {tab === 'a' && <>
        <div className="mut" style={{ fontSize: 12, textAlign: 'center' }}>{t('وصلوا للأرقام وخدوا عملات. الجايزة بياخدها أول واحد بيكبس.')}</div>
        {groups.map((g) => (
          <div key={g.id} className="card" style={{ padding: '12px 14px' }}>
            <div className="between"><span style={{ fontSize: 16, fontWeight: 800 }}>{g.title.startsWith('«') ? '«' + t(g.title.slice(1, -1)) + '»' : t(g.title)}</span><span className="ttl" style={{ fontSize: 15 }}>{fmt(g.val)} {t(g.unit)}</span></div>
            <div className="bar" style={{ height: 8, margin: '6px 0 4px' }}><div style={{ width: g.w + '%', background: '#F6C453' }} /></div>
            <div className="mut" style={{ fontSize: 11 }}>{g.next ? t('الجايزة الجاية عند {n} (+{r} عملة)', { n: fmt(g.next[0]), r: g.next[1] }) : t('خلّصتو كل المراحل')}</div>
            <div className="grid4" style={{ gap: 4, marginTop: 8 }}>
              {g.rows.map((r) => (
                <button key={r.key} onClick={() => r.reached && !r.got && claim(r.key, r.n, r.r)}
                  style={{ border: 0, borderRadius: 12, padding: '6px 2px', background: r.got ? 'var(--green-s)' : r.reached ? '#F6C453' : 'var(--line)', color: r.got ? 'var(--green-ink)' : r.reached ? '#2A1630' : '#9B7D88', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                  <span style={{ fontSize: 13, fontWeight: 800 }}>{fmt(r.n)}</span><span style={{ fontSize: 11, fontWeight: 800 }}>{t('+{r} عملة', { r: r.r })}</span><span style={{ fontSize: 10, fontWeight: 700 }}>{r.got ? t('انأخدت') : r.reached ? t('خود الجايزة') : t('ما وصلتو')}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </>}
    </div>
  );
}
