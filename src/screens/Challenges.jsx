import React, { useState } from 'react';
import { useApp, daysBetween } from '../ctx.js';
import { ICON } from '../lib/catalog.js';
import ChallengeCard from './ChallengeCard.jsx';
import { WinRate } from './Games.jsx';
import { todayBeirut } from '../api/common.js';
import { t, lang } from '../i18n/index.js';
import { Gem } from '../App.jsx';

const nextIn = (date) => { const tdy = todayBeirut(); const y = +tdy.slice(0, 4); let d = y + date.slice(4); if (d < tdy) d = (y + 1) + date.slice(4); return daysBetween(tdy, d); };

export default function Challenges() {
  const { api, data, msgs, go, run, refresh, say } = useApp();
  const p = data.partner?.name || t('شريكك');
  const PRESETS = [t('عيد ميلادي'), t('عيد ميلاد {p}', { p }), t('ذكرى التعارف'), t('الخطوبة'), t('الزواج')];
  const [name, setName] = useState(''); const [date, setDate] = useState('');
  const occ = data.occasions || [];
  const cost = occ.length >= 3 ? 30 : 0;
  const list = occ.map((o) => ({ ...o, left: nextIn(o.date) })).sort((a, b) => a.left - b.left);
  const add = async () => {
    if (cost && (data.me.gems || 0) < cost) { say(t('بدك {c} جوهرة، معك {g}. كل إعلان بـ 10 جواهر', { c: cost, g: data.me.gems || 0 })); return; }
    const r = await run(() => api.addOccasion(name.trim(), date, 'custom'));
    if (r) { await refresh(); setName(''); setDate(''); say(t('انضافت المناسبة، وبتبين عند التنين')); }
  };
  return (
    <div className="pad">
      <ChallengeCard big />
      <ChWin />
      <button className="pill" style={{ minHeight: 50, fontSize: 16 }} onClick={() => go('games')}>🎮 {t('الألعاب')}</button>
      <div className="card row" style={{ padding: '12px 14px' }}>
        <div style={{ flex: 1 }}><div className="ttl" style={{ fontSize: 16 }}>{t('الـ Streak: {n} يوم', { n: data.couple.streak })}</div><div className="mut" style={{ fontSize: 12 }}>{t('كل يوم التنين بيعبّوا نص القلب. إذا انقطع، فيكن ترجعوه لحد 3 أيام بالجواهر.')}</div></div>
        <button className="pill soft" onClick={() => go('home')}>{t('القلب')}</button>
      </div>
    </div>
  );
}

function ChWin() {
  const { api, data } = useApp();
  const [h, setH] = React.useState(null);
  React.useEffect(() => { api.gamesHome().then(setH).catch(() => {}); }, [api]);
  return <WinRate home={h} pn={data.partner?.name || t('شريكك')} />;
}
