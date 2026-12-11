import React, { useState } from 'react';
import { niceError } from '../api/common.js';
import { ICON } from '../lib/catalog.js';
import { COUNTRIES, flag, countryName, guessCountry } from '../lib/countries.js';
import { t, LANGS, lang } from '../i18n/index.js';

export const digits = (s) => String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g, '');

export function LangPicker({ onChange }) {
  return (
    <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap', gap: 6 }}>
      {LANGS.map(([k, n]) => <button key={k} type="button" className={'pill ' + (lang() === k ? '' : 'soft')} style={{ minHeight: 32, fontSize: 12, padding: '0 10px' }} onClick={() => onChange(k)}>{n}</button>)}
    </div>
  );
}

export default function Auth({ api, onDone, changeLang, onPrivacy }) {
  const [tab, setTab] = useState('reg');
  const [name, setName] = useState('');
  const [cc, setCc] = useState(guessCountry());
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const dial = (COUNTRIES.find(([c]) => c === cc) || ['LB', '961'])[1];
  const list = [...COUNTRIES].sort((a, b) => countryName(a[0], lang()).localeCompare(countryName(b[0], lang()), lang()));

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    let ph = digits(phone); if (ph.startsWith('00')) ph = ph.slice(2); if (ph.startsWith(dial) && ph.length > dial.length + 6) ph = ph.slice(dial.length); ph = ph.replace(/^0+/, '');
    const p = digits(pin);
    if (tab === 'reg' && !name.trim()) return setErr(t('اكتب اسمك'));
    if (ph.length < 6 || ph.length > 12) return setErr(t('اكتب رقم تلفون صحيح'));
    if (tab === 'reg' ? p.length !== 6 : p.length !== 4 && p.length !== 6) return setErr(t('الرمز لازم يكون 6 أرقام'));
    if (tab === 'reg' && p !== digits(pin2)) return setErr(t('الرمز مش متطابق'));
    if (tab === 'reg' && (/^(\d)\1{5}$/.test(p) || p === '123456' || p === '654321')) return setErr(t('الرمز سهل كتير، اختار غيره'));
    setBusy(true);
    try {
      if (tab === 'reg') await api.register({ name: name.trim(), phone: dial + ph, pin: p });
      else await api.login({ phone: dial + ph, pin: p });
      if (tab === 'reg') api.updateMe({ lang: lang() }).catch(() => {});
      await onDone();
    } catch (x) { setErr(niceError(x)); }
    setBusy(false);
  };

  return (
    <form className="center" onSubmit={submit}>
      <img src={ICON.logo} alt="" style={{ width: 100, height: 100, margin: '0 auto' }} />
      <div style={{ textAlign: 'center' }}>
        <div className="ttl" style={{ fontSize: 30 }}>{t('مساحتنا')}</div>
        <div className="mut">{t('مساحة خاصة إلك ولشريكك')}</div>
      </div>
      <LangPicker onChange={changeLang} />
      <div className="tabs" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <button type="button" className={'tab' + (tab === 'reg' ? ' on' : '')} onClick={() => { setTab('reg'); setErr(''); }}>{t('حساب جديد')}</button>
        <button type="button" className={'tab' + (tab === 'login' ? ' on' : '')} onClick={() => { setTab('login'); setErr(''); }}>{t('دخول')}</button>
      </div>
      {tab === 'reg' && <div><label className="label" htmlFor="nm">{t('اسمك')}</label><input id="nm" className="input" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" /></div>}
      <div>
        <label className="label" htmlFor="cc">{t('البلد')}</label>
        <select id="cc" className="input select" value={cc} onChange={(e) => setCc(e.target.value)}>
          {list.map(([c, d]) => <option key={c + d} value={c}>{flag(c)} {countryName(c, lang())} (+{d})</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="ph">{t('رقم التلفون')}</label>
        <div className="row" style={{ gap: 6, direction: 'ltr' }}>
          <span className="card" style={{ padding: '0 10px', minHeight: 46, display: 'flex', alignItems: 'center', fontWeight: 800, whiteSpace: 'nowrap' }}>{flag(cc)} +{dial}</span>
          <input id="ph" className="input" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel-national" style={{ direction: 'ltr' }} />
        </div>
      </div>
      <div className={tab === 'reg' ? 'grid2' : ''}>
        <div><label className="label" htmlFor="pn">{t('الرمز (6 أرقام)')}</label><input id="pn" className="input" type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} style={{ direction: 'ltr', letterSpacing: 8, textAlign: 'center' }} /></div>
        {tab === 'reg' && <div><label className="label" htmlFor="pn2">{t('عيد الرمز')}</label><input id="pn2" className="input" type="password" inputMode="numeric" maxLength={6} value={pin2} onChange={(e) => setPin2(e.target.value)} style={{ direction: 'ltr', letterSpacing: 8, textAlign: 'center' }} /></div>}
      </div>
      {err && <div className="err" role="alert">{err}</div>}
      {tab === 'login' && <a className="linkbtn" style={{ textAlign: 'center' }} href={'https://wa.me/96171292988?text=' + encodeURIComponent(t('مرحبا، نسيت رمز الدخول لمساحتنا. رقمي: {p}', { p: '+' + digits(phone) }))} target="_blank" rel="noopener">{t('نسيت الرمز؟ تواصل معنا')}</a>}
      <button className="pill" style={{ minHeight: 50, fontSize: 17 }} disabled={busy}>{busy ? t('لحظة...') : tab === 'reg' ? t('سجّل') : t('فوت')}</button>
      <div className="mut" style={{ fontSize: 12, textAlign: 'center', lineHeight: 1.7 }}>{t('رقمك بيبين بس لشريكك، وما منبعت رسائل SMS.')}{onPrivacy && <> · <button type="button" className="linkbtn" style={{ fontSize: 12, padding: 0 }} onClick={onPrivacy}>{t('سياسة الخصوصية')}</button></>}</div>
      {api.kind === 'mock' && <div className="err" style={{ background: 'var(--warm)', color: 'var(--gold-ink)' }}>{t('وضع تجربة محلي: كل تبويب بالمتصفح = مستخدم')}</div>}
    </form>
  );
}
