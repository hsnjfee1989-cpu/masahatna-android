// الحماية: قفل التطبيق، تغيير الرمز (6 أرقام)، التشفير وكود الاسترجاع، حذف الحساب
import React, { useEffect, useState } from 'react';
import { t, lang } from '../i18n/index.js';
import { PRIVACY, PRIVACY_DATE } from '../lib/privacy.js';
import { niceError } from '../api/common.js';
import { ICON } from '../lib/catalog.js';
import { digits } from './Auth.jsx';
import { lockCfg, lockOn, setLockPin, checkLockPin, lockOff, lockFails, bioAvailable, bioEnroll, bioOn, bioOff, bioUnlock } from '../lib/lock.js';

// لوحة أرقام بست نقاط
export function PinPad({ title, sub, onDone, err, busy, extra }) {
  const [v, setV] = useState('');
  useEffect(() => { if (err) setV(''); }, [err]);
  const press = (d) => { if (busy) return; const n = (v + d).slice(0, 6); setV(n); if (n.length === 6) setTimeout(() => { onDone(n); setV(''); }, 120); };
  return (
    <div className="pinpad">
      <div className="ttl" style={{ fontSize: 20, textAlign: 'center' }}>{title}</div>
      {sub && <div className="mut" style={{ fontSize: 13, textAlign: 'center', lineHeight: 1.7 }}>{sub}</div>}
      <div className="pdots" dir="ltr">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={i < v.length ? 'on' : ''} />)}</div>
      <div className="err" style={{ visibility: err ? 'visible' : 'hidden', textAlign: 'center' }} role="alert">{err || '.'}</div>
      <div className="pkeys" dir="ltr">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} type="button" onClick={() => press(d)}>{d}</button>)}
        <span>{extra || null}</span>
        <button type="button" onClick={() => press('0')}>0</button>
        <button type="button" aria-label={t('امسح')} onClick={() => setV(v.slice(0, -1))}>⌫</button>
      </div>
    </div>
  );
}

// شاشة القفل
export function LockScreen({ onUnlock, onForgot }) {
  const [err, setErr] = useState('');
  const bio = bioOn();
  const tryBio = async () => { try { if (await bioUnlock()) onUnlock(); } catch { /* المستخدم سكّر */ } };
  useEffect(() => { if (bio) tryBio(); }, []); // eslint-disable-line
  return (
    <div className="lockscr">
      <img src={ICON.logo} alt="" style={{ width: 74, margin: '0 auto' }} />
      <PinPad title={t('التطبيق مقفول')} sub={t('حط رمز القفل')} err={err}
        extra={bio ? <button type="button" className="bio" aria-label={t('البصمة')} onClick={tryBio}>☝️</button> : null}
        onDone={async (p) => { if (await checkLockPin(p)) onUnlock(); else setErr(lockFails() >= 5 ? t('غلط كتير. إذا نسيت الرمز اطلع من الحساب وفوت من جديد') : t('الرمز غلط')); }} />
      <button className="linkbtn" onClick={onForgot}>{t('نسيت رمز القفل؟')}</button>
    </div>
  );
}

// إعدادات القفل (بالمزيد)
export function LockSettings({ say }) {
  const [on, setOn] = useState(lockOn());
  const [bio, setBio] = useState(bioOn());
  const [canBio, setCanBio] = useState(false);
  const [step, setStep] = useState(null); // new1 / new2
  const [first, setFirst] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { bioAvailable().then(setCanBio); }, []);
  const enroll = async () => { try { await bioEnroll(); setBio(true); say(t('تفعّلت البصمة')); } catch { say(t('ما زبطت البصمة على هالتلفون')); } };
  if (step) return (
    <div className="card" style={{ padding: 14 }}>
      <PinPad title={step === 'new1' ? t('اختار رمز قفل (6 أرقام)') : t('عيد الرمز')} err={err}
        onDone={async (p) => {
          if (step === 'new1') { setFirst(p); setErr(''); setStep('new2'); return; }
          if (p !== first) { setErr(t('الرمز مش متطابق')); setStep('new1'); return; }
          await setLockPin(p); setOn(true); setStep(null); setErr(''); say(t('صار التطبيق يقفل لحاله'));
        }} />
      <button className="pill ghost" style={{ width: '100%' }} onClick={() => { setStep(null); setErr(''); }}>{t('إلغاء')}</button>
    </div>
  );
  return (
    <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="between"><div className="ttl" style={{ fontSize: 15 }}>🔐 {t('قفل التطبيق')}</div>
        <button className={'tgl' + (on ? ' on' : '')} role="switch" aria-checked={on} aria-label={t('قفل التطبيق')} onClick={() => { if (on) { lockOff(); setOn(false); setBio(false); } else setStep('new1'); }}><span /></button></div>
      <div className="mut" style={{ fontSize: 12, lineHeight: 1.7 }}>{t('كل ما تفتح التطبيق (أو ترجعله بعد دقيقة) بيطلب رمز القفل أو البصمة.')}</div>
      {on && <div className="row" style={{ gap: 8 }}>
        <button className="pill soft" style={{ flex: 1 }} onClick={() => setStep('new1')}>{t('غيّر رمز القفل')}</button>
        {canBio && (bio ? <button className="pill ghost" style={{ flex: 1 }} onClick={() => { bioOff(); setBio(false); }}>{t('وقّف البصمة')}</button>
          : <button className="pill" style={{ flex: 1 }} onClick={enroll}>☝️ {t('فعّل البصمة')}</button>)}
      </div>}
    </div>
  );
}

// تغيير رمز الدخول (6 أرقام)، وإجباري للحسابات يلي رمزها 4
export function ChangePin({ api, forced, onDone, onCancel }) {
  const [step, setStep] = useState('old');
  const [old, setOld] = useState(''); const [n1, setN1] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [oldTxt, setOldTxt] = useState('');
  if (step === 'old') return (
    <form className="pinbox" onSubmit={(e) => { e.preventDefault(); const p = digits(oldTxt); if (p.length !== 4 && p.length !== 6) return setErr(t('اكتب رمزك الحالي')); setOld(p); setErr(''); setStep('n1'); }}>
      <div className="ttl" style={{ fontSize: 19, textAlign: 'center' }}>{forced ? t('صار الرمز 6 أرقام لحماية أكتر') : t('غيّر رمز الدخول')}</div>
      {forced && <div className="mut" style={{ fontSize: 13, textAlign: 'center', lineHeight: 1.7 }}>{t('حط رمزك القديم، وبعدين اختار رمز جديد من 6 أرقام.')}</div>}
      <label className="label" htmlFor="opin">{t('الرمز الحالي')}</label>
      <input id="opin" className="input" type="password" inputMode="numeric" maxLength={6} value={oldTxt} onChange={(e) => setOldTxt(e.target.value)} style={{ direction: 'ltr', letterSpacing: 8, textAlign: 'center' }} autoFocus />
      {err && <div className="err" role="alert">{err}</div>}
      <button className="pill" style={{ minHeight: 48 }}>{t('كمّل')}</button>
      {onCancel && <button type="button" className="pill ghost" onClick={onCancel}>{t('إلغاء')}</button>}
    </form>
  );
  return (
    <div className="pinbox">
      <PinPad title={step === 'n1' ? t('اختار رمز جديد (6 أرقام)') : t('عيد الرمز الجديد')} err={err} busy={busy}
        onDone={async (p) => {
          if (step === 'n1') { if (/^(\d)\1{5}$/.test(p) || p === '123456' || p === '654321') { setErr(t('الرمز سهل كتير، اختار غيره')); return; } setN1(p); setErr(''); setStep('n2'); return; }
          if (p !== n1) { setErr(t('الرمز مش متطابق')); setStep('n1'); return; }
          setBusy(true);
          try { await api.changePin(old, p); onDone(); }
          catch (e) { setErr(/bad_login|Invalid/i.test(String(e?.message)) ? t('الرمز الحالي غلط') : niceError(e)); setStep('old'); setOldTxt(''); }
          setBusy(false);
        }} />
      <button type="button" className="pill ghost" onClick={() => { setStep('old'); setErr(''); }}>{t('رجوع')}</button>
    </div>
  );
}

// التشفير: أول مرة منعطي كود الاسترجاع، وعلى تلفون جديد منطلبه
export function E2EGate({ api, state, onDone }) {
  const [code, setCode] = useState(null);
  const [inp, setInp] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  useEffect(() => { if (state === 'setup') api.e2eSetup().then(setCode).catch((e) => setErr(niceError(e))); }, []); // eslint-disable-line
  if (state === 'setup' || code) return (
    <div className="center" style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 46 }}>🔐</div>
      <div className="ttl" style={{ fontSize: 22 }}>{t('رسايلكن صارت مشفّرة')}</div>
      <div className="mut" style={{ fontSize: 13, lineHeight: 1.8 }}>{t('الرسايل والصور والكروت بتتشفّر على تلفونك، وحتى نحنا ما منقدر نقراها. هيدا كود الاسترجاع تبعك: احفظه بمحل آمن. إذا غيّرت تلفونك، بدونه ما بترجع رسايلك القديمة.')}</div>
      {code ? <div className="rcode" dir="ltr">{code}</div> : <div className="spin" />}
      {err && <div className="err">{err}</div>}
      {code && <button className="pill soft" onClick={() => { try { navigator.clipboard.writeText(code); } catch {} setSure(true); }}>📋 {t('انسخ الكود')}</button>}
      {code && <label className="row" style={{ gap: 8, justifyContent: 'center', fontSize: 14, fontWeight: 700 }}><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} /> {t('حفظت الكود')}</label>}
      <button className="pill" style={{ minHeight: 48 }} disabled={!code || !sure} onClick={onDone}>{t('كمّل')}</button>
    </div>
  );
  return (
    <form className="center" style={{ textAlign: 'center' }} onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr('');
      try { await api.e2eRestore(inp); onDone(); } catch { setErr(t('الكود غلط، تأكد منه')); }
      setBusy(false);
    }}>
      <div style={{ fontSize: 46 }}>🔑</div>
      <div className="ttl" style={{ fontSize: 22 }}>{t('رجّع رسايلك المشفّرة')}</div>
      <div className="mut" style={{ fontSize: 13, lineHeight: 1.8 }}>{t('فتت من تلفون أو متصفح جديد. حط كود الاسترجاع يلي حفظته أول مرة لترجع تقرا رسايلك.')}</div>
      <input className="input" dir="ltr" value={inp} onChange={(e) => setInp(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" style={{ textAlign: 'center', letterSpacing: 1, textTransform: 'uppercase' }} autoCapitalize="characters" autoComplete="off" />
      {err && <div className="err" role="alert">{err}</div>}
      <button className="pill" style={{ minHeight: 48 }} disabled={busy || inp.replace(/[^a-z0-9]/gi, '').length < 24}>{busy ? t('لحظة...') : t('رجّع')}</button>
      <button type="button" className="linkbtn" onClick={async () => {
        if (!confirm(t('بلا الكود، الرسايل المشفّرة القديمة ما بتنفتح على هالتلفون. منعمل مفتاح جديد للرسايل الجاية؟'))) return;
        setBusy(true); try { setCode(await api.e2eFresh()); } catch (x) { setErr(niceError(x)); } setBusy(false);
      }}>{t('ما عندي الكود')}</button>
    </form>
  );
}

// بطاقة التشفير بالمزيد
export function E2ECard({ api }) {
  const [show, setShow] = useState(false);
  const st = api.e2eState ? api.e2eState() : 'off';
  const code = api.e2e && api.e2e.code();
  const on = api.e2e && api.e2e.canEncrypt();
  return (
    <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="ttl" style={{ fontSize: 15 }}>🔒 {t('التشفير')}</div>
      <div className="mut" style={{ fontSize: 12, lineHeight: 1.7 }}>{st !== 'ready' ? t('التشفير مش شغّال على هالمتصفح.') : on ? t('الرسايل والصور والكروت مشفّرة من طرف لطرف. حتى نحنا ما منقدر نقراها.') : t('التشفير جاهز عندك، ناطرين شريكك يفتح التطبيق مرة.')}</div>
      {code && (show ? <div className="rcode" dir="ltr" style={{ fontSize: 15 }}>{code}</div> : <button className="pill soft" onClick={() => setShow(true)}>{t('شوف كود الاسترجاع')}</button>)}
    </div>
  );
}

// حذف الحساب: بالرمز للتأكيد
export function DeleteAccount({ api }) {
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  if (!open) return <button className="linkbtn" style={{ color: '#C53030' }} onClick={() => setOpen(true)}>{t('حذف الحساب')}</button>;
  return (
    <form className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8, borderColor: '#FC8181' }} onSubmit={async (e) => {
      e.preventDefault(); setErr(''); const p = digits(pin); if (p.length < 4) return setErr(t('اكتب رمزك'));
      setBusy(true);
      try { await api.checkPin(p); await api.deleteAccount(); lockOff(); location.reload(); }
      catch (x) { setErr(/bad_login|Invalid/i.test(String(x?.message)) ? t('الرمز غلط') : niceError(x)); setBusy(false); }
    }}>
      <div className="ttl" style={{ fontSize: 16, color: '#C53030' }}>{t('حذف الحساب نهائياً')}</div>
      <div style={{ fontSize: 13, lineHeight: 1.8 }}>{t('رح ينحذف حسابك وكل شي مشترك بينك وبين شريكك (الرسايل، الصور، الكلمات، الـ Streak، العملات والجواهر). ما في رجعة، وشريكك بيرجع لشاشة الربط.')}</div>
      <label className="label" htmlFor="dpin">{t('اكتب رمز الدخول للتأكيد')}</label>
      <input id="dpin" className="input" type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} style={{ direction: 'ltr', letterSpacing: 8, textAlign: 'center' }} />
      {err && <div className="err" role="alert">{err}</div>}
      <button className="pill" style={{ background: '#C53030' }} disabled={busy}>{busy ? t('لحظة...') : t('احذف حسابي')}</button>
      <button type="button" className="pill ghost" onClick={() => { setOpen(false); setPin(''); setErr(''); }}>{t('إلغاء')}</button>
    </form>
  );
}

export { lockCfg };

// سياسة الخصوصية
export function Privacy({ onBack }) {
  const L = PRIVACY[lang()] || PRIVACY.en;
  return (
    <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 480, margin: '0 auto' }}>
      <div className="between"><div className="ttl" style={{ fontSize: 22 }}>{L.title}</div>{onBack && <button className="pill ghost" style={{ minHeight: 34 }} onClick={onBack}>{t('رجوع')}</button>}</div>
      <div className="mut" style={{ fontSize: 12 }}>{PRIVACY_DATE}</div>
      {L.s.map(([h, p]) => (
        <div key={h} className="card" style={{ padding: 14 }}>
          <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 4, color: 'var(--deep)' }}>{h}</div>
          <div style={{ fontSize: 14, lineHeight: 1.85 }}>{p}</div>
        </div>
      ))}
    </div>
  );
}

// تواصل معنا: رسالة جوّا التطبيق بتوصل للأدمن، أو واتساب مباشرة
export const SUPPORT_WA = '96171292988';
export function Contact({ api, say, name }) {
  const [open, setOpen] = useState(false);
  const [txt, setTxt] = useState(''); const [busy, setBusy] = useState(false);
  return (
    <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="ttl" style={{ fontSize: 15 }}>💬 {t('تواصل معنا')}</div>
      <div className="mut" style={{ fontSize: 12, lineHeight: 1.7 }}>{t('عندك سؤال، مشكلة، أو فكرة؟ ابعتلنا ومنرد عليك بأقرب وقت.')}</div>
      {open ? <>
        <textarea className="input" rows={4} maxLength={1000} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={t('اكتب رسالتك هون...')} style={{ padding: 10, minHeight: 96, resize: 'vertical' }} autoFocus />
        <div className="row" style={{ gap: 8 }}>
          <button className="pill" style={{ flex: 1 }} disabled={busy || !txt.trim()} onClick={async () => { setBusy(true); try { await api.supportSend(txt); setTxt(''); setOpen(false); say(t('وصلتنا رسالتك، منرد عليك عالواتساب')); } catch (e) { say(niceError(e)); } setBusy(false); }}>{busy ? t('لحظة...') : t('ابعت')}</button>
          <button className="pill ghost" onClick={() => setOpen(false)}>{t('إلغاء')}</button>
        </div>
      </> : <div className="row" style={{ gap: 8 }}>
        <button className="pill" style={{ flex: 1 }} onClick={() => setOpen(true)}>✉️ {t('ابعت رسالة')}</button>
        <a className="pill" style={{ flex: 1, background: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }} href={'https://wa.me/' + SUPPORT_WA + '?text=' + encodeURIComponent(t('مرحبا، أنا {n} من مساحتنا', { n: name || '' }))} target="_blank" rel="noopener">WhatsApp</a>
      </div>}
    </div>
  );
}
