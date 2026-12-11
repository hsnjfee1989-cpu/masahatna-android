import React, { useEffect, useState } from 'react';
import { useApp, isToday } from '../ctx.js';
import { ICON, GIFTS, img } from '../lib/catalog.js';
import { readyCount } from '../lib/awards.js';
import { t, itemName, lang } from '../i18n/index.js';
import { Gem } from '../App.jsx';
import ChallengeCard from './ChallengeCard.jsx';

export function todayLove(msgs, words) {
  const love = (words || []).find((w) => w.rx === 'love');
  if (!love) return 0;
  return msgs.filter((m) => isToday(m.created_at)).reduce((a, m) => a + ((m.counts || {})[love.id] || 0), 0);
}
export const qText = (q) => (q ? (lang() !== 'ar' && q.i18n && (q.i18n[lang()] || q.i18n.en)) || q.text : '...');

export default function Home() {
  const { api, data, msgs, go, run, refresh, say } = useApp();
  const [q, setQ] = useState(null);
  useEffect(() => { api.todayQuestion().then(setQ).catch(() => {}); }, [api]);
  const love = todayLove(msgs, data.words);
  const ready = readyCount(data);
  const p = data.partner?.name || t('شريكك');
  const qHint = !q ? '...' : !q.my_self ? t('اكتب جوابك، وبيوصل لـ {p} مع خيارات لينقّي', { p }) : q.partner_self_done && !q.my_guess ? t('{p} جاوب، نقّي شو جاوب', { p }) : !q.partner_self_done ? t('جاوبت، ناطرين {p}', { p }) : t('شوف النتيجة');
  const send = async (i) => { const r = await run(() => api.sendGift(i)); if (r) { await refresh(); say(t('انبعتت «{g}» لـ {p}', { g: itemName(GIFTS[i][1], GIFTS[i][3]), p })); } };
  return (
    <div className="pad">
      <div className="grid3">
        {[['🎁', t('ابعت هدية'), () => go('store', { tab: 'g' })], ['🛍️', t('المتجر'), () => go('store', { tab: 'h' })], ['👑', t('اشتراك Plus'), () => go('store', { tab: 'p' })]].map(([e, l, f]) => (
          <button key={l} className="card" style={{ padding: '10px 4px', color: 'inherit', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }} onClick={f}><span style={{ fontSize: 26 }}>{e}</span><b style={{ fontSize: 13 }}>{l}</b></button>
        ))}
      </div>
      {ready > 0 && <button className="pill gold" style={{ minHeight: 44 }} onClick={() => go('words', { wtab: 'a' })}>{t('{n} جوائز ناطرتكن · خدوها', { n: ready })}</button>}
      <div className="card row" style={{ padding: '12px 14px' }}>
        <img src={ICON.q} alt="" style={{ width: 58, height: 58 }} />
        <div style={{ flex: 1 }}>
          <div className="ttl" style={{ fontSize: 18 }}>{t('سؤال اليوم')}</div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{qText(q)}</div>
          <div className="mut" style={{ fontSize: 12 }}>{qHint}</div>
          <button className="pill soft" style={{ marginTop: 6, width: '100%' }} onClick={() => go('quiz')}>{t('افتح السؤال')}</button>
        </div>
      </div>
      <ChallengeCard />
      <button className="card row" style={{ padding: '12px 14px', color: 'inherit', textAlign: 'start' }} onClick={() => go('games')}><span style={{ fontSize: 34 }}>🎮</span><div style={{ flex: 1 }}><div className="ttl" style={{ fontSize: 17 }}>{t('العبوا سوا')}</div><div className="mut" style={{ fontSize: 12 }}>{t('قلب ووردة، وصّل 4، حجر ورقة مقص، والذاكرة')}</div></div></button>
      <button className="card row" style={{ padding: '12px 14px', color: 'inherit', textAlign: 'start', background: 'var(--soft2)' }} onClick={() => go('letters')}>
        <span style={{ width: 54, height: 54, borderRadius: 16, background: '#E73C6E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" aria-hidden="true"><path d="M3 7l9 6 9-6M3 7v10h18V7H3z" /></svg></span>
        <div style={{ flex: 1 }}><div className="ttl" style={{ fontSize: 17 }}>{t('رسالة اليوم')}</div><div className="mut" style={{ fontSize: 12 }}>{t('ابعت رسالة حب جاهزة لـ {p} بـ 10 عملات', { p })}</div></div>
      </button>
      <div className="between"><span className="ttl" style={{ fontSize: 18 }}>{t('هدايا للكوبلز')}</span><button onClick={() => go('store', { tab: 'g' })} style={{ border: 0, background: 'none', color: 'var(--deep)', fontWeight: 800, fontSize: 13 }}>{t('عرض الكل (48)')}</button></div>
      <div className="grid4">
        {[1, 3, 5, 6].map((i) => (
          <div key={i} className="card item" style={{ padding: '6px 4px' }}>
            <img src={img(GIFTS[i][0])} alt="" style={{ width: 60, height: 60 }} />
            <div className="nm" style={{ fontSize: 11, height: 28 }}>{itemName(GIFTS[i][1], GIFTS[i][3])}</div>
            <button className="pill" style={{ width: '100%', minHeight: 30, fontSize: 11, padding: 0 }} onClick={() => send(i)}>{t('{n} عملة', { n: GIFTS[i][2] })}</button>
          </div>
        ))}
      </div>
      <button className="card row" style={{ padding: '10px 14px', color: 'inherit', textAlign: 'start', background: 'var(--warm)', borderColor: '#F6C453' }} onClick={() => go('ads')}>
        <img src={ICON.coin} alt="" style={{ width: 54, height: 54 }} />
        <div style={{ flex: 1 }}><div className="ttl" style={{ fontSize: 16 }}>{t('شوف إعلانات واربح')}</div><div className="mut" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>{t('عملات وجواهر')} <Gem s={14} /></div></div>
      </button>
      <button className="card row" style={{ padding: '10px 14px', color: 'inherit', textAlign: 'start' }} onClick={() => go('store')}>
        <img src={ICON.store} alt="" style={{ width: 54, height: 54 }} />
        <div style={{ flex: 1 }}><div className="ttl" style={{ fontSize: 16 }}>{t('متجر مساحتنا')}</div><div className="mut" style={{ fontSize: 12 }}>{t('30 قلب Streak · 30 إطار · 60 ستيكر · 48 هدية')}</div></div>
      </button>
    </div>
  );
}
