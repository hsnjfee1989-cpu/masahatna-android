import React from 'react';
import { useApp } from '../ctx.js';
import { ICON } from '../lib/catalog.js';
import { todayBeirut } from '../api/common.js';
import { t } from '../i18n/index.js';
import { Gem } from '../App.jsx';

export default function Ads() {
  const { api, data, run, refresh, say, watchAd } = useApp();
  const w = data.me.ads_day === todayBeirut() ? data.me.ads_count : 0, CAP = 10;
  const STEPS = [[1, t('20 عملة + 10 جواهر'), t('لكل إعلان')], [2, t('كمان 20 عملة + 10 جواهر'), t('كمّل')], [3, t('إطار «توهج نيون وردي»'), t('بيصير إلك')], [4, t('قلب Streak نابض'), t('للجوز')], [5, t('50 عملة زيادة'), t('مكافأة الخمس إعلانات')]];
  const start = async () => {
    if (w >= CAP) return;
    if (!(await watchAd(t('المكافأة')))) return;
    const r = await run(() => api.adReward());
    if (!r) return;
    await refresh();
    say(t('خدت 20 عملة و10 جواهر') + (r.bonus ? ' + ' + r.bonus : '') + (r.extra === 'frame2' ? ' + ' + t('إطار نيون') : '') + (r.extra === 'heart10' ? ' + ' + t('قلب نابض للجوز') : ''));
  };
  return (
    <div className="pad">
      <div className="card" style={{ padding: 14, textAlign: 'center' }}>
        <div className="row" style={{ justifyContent: 'center', gap: 14 }}><img src={ICON.coin} alt="" style={{ width: 56, height: 56 }} /><Gem s={50} /></div>
        <div className="ttl" style={{ fontSize: 18 }}>{t('إعلانات اليوم: {a} من {b}', { a: w, b: CAP })}</div>
        <div className="mut" style={{ fontSize: 12, lineHeight: 1.7 }}>{t('الجواهر بترجّعلكن الـ Streak إذا انقطع (يوم 10، يومين 50، 3 أيام 100)، وبتضيفوا فيها مناسبات زيادة.')}</div>
        <div className="bar" style={{ margin: '10px 0' }}><div style={{ width: Math.min(100, (w / 5) * 100) + '%', background: '#F6C453' }} /></div>
        <button className="pill" style={{ width: '100%', minHeight: 48, fontSize: 16 }} disabled={w >= CAP} onClick={start}>{w >= CAP ? t('خلصت إعلانات اليوم، رجاع بكرا') : t('شوف إعلان')}</button>
      </div>
      <div className="ttl" style={{ fontSize: 17 }}>{t('مكافآت المراحل')}</div>
      {STEPS.map(([n, tx, sub]) => { const got = w >= n; return (
        <div key={n} className="card row" style={{ padding: '10px 14px', borderColor: w + 1 === n ? '#E73C6E' : undefined }}>
          <span style={{ flexShrink: 0, width: 34, height: 34, borderRadius: '50%', background: got ? '#2F855A' : '#E9B8C8', color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{n}</span>
          <div style={{ flex: 1 }}><div style={{ fontSize: 15, fontWeight: 800 }}>{tx}</div><div className="mut" style={{ fontSize: 12 }}>{sub}</div></div>
          <span className="tag" style={{ fontSize: 12, color: got ? '#2F855A' : '#C2185B' }}>{got ? t('أخدتها') : w + 1 === n ? t('الجاية') : t('بعد {n}', { n: n - w })}</span>
        </div>); })}
      <div className="mut" style={{ fontSize: 12, textAlign: 'center', lineHeight: 1.7 }}>{t('هيدي إعلانات تجريبية. بالنسخة الحقيقية بتكون من AdMob، والمكافأة بتنعطى بس بعد ما يأكد المزود إنه الإعلان خلص.')}</div>
    </div>
  );
}
