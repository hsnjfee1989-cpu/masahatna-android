import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../ctx.js';
import { t, lang } from '../i18n/index.js';
import { todayBeirut } from '../api/common.js';

export const CATS = [['morning', 'صباح الخير'], ['night', 'تصبح على خير'], ['love', 'بحبك'], ['miss', 'اشتقتلك'], ['sorry', 'اعتذار ومصالحة'], ['support', 'تشجيع ودعم'], ['thanks', 'امتنان وتقدير'], ['surprise', 'مفاجأة رومانسية']];
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export default function Letters() {
  const { api, data, run, refresh, say, go, loadMsgs } = useApp();
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(null);
  const [cat, setCat] = useState(() => (new Date().getHours() < 12 ? 'morning' : new Date().getHours() >= 21 ? 'night' : 'love'));
  const [pick, setPick] = useState(null);
  const p = data.partner?.name || t('شريكك');
  useEffect(() => { api.loveMessages().then(setAll).catch(() => setAll([])); }, [api]);
  // لغة الرسايل: لغة المستخدم، وإذا ما في منرجع للإنكليزي ثم للعربي
  const list = useMemo(() => {
    if (!all) return [];
    const by = (l) => all.filter((m) => m.lang === l && m.category === cat);
    const l = lang(); return by(l).length ? by(l) : by('en').length && l !== 'ar' ? by('en') : by('ar');
  }, [all, cat]);
  const today = list.length ? list[hash(todayBeirut() + cat) % list.length] : null;
  const send = async (m) => {
    if (data.me.coins < 10) { say(t('ما معك عملات كفاية، فيك تشوف إعلانات واربح')); return; }
    if (busy) return; setBusy(true);
    const r = await run(() => api.sendLove(m.id));
    setBusy(false);
    if (r) { await refresh(); await loadMsgs(); setPick(null); go('chat', { keepToast: true }); say(t('انبعتت رسالة الحب لـ {p}، رح يوصله تنبيه', { p })); }
  };
  return (
    <div className="pad">
      <div className="chips">
        {CATS.map(([k, l]) => <button key={k} className={'pill ' + (cat === k ? '' : 'soft')} style={{ flexShrink: 0, minHeight: 36, fontSize: 13 }} onClick={() => { setCat(k); setPick(null); }}>{t(l)}</button>)}
      </div>
      {!all && <div className="spin" />}
      {today && (
        <div className="card" style={{ padding: 14, background: 'var(--soft2)' }}>
          <div className="ttl" style={{ fontSize: 13 }}>{t('رسالة اليوم')} · {t(CATS.find((c) => c[0] === cat)[1])}</div>
          <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.7, margin: '6px 0 10px' }}>{today.text}</div>
          <button className="pill" style={{ width: '100%', minHeight: 44 }} onClick={() => send(today)}>{t('ابعتها لـ {p} · 10 عملات', { p })}</button>
        </div>
      )}
      {list.map((m) => (
        <button key={m.id} className="card" disabled={busy} onClick={() => send(m)} style={{ padding: 12, textAlign: 'start', color: 'inherit' }}>
          <div style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.7 }}>{m.text}</div>
          <div className="mut" style={{ fontSize: 11, marginTop: 4 }}>{t('كبسة وحدة بتبعتها · 10 عملات')}</div>
        </button>
      ))}
      <div className="mut" style={{ fontSize: 12, textAlign: 'center' }}>{t('بتوصل لـ {p} كظرف بيفتحه، مع تنبيه عالتلفون بلا ما يبين الكلام.', { p })}</div>
      <button className="pill soft" onClick={() => go('chat')}>{t('روح عالشات')}</button>
    </div>
  );
}
