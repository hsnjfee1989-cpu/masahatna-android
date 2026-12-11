import React, { useEffect, useState } from 'react';
import { useApp } from '../ctx.js';
import { ICON } from '../lib/catalog.js';
import { t } from '../i18n/index.js';

// تحدي اليوم: واحد بيتغيّر كل يوم، وجايزته للتنين
export const CH_TEXT = () => ({
  msgs: t('احكوا 500 رسالة بالشات اليوم'), msgs300: t('احكوا 300 رسالة بالشات اليوم'),
  love: t('قولوا لبعض «بحبك» 200 مرة اليوم'), love100: t('قولوا لبعض «بحبك» 100 مرة اليوم'),
  miss: t('قولوا لبعض «اشتقتلك» 100 مرة اليوم'), images: t('ابعتوا لبعض 20 صورة اليوم'),
  stickers: t('ابعتوا لبعض 50 ستيكر اليوم'), stickers20: t('ابعتوا لبعض 20 ستيكر اليوم'),
  heart_noon: t('عبّوا القلب التنين قبل الساعة 12 الضهر'), gifts_both: t('كل واحد يبعت هدية للتاني اليوم'),
  letters_both: t('كل واحد يبعت رسالة حب للتاني اليوم'), quiz_both: t('جاوبوا التنين على سؤال اليوم ونقّوا')
});

export default function ChallengeCard({ big }) {
  const { api, run, refresh, say, go, msgs } = useApp();
  const [c, setC] = useState(null);
  useEffect(() => { api.challengeToday().then(setC).catch(() => {}); }, [api, msgs.length]);
  if (!c) return null;
  const pct = Math.min(100, Math.round((c.progress / c.target) * 100));
  const done = c.progress >= c.target;
  const yesno = c.target === 1;
  const claim = async () => { const r = await run(() => api.challengeClaim()); if (r) { setC(r); await refresh(); say(t('أخدتو الجايزة! {n} عملة لكل واحد', { n: c.reward })); } };
  return (
    <div className="card row" style={{ padding: '12px 14px', alignItems: 'flex-start' }}>
      <img src={ICON.ch} alt="" style={{ width: big ? 52 : 58, height: big ? 52 : 58 }} />
      <div style={{ flex: 1 }}>
        <div className="between"><span className="ttl" style={{ fontSize: 18 }}>{t('تحدي اليوم')}</span><span className="tag" style={{ fontSize: 12, color: 'var(--gold-ink)' }}>+{c.reward} 🪙</span></div>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{CH_TEXT()[c.key] || c.key}</div>
        {!yesno && <div className="row" style={{ gap: 8, marginTop: 6 }}><div className="bar" style={{ flex: 1 }}><div style={{ width: pct + '%' }} /></div><span style={{ fontSize: 13, fontWeight: 800 }}>{Math.min(c.progress, c.target)} / {c.target}</span></div>}
        {c.claimed ? <div style={{ color: 'var(--green-ink)', fontWeight: 800, fontSize: 13, marginTop: 6 }}>✓ {t('خلصتوه وأخدتو الجايزة')}</div>
          : done ? <button className="pill gold" style={{ marginTop: 6, width: '100%', minHeight: 40 }} onClick={claim}>{t('خدوا الجايزة · {n} عملة لكل واحد', { n: c.reward })}</button>
          : <div className="mut" style={{ fontSize: 11, marginTop: 4 }}>{yesno ? t('بعد ما خلص') : t('بيتجدد بكرا تحدي جديد')}</div>}
        {big && !c.claimed && !done && <button className="pill soft" style={{ marginTop: 6, width: '100%', minHeight: 38 }} onClick={() => go('chat')}>{t('روح عالشات')}</button>}
      </div>
    </div>
  );
}
