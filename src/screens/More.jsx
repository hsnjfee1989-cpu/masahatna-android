import React, { useState } from 'react';
import { useApp } from '../ctx.js';
import { ICON } from '../lib/catalog.js';
import { t } from '../i18n/index.js';
import { LangPicker } from './Auth.jsx';
import { enablePush, pushState } from '../lib/push.js';
import { Gem, DEV_URL } from '../App.jsx';
import { theme, applyTheme } from '../lib/theme.js';
import { LockSettings, ChangePin, E2ECard, DeleteAccount, Contact } from './Security.jsx';

export default function More() {
  const { api, data, run, refresh, say, go, changeLang } = useApp();
  const [name, setName] = useState(data.me.name);
  const [ps, setPs] = useState(pushState());
  const [th, setTh] = useState(theme());
  const [pinOpen, setPinOpen] = useState(false);
  const pickTh = (m) => { applyTheme(m); setTh(m); };
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
  const share = t('جرّب تطبيق «مساحتنا» للكوبلز: {u}', { u: location.origin });
  const push = async () => {
    try { await enablePush(api); setPs('granted'); say(t('تفعّلت الإشعارات')); }
    catch (e) { setPs(pushState()); say(String(e?.message) === 'unsupported' ? (ios ? t('عالآيفون: ضيف التطبيق عالشاشة الرئيسية من Safari، وافتحه من هونيك وفعّل الإشعارات') : t('هالمتصفح ما بيدعم الإشعارات')) : t('لازم تسمح بالإشعارات من إعدادات المتصفح')); }
  };
  return (
    <div className="pad">
      <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="row"><img src={ICON.logo} alt="" style={{ width: 54, height: 54 }} /><div><div className="ttl" style={{ fontSize: 17 }}>{t('حسابي')}</div><div className="mut" style={{ fontSize: 12, direction: 'ltr', textAlign: 'start' }}>+{data.me.phone}</div></div>
          <div className="row" style={{ marginInlineStart: 'auto', gap: 4, fontWeight: 800 }}><img src={ICON.coin} alt="" style={{ width: 22 }} />{data.me.coins} <Gem />{data.me.gems || 0}</div></div>
        <label className="label" htmlFor="myn">{t('اسمي')}</label>
        <div className="row" style={{ gap: 6 }}><input id="myn" className="input" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} /><button className="pill" onClick={async () => { if (name.trim()) { await run(() => api.updateMe({ name: name.trim() })); await refresh(); say(t('انحفظ')); } }}>{t('احفظ')}</button></div>
        <button className="pill soft" onClick={() => go('profile', { who: 'me' })}>{t('صفحتي: الصورة، الإطار، عيد الميلاد')}</button>
        <div className="mut" style={{ fontSize: 12 }}>{t('مربوط مع {p} · الكود {c}', { p: data.partner?.name, c: data.couple.code })}</div>
      </div>
      <div className="card" style={{ padding: 14 }}>
        <div className="ttl" style={{ fontSize: 15, marginBottom: 8 }}>{t('شكل التطبيق')}</div>
        <div className="row" style={{ gap: 8 }}>
          <button className={'pill ' + (th === 'light' ? '' : 'ghost')} style={{ flex: 1 }} onClick={() => pickTh('light')}>☀️ {t('نهاري')}</button>
          <button className={'pill ' + (th === 'dark' ? 'dark' : 'ghost')} style={{ flex: 1 }} onClick={() => pickTh('dark')}>🌙 {t('ليلي')}</button>
        </div>
      </div>
      <div className="card" style={{ padding: 14 }}>
        <div className="ttl" style={{ fontSize: 15, marginBottom: 8 }}>{t('اللغة')}</div>
        <LangPicker onChange={(l) => { localStorage.setItem('mz-lang-set', '1'); changeLang(l); }} />
      </div>
      <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div className="ttl" style={{ fontSize: 15 }}>{t('الإشعارات')}</div>
        <div className="mut" style={{ fontSize: 12, lineHeight: 1.7 }}>{t('بيوصلك تنبيه عالتلفون لما يبعتلك شريكك شي، بلا ما يبين الكلام.')}</div>
        {ps === 'granted' ? <div style={{ color: 'var(--green-ink)', fontWeight: 800 }}>{t('مفعّلة')}</div> : <button className="pill" onClick={push}>{t('فعّل الإشعارات')}</button>}
      </div>
      <div className="card" style={{ padding: 14, background: '#E73C6E', border: 0, color: '#fff' }}>
        <div style={{ fontSize: 19, fontWeight: 800 }}>{t('مساحتنا Plus')} {data.me.plus ? '· ' + (data.me.plus_gift ? t('هدية لحد {d}', { d: String(data.me.plus_until || '').slice(0, 10) }) : t('مفعّل (تجربة)')) : ''}</div>
        <div style={{ fontSize: 13, lineHeight: 1.7, margin: '4px 0 10px' }}>{t('قلوب وإطارات مميزة، ستيكرات متحركة، وبلا إعلانات مفروضة. الأسعار تجريبية: 2.99$ بالشهر أو 24.99$ بالسنة.')}</div>
        <button className="pill" style={{ background: 'var(--w)', color: 'var(--deep)', width: '100%' }} onClick={() => go('store', { tab: 'p' })}>{t('شوف الباقات')}</button>
      </div>
      <div className="card">
        {(data.admin ? [[t('لوحة الإدارة'), () => go('admin'), ICON.stats]] : []).concat([[t('اشتراك Plus'), () => go('store', { tab: 'p' }), ICON.store], [t('المتجر'), () => go('store', { tab: 'h' }), ICON.store], [t('ابعت هدية'), () => go('store', { tab: 'g' }), ICON.store], [t('شوف إعلانات واربح'), () => go('ads'), ICON.coin], [t('كلماتنا والجوائز'), () => go('words', { wtab: 'w' }), ICON.stats], [t('سؤال اليوم'), () => go('quiz'), ICON.q]]).map(([l, f, ic]) => (
          <button key={l} onClick={f} className="between" style={{ width: '100%', padding: '12px 14px', border: 0, background: 'none', fontSize: 15, fontWeight: 700, color: 'var(--ink)', borderBottom: '1px solid #F6D2DD' }}><span>{l}</span><img src={ic} alt="" style={{ width: 30, height: 30 }} /></button>
        ))}
        <a href={'https://wa.me/?text=' + encodeURIComponent(share)} target="_blank" rel="noopener" className="between" style={{ padding: '12px 14px', fontSize: 15, fontWeight: 700, color: 'var(--ink)', textDecoration: 'none' }}><span>{t('شارك التطبيق مع رفقاتك')}</span><span style={{ color: '#25D366', fontWeight: 800 }}>WhatsApp</span></a>
      </div>
      {!standalone && (
        <div className="card" style={{ padding: 14 }}>
          <div className="ttl" style={{ fontSize: 15 }}>{t('حط التطبيق عالشاشة الرئيسية')}</div>
          <div style={{ fontSize: 13, lineHeight: 1.8 }}>{ios ? t('من Safari: كبّس زر المشاركة (المربع مع السهم) وبعدين «Add to Home Screen».') : t('من Chrome: كبّس النقاط التلاتة فوق وبعدين «Add to Home screen» أو «Install app».')}</div>
        </div>
      )}
      <Contact api={api} say={say} name={data.me.name} />
      <div className="ttl" style={{ fontSize: 17, marginTop: 4 }}>🛡️ {t('الحماية')}</div>
      <LockSettings say={say} />
      <E2ECard api={api} />
      {pinOpen ? <div className="card" style={{ padding: 14 }}><ChangePin api={api} onDone={() => { setPinOpen(false); say(t('تغيّر الرمز')); }} onCancel={() => setPinOpen(false)} /></div>
        : <button className="pill soft" onClick={() => setPinOpen(true)}>🔑 {t('غيّر رمز الدخول')}</button>}
      <button className="pill ghost" onClick={() => go('privacy')}>📄 {t('سياسة الخصوصية')}</button>
      <button className="pill ghost" onClick={async () => { await api.logout(); location.reload(); }}>{t('طلوع من الحساب')}</button>
      <DeleteAccount api={api} />
      <div className="mut" style={{ fontSize: 11, textAlign: 'center' }}>{t('مساحتنا · نسخة تجربة 0.2')}</div>
      <a className="ad" href={DEV_URL} target="_blank" rel="noopener" style={{ borderRadius: 14, padding: 10 }}>{t('برمجة حسن جعفر · بدك تطبيق؟')}</a>
    </div>
  );
}
