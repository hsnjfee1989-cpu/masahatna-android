import React from 'react';
import { useApp, owns, priceOf, tagOf } from '../ctx.js';
import { FRAMES, HEARTS, GIFTS, STICKERS, img, ICON } from '../lib/catalog.js';
import { t, itemName } from '../i18n/index.js';

export default function Store() {
  const { api, data, run, refresh, say, acquire, go, storeTab, setStoreTab } = useApp();
  const tab = storeTab || 'h';
  const p = data.partner?.name || t('شريكك');
  const hint = { c: t('اشتري عملات وابعت هدايا أحلى'), p: t('باقات الاشتراك: كل المميز مفتوح لإلك'), h: t('القلب بالنص بين صوركن. كل واحد بيعبّي نصّه، وبيبين عند التنين'), f: t('الإطار بينحط على صورتك، وبيشوفه {p}', { p }), k: t('الستيكرات بتنبعت بالشات، والحزمة بتنفتح للتنين'), g: t('الهدية بتوصل لـ {p} بالشات', { p }) }[tab];
  const btn = (pr, own, cur) => cur ? [t('مستعمل'), 'var(--green-s)', 'var(--green-ink)'] : own ? [t('استعمل'), 'var(--soft)', 'var(--deep)'] : [tagOf(pr, false, false)[0], pr === 'plus' ? '#F6C453' : pr === 'ad' ? '#3D1A47' : '#E73C6E', pr === 'plus' ? '#2A1630' : '#fff'];
  let items = [];
  if (tab === 'h') items = HEARTS.map((h, i) => { const own = owns(data, 'heart', i), cur = data.couple.heart_id === i; const [tx, bg, fg] = btn(priceOf(data, 'heart', i), own, cur);
    return { key: i, src: img(h[0]), name: itemName(h[1], h[4]), tx, bg, fg, cur, act: async () => { if (await acquire('heart', i)) { await run(() => api.setHeart(i, data.couple.heart_mode, data.couple.heart_word)); await refresh(); } } }; });
  if (tab === 'f') items = FRAMES.map((f, i) => { const own = owns(data, 'frame', i), cur = data.me.frame_id === i; const [tx, bg, fg] = btn(priceOf(data, 'frame', i), own, cur);
    return { key: i, src: img(f[0]), name: itemName(f[1], f[4]), tx, bg, fg, cur, act: async () => { if (await acquire('frame', i)) { await run(() => api.setFrame(i)); await refresh(); } } }; });
  if (tab === 'g') items = GIFTS.map((g, i) => ({ key: i, src: img(g[0]), name: itemName(g[1], g[3]), tx: t('ابعت · {n}', { n: g[2] }), bg: data.me.coins < g[2] ? '#B9A1AA' : '#E73C6E', fg: '#fff',
    act: async () => { const r = await run(() => api.sendGift(i)); if (r) { await refresh(); say(t('انبعتت «{g}» لـ {p}', { g: itemName(g[1], g[3]), p })); } } }));
  const packs = [{ id: 0, name: t('إيموجي القلب'), sub: t('24 ستيكر ثابت'), list: STICKERS.e }, { id: 1, name: t('كلام بالقلب'), sub: t('18 ستيكر مكتوب ومتحرك'), list: STICKERS.t }, { id: 2, name: t('قلوب متحركة'), sub: t('18 ستيكر متحرك'), list: STICKERS.a }];
  return (
    <div className="pad">
      <div className="tabs" style={{ gridTemplateColumns: 'repeat(6,1fr)', fontSize: 12 }}>
        {[['p', 'Plus 👑'], ['c', t('عملات')], ['g', t('هدايا')], ['h', t('قلوب')], ['f', t('إطارات')], ['k', t('ستيكرات')]].map(([k, l]) => <button key={k} className={'tab' + (tab === k ? ' on' : '')} onClick={() => setStoreTab(k)}>{l}</button>)}
      </div>
      <div className="mut" style={{ fontSize: 12, textAlign: 'center' }}>{hint}</div>
      {tab !== 'p' && tab !== 'c' && <button className="pill" style={{ minHeight: 38, fontSize: 13, background: 'var(--warm)', color: 'var(--gold-ink)', border: '1.5px solid #F6C453' }} onClick={() => go('ads')}>{t('ما معك عملات كفاية؟ شوف إعلانات واربح')}</button>}
      {tab === 'p' ? <PlusPage /> : tab === 'c' ? <CoinsPage /> : tab === 'k' ? packs.map((pk) => {
        const own = owns(data, 'stk', pk.id) || (pk.id === 2 && data.me.plus); const pr = priceOf(data, 'stk', pk.id);
        return (
          <div key={pk.id} className="card" style={{ padding: 12 }}>
            <div className="between"><div><div className="ttl" style={{ fontSize: 16 }}>{pk.name}</div><div className="mut" style={{ fontSize: 12 }}>{pk.sub}</div></div>
              <button className={'pill ' + (own ? 'soft' : pr === 'plus' ? 'gold' : pr === 'ad' ? 'dark' : '')} style={{ minHeight: 36, fontSize: 13 }} onClick={() => !own && acquire('stk', pk.id)}>{own ? t('مفتوحة') : tagOf(pr, false, false)[0]}</button></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 2, marginTop: 8 }}>{pk.list.slice(0, 6).map(([k]) => <img key={k} src={img(k)} alt="" loading="lazy" style={{ width: '100%' }} />)}</div>
          </div>);
      }) : (
        <div className="grid3">
          {items.map((it) => (
            <div key={it.key} className="card item" style={{ borderColor: it.cur ? '#E73C6E' : undefined }}>
              <img src={it.src} alt="" loading="lazy" style={{ width: 84, height: 84, objectFit: 'contain' }} />
              <div className="nm">{it.name}</div>
              <button className="pill" style={{ width: '100%', minHeight: 32, fontSize: 12, padding: 0, background: it.bg, color: it.fg }} onClick={it.act}>{it.tx}</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PlusPage() {
  const { api, data, run, refresh, say } = useApp();
  const me = data.me;
  const perks = [t('500 جوهرة و10,000 عملة كل شهر'), t('كل شي بينفتح بإعلان، مفتوح إلك بلا إعلان'), t('كل القلوب والإطارات المميزة'), t('حزمة الستيكرات المتحركة'), t('شارة Plus على حسابك')];
  const plans = [['month', t('شهري'), '$2.99', t('بالشهر'), ''], ['year', t('سنوي'), '$24.99', t('بالسنة · نفس الهدية كل شهر'), t('وفّر 30%')]];
  const buy = () => say(t('الدفع الحقيقي رح ينفتح قريباً. هلق فيك تجرّب Plus ببلاش.'), !me.plus);
  return (
    <>
      {me.plus && <div className="card" style={{ padding: 12, background: 'var(--green-s)', borderColor: '#9AD6B0', fontWeight: 800 }}>
        {me.plus_gift ? t('عندك Plus هدية 🎁 لحد {d}', { d: String(me.plus_until || '').slice(0, 10) }) : t('Plus مفعّل عندك')}
      </div>}
      <div className="card" style={{ padding: 14, background: 'linear-gradient(135deg,#E73C6E,#9C1B4E)', border: 0, color: '#fff' }}>
        <div style={{ fontSize: 22, fontWeight: 800 }}>👑 {t('مساحتنا Plus')}</div>
        {perks.map((p) => <div key={p} style={{ fontSize: 14, marginTop: 6 }}>✓ {p}</div>)}
      </div>
      <div className="grid2">
        {plans.map(([k, n, pr, per, save]) => (
          <button key={k} className="card" onClick={buy} style={{ padding: 14, color: 'inherit', borderColor: k === 'year' ? '#F6C453' : undefined, borderWidth: k === 'year' ? 2 : undefined, position: 'relative' }}>
            {save && <span className="badge" style={{ position: 'absolute', top: -8, insetInlineEnd: 8, background: '#F6C453', color: 'var(--ink)' }}>{save}</span>}
            <div style={{ fontWeight: 800, fontSize: 15 }}>{n}</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--deep)' }}>{pr}</div>
            <div className="mut" style={{ fontSize: 12 }}>{per}</div>
          </button>
        ))}
      </div>
      {!me.plus && <button className="pill gold" style={{ minHeight: 46 }} onClick={async () => { const r = await run(() => api.trialPlus()); if (r) { await refresh(); say(t('تفعّل Plus تجريبياً: كل المميز صار مفتوح')); } }}>{t('جرّب Plus ببلاش')}</button>}
    </>
  );
}

function CoinsPage() {
  const { data, say, go } = useApp();
  const packs = [[1000, '$0.99', ''], [5000, '$3.99', t('الأكتر طلباً')], [12000, '$7.99', t('+20% زيادة')], [30000, '$14.99', t('أحسن قيمة')]];
  return (
    <>
      <div className="card row" style={{ padding: 12, gap: 8, fontWeight: 800 }}><img src={ICON.coin} alt="" style={{ width: 28 }} />{t('معك {n} عملة', { n: data.me.coins.toLocaleString('en') })}</div>
      <div className="grid2">
        {packs.map(([n, pr, tag]) => (
          <button key={n} className="card" onClick={() => say(t('الدفع الحقيقي رح ينفتح قريباً. هلق فيك تربح عملات من الإعلانات.'))} style={{ padding: 14, color: 'inherit', position: 'relative', borderColor: tag ? '#F6C453' : undefined, borderWidth: tag ? 2 : undefined }}>
            {tag && <span className="badge" style={{ position: 'absolute', top: -8, insetInlineEnd: 8, background: '#F6C453', color: 'var(--ink)' }}>{tag}</span>}
            <img src={ICON.coin} alt="" style={{ width: 40, height: 40 }} />
            <div style={{ fontSize: 20, fontWeight: 800 }}>{n.toLocaleString('en')}</div>
            <div className="pill" style={{ marginTop: 6, minHeight: 34, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{pr}</div>
          </button>
        ))}
      </div>
      <button className="pill soft" onClick={() => go('ads')}>{t('أو اربح عملات ببلاش من الإعلانات')}</button>
    </>
  );
}
