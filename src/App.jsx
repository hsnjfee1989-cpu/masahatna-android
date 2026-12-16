import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { opened } from './screens/Chat.jsx';
import Photos from './screens/Photos.jsx';
import Games from './screens/Games.jsx';
import { api, niceError, compressImage, todayBeirut } from './api/index.js';
import { Ctx, priceOf, owns, tagOf, streakGap, restoreCost, timeOf } from './ctx.js';
import Splash from './screens/Splash.jsx';
import Dock from './screens/Dock.jsx';
import { isNative, showRewarded } from './lib/native.js';
import { LockScreen, ChangePin, E2EGate, Privacy } from './screens/Security.jsx';
import { lockOn, lockOff } from './lib/lock.js';
import { HEART_BOX, FRAME_HOLE, FRAMES, HEARTS, ICON, img, capOf, capImg } from './lib/catalog.js';
import { t, isRTL, applyLang, lang, itemName } from './i18n/index.js';
import Auth from './screens/Auth.jsx';
import Link from './screens/Link.jsx';
import Home from './screens/Home.jsx';
import Chat from './screens/Chat.jsx';
import Stats from './screens/Stats.jsx';
import Words from './screens/Words.jsx';
import Letters from './screens/Letters.jsx';
import Challenges from './screens/Challenges.jsx';
import More from './screens/More.jsx';
import Store from './screens/Store.jsx';
import Ads from './screens/Ads.jsx';
import Quiz from './screens/Quiz.jsx';
import Profile from './screens/Profile.jsx';
import Admin from './screens/Admin.jsx';

export const DEV_URL = 'https://restless-smoke-25b1.hsnjfee1989.workers.dev';
const TITLES = () => ({
  home: [t('مساحتنا'), t('لحظات صغيرة.. بتصنع حب أكبر')], chat: ['', ''], stats: [t('قصتنا بالأرقام'), t('كل الأرقام أحلى معك')],
  letters: [t('رسالة اليوم'), t('اختار رسالة وابعتها لشريكك')], challenges: [t('التحديات والمناسبات'), t('سوا منصنع العادات الحلوة')],
  more: [t('المزيد'), t('الحساب، اللغة والاشتراك')], store: [t('متجر مساحتنا'), t('القلوب والستيكرات بيبينوا عند التنين')],
  ads: [t('شوف إعلانات واربح'), t('اختياري، وبإيدك')], quiz: [t('قديش بتعرفني؟'), t('سؤال كل يوم، ونسبة بتكبر معكن')],
  games: [t('الألعاب'), t('العبوا سوا، كل واحد من تلفونه')], photos: [t('صورنا'), t('كل الصور يلي بعتّوها لبعض')], words: [t('كلماتنا والجوائز'), t('كلماتكن الحلوة، منعدّها ومنكافئكن عليها')], profile: ['', ''], admin: [t('لوحة الإدارة'), t('إلك بس')]
});
const SUB = { privacy: 'more', games: 'challenges', photos: 'profile', store: 'more', ads: 'more', quiz: 'home', words: 'stats', profile: 'home', admin: 'more' };
const NAV = () => [
  ['home', t('الرئيسية'), 'M12 20s-7-4.3-8.8-8.6C1.9 8.2 4 5 7.3 5c2 0 3.6 1.1 4.7 2.6C13.1 6.1 14.7 5 16.7 5 20 5 22.1 8.2 20.8 11.4 19 15.7 12 20 12 20z'],
  ['chat', t('الشات'), 'M4 5h16v11H9l-5 4z'],
  ['letters', t('رسايل'), 'M3 7l9 6 9-6M3 7v10h18V7H3z'],
  ['stats', t('الإحصائيات'), 'M6 20V12M12 20V5M18 20v-6'],
  ['challenges', t('التحديات'), 'M8 4h8v5a4 4 0 0 1-8 0zM5 5h3v3a3 3 0 0 1-3-3zM19 5h-3v3a3 3 0 0 0 3-3zM12 13v4M8 20h8'],
  ['more', t('المزيد'), 'M4 7h16M4 12h16M4 17h16']
];
export const Gem = ({ s = 18 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9z" fill="#7FD3F7" stroke="#2B8FC0" strokeWidth="1.5" strokeLinejoin="round" /><path d="M2 9h20M9 3l3 6 3-6M12 9v12" stroke="#2B8FC0" strokeWidth="1" fill="none" /></svg>
);

function PrivacyScreen() { const { go } = React.useContext(Ctx); return <Privacy onBack={() => go('more')} />; }

export default function App() {
  const [boot, setBoot] = useState(true);
  const [intro, setIntro] = useState(true);
  const [locked, setLocked] = useState(lockOn());
  const [authPrivacy, setAuthPrivacy] = useState(false);
  const [e2eDone, setE2eDone] = useState(false);
  const [data, setData] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [screen, setScreen] = useState('home');
  const [prev, setPrev] = useState('home');
  const [toast, setToast] = useState(null);
  const [panel, setPanel] = useState(null);
  const [overlay, setOverlay] = useState(null);
  const [storeTab, setStoreTab] = useState('h');
  const [wtab, setWtab] = useState('w');
  const [who, setWho] = useState('me');
  const [gameId, setGameId] = useState(null);
  const [chatSt, setChatSt] = useState(null);
  const [notice, setNotice] = useState(null);
  const [, setLangTick] = useState(0);
  const [seenTick, setSeenTick] = useState(0);
  const toastT = useRef();
  const screenRef = useRef(screen); screenRef.current = screen;
  const meRef = useRef(null); meRef.current = data?.me?.id;

  const say = useCallback((text, plus) => {
    setToast({ text, plus: !!plus });
    clearTimeout(toastT.current);
    if (!plus) toastT.current = setTimeout(() => setToast(null), 4500);
  }, []);
  const refresh = useCallback(async () => {
    let d = await api.load();
    // هدية Plus الشهرية: منعيد التحميل لتبين العملات الجديدة، ومنخبّر المستخدم
    if (d && d.plusGrant) { d = await api.load(); setToast({ text: t('👑 وصلتك هدية Plus الشهرية: 500 جوهرة و10,000 عملة'), plus: false }); setTimeout(() => setToast(null), 6000); }
    setData(d); return d;
  }, []);
  const loadMsgs = useCallback(async () => setMsgs(await api.messages()), []);
  const changeLang = useCallback(async (l) => { applyLang(l); setLangTick((x) => x + 1); if (data?.me) api.updateMe({ lang: l }).catch(() => {}); }, [data?.me]);

  useEffect(() => {
    (async () => {
      try { if (await api.session()) await refresh(); } catch (e) { console.error(e); }
      setBoot(false);
    })();
  }, [refresh]);

  // قفل التطبيق: إذا رجع بعد دقيقة وأكتر بالخلفية
  useEffect(() => {
    let hid = 0;
    const f = () => { if (document.visibilityState === 'hidden') hid = Date.now(); else if (hid && Date.now() - hid > 60000 && lockOn()) setLocked(true); };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  // الكيبورد: لما حدا يكتب عالتلفون منخبّي الشريط تحت
  const [kbd, setKbd] = useState(false);
  useEffect(() => {
    if (!window.matchMedia || !window.matchMedia('(pointer: coarse)').matches) return;
    const ed = (el) => el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'file', 'range'].includes(el.type)));
    const on = (e) => { if (ed(e.target)) setKbd(true); };
    const off = () => setTimeout(() => setKbd(ed(document.activeElement)), 50);
    document.addEventListener('focusin', on); document.addEventListener('focusout', off);
    return () => { document.removeEventListener('focusin', on); document.removeEventListener('focusout', off); };
  }, []);
  // الرسايل يلي انحذفت عند الطرفين (بتوصل مع حالة الشات)
  useEffect(() => {
    const del = chatSt && chatSt.del; if (!del || !del.length) return;
    setMsgs((l) => (l.some((m) => del.includes(m.id) && !m.deleted) ? l.map((m) => (del.includes(m.id) ? { ...m, deleted: true, body: '', meta: {} } : m)) : l));
  }, [chatSt]);

  // تنبيه داخل التطبيق (وإشعار المتصفح إذا مسموح) لما يوصل شي من الشريك
  const notify = useCallback((m) => {
    if (!m || m.sender === meRef.current) return;
    const text = m.kind === 'love' ? t('وصلتك رسالة حب، افتحها') : m.kind === 'gift' ? t('وصلتك هدية: {g}', { g: m.body }) : m.kind === 'text' ? m.body.slice(0, 80) : t('وصلتك رسالة جديدة');
    // بلا شريط فوق الشاشة: بيكفي الرقم الأحمر على زر الشات
    try { if (document.visibilityState !== 'visible' && 'Notification' in window && Notification.permission === 'granted') new Notification(t('مساحتنا'), { body: text, icon: '/icon-192.png' }); } catch {}
  }, []);

  const linked = !!(data && data.me && data.couple && data.couple.user_b);
  useEffect(() => {
    if (!linked) return;
    loadMsgs();
    const r = () => refresh().catch(() => {});
    const off = api.subscribe({
      message: (m) => { setMsgs((l) => (l.some((x) => x.id === m.id) ? l : [...l, m])); notify(m); r(); },
      refresh: r, couple: r, tap: r, words: r, profile: r
    });
    const vis = () => { if (document.visibilityState === 'visible') { r(); loadMsgs(); } };
    document.addEventListener('visibilitychange', vis);
    return () => { off(); document.removeEventListener('visibilitychange', vis); };
  }, [linked, data?.couple?.id, refresh, loadMsgs, notify]);

  useEffect(() => { if (data?.me?.lang && data.me.lang !== lang() && !localStorage.getItem('mz-lang-set')) { applyLang(data.me.lang); setLangTick((x) => x + 1); } }, [data?.me?.lang]);

  const go = useCallback((s, opts) => {
    if (opts?.tab) setStoreTab(opts.tab); if (opts?.wtab) setWtab(opts.wtab); if (opts?.who) setWho(opts.who); setGameId(opts?.game || null);
    setPrev(screenRef.current); setScreen(s); setPanel(null); if (s === 'chat') setNotice(null); if (!opts?.keepToast) setToast(null);
    const sc = document.getElementById('main-scroll'); if (sc && s !== 'chat') sc.scrollTop = 0;
  }, []);

  const watchAd = useCallback(async (label) => {
    // مشترك Plus: كل شي بينفتح بإعلان بينفتحلو بلا إعلان
    if (plusRef.current) return true;
    if (isNative()) { const r = await showRewarded(!!adminRef.current).catch(() => null); if (r !== null) return r; }
    return new Promise((resolve) => setOverlay({ sec: 5, label: label || t('المكافأة'), resolve }));
  }, []);
  const adminRef = useRef(false); adminRef.current = !!data?.admin;
  const plusRef = useRef(false); plusRef.current = !!data?.me?.plus;
  useEffect(() => {
    if (!overlay || overlay.sec <= 0) return;
    const tm = setTimeout(() => setOverlay((o) => (o ? { ...o, sec: o.sec - 1 } : o)), 1000);
    return () => clearTimeout(tm);
  }, [overlay]);

  const run = useCallback(async (fn, okMsg) => {
    try { const r = await fn(); if (okMsg) say(okMsg); return r; } catch (e) { const m = String(e?.message); if (/account_locked/.test(m)) refresh().catch(() => {}); say(niceError(e), /need_plus/.test(m)); return null; }
  }, [say]);

  const acquire = useCallback(async (type, id) => {
    if (owns(data, type, id)) return true;
    const pr = priceOf(data, type, id);
    if (pr === 'plus' && !data.me.plus) { say(t('هيدا مميز لمشتركين Plus'), true); return false; }
    if (pr === 'ad' && !(await watchAd(t('فتح العنصر')))) return false;
    const r = await run(() => api.buy(type, id));
    if (!r) return false;
    await refresh();
    say(pr === 'ad' ? t('شفت إعلان وتفتّح إلك') : /^\d+$/.test(pr) ? t('اشتريته بـ {n} عملة', { n: pr }) : pr === 'plus' ? t('تفعّل من اشتراك Plus') : t('صار إلك، ببلاش'));
    return true;
  }, [data, run, refresh, say, watchAd]);

  useEffect(() => { const f = () => setSeenTick((x) => x + 1); window.addEventListener('mz-seen', f); return () => window.removeEventListener('mz-seen', f); }, []);
  // آخر مرة فتحت الشات: الرسايل الجديدة بتبين رقم على زر الشات
  useEffect(() => { if (screen === 'chat' && msgs.length) { try { localStorage.setItem('mz-seen-chat-' + data?.me?.id, msgs[msgs.length - 1].created_at); } catch {} setSeenTick((x) => x + 1); } }, [screen, msgs]);
  const badges = useMemo(() => {
    const me = data?.me?.id; if (!me) return {};
    const seen = (() => { try { return localStorage.getItem('mz-seen-chat-' + me) || ''; } catch { return ''; } })();
    const op = opened();
    return {
      chat: msgs.filter((m) => m.sender !== me && ((m.kind !== 'love' && m.created_at > seen) || (m.kind === 'love' && !op.includes(m.id)))).length
    };
  }, [msgs, data?.me?.id, seenTick]); // eslint-disable-line

  // أونلاين ووصلت/انقرت: كل شوي منقول إنو موجودين، ومنجيب حالة الشريك
  useEffect(() => {
    if (!linked) return;
    const tick = () => { if (document.visibilityState !== 'visible') return; api.chatStatus().then(setChatSt).catch(() => {}); };
    const ping = () => { if (document.visibilityState === 'visible') api.markSeen(0, 0).catch(() => {}); };
    ping(); tick();
    const a = setInterval(ping, 30000), b = setInterval(tick, screen === 'chat' ? 6000 : 20000);
    return () => { clearInterval(a); clearInterval(b); };
  }, [linked, screen]);
  useEffect(() => {
    if (!linked || !msgs.length || !data?.me) return;
    const theirs = msgs.filter((m) => m.sender !== data.me.id); if (!theirs.length) return;
    const last = theirs[theirs.length - 1].id;
    const vis = document.visibilityState === 'visible';
    api.markSeen(last, screen === 'chat' && vis ? last : 0).catch(() => {});
  }, [msgs, screen, linked]); // eslint-disable-line

  if (intro) return <Splash onDone={() => setIntro(false)} />;
  if (boot) return <div className="center"><img src={ICON.logo} alt="" style={{ width: 110, margin: '0 auto' }} /><div className="spin" /></div>;
  if (!data || !data.me) return authPrivacy ? <div className="app" dir={isRTL() ? 'rtl' : 'ltr'}><div className="scroll"><Privacy onBack={() => setAuthPrivacy(false)} /></div></div> : <Auth api={api} onDone={refresh} changeLang={changeLang} onPrivacy={() => setAuthPrivacy(true)} />;
  if (locked && lockOn()) return <div dir={isRTL() ? 'rtl' : 'ltr'}><LockScreen onUnlock={() => setLocked(false)} onForgot={async () => { if (!confirm(t('رح تطلع من الحساب، وبتفوت من جديد برقمك ورمز الدخول. أكيد؟'))) return; lockOff(); await api.logout(); location.reload(); }} /></div>;
  if (data.me.locked) return (
    <div className="center" style={{ textAlign: 'center' }}>
      <img src={ICON.logo} alt="" style={{ width: 90, margin: '0 auto' }} />
      <div className="err" style={{ fontSize: 16 }}>{t('في خطأ: حسابك متوقف بسبب نشاط غريب. تواصل مع الدعم')}</div>
      <a className="pill" style={{ background: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', minHeight: 46 }} href="https://wa.me/96171292988" target="_blank" rel="noopener">{t('تواصل مع الدعم')}</a>
      <button className="pill ghost" onClick={async () => { await api.logout(); location.reload(); }}>{t('طلوع من الحساب')}</button>
    </div>
  );
  if (!data.me.pin6) return <div className="center" dir={isRTL() ? 'rtl' : 'ltr'}><ChangePin api={api} forced onDone={async () => { await refresh(); say(t('تغيّر الرمز')); }} /></div>;
  if (!e2eDone && (data.e2e === 'setup' || data.e2e === 'restore')) return <div dir={isRTL() ? 'rtl' : 'ltr'}><E2EGate api={api} state={data.e2e} onDone={async () => { setE2eDone(true); await refresh(); loadMsgs().catch(() => {}); }} /></div>;
  if (!linked) return <Link api={api} data={data} onDone={refresh} />;

  const ctx = { chatSt, gameId, storeTab, setStoreTab, wtab, setWtab, who, api, data, msgs, setMsgs, refresh, go, screen, prev, say, run, acquire, watchAd, setPanel, loadMsgs, changeLang };
  const big = screen === 'home' || screen === 'chat';
  const navKey = SUB[screen] || screen;
  const S = { home: Home, chat: Chat, stats: Stats, letters: Letters, challenges: Challenges, more: More, store: Store, ads: Ads, quiz: Quiz, words: Words, profile: Profile, admin: Admin, photos: Photos, games: Games, privacy: PrivacyScreen }[screen] || Home;

  return (
    <Ctx.Provider value={ctx}>
      <div className={"app" + (kbd ? " kbd" : "")} dir={isRTL() ? "rtl" : "ltr"}>
        <div className={'scroll' + (screen === 'chat' ? ' chatbg' : '')} id="main-scroll">
          {screen === 'chat' && <ChatBar />}
          {screen !== 'profile' && screen !== 'admin' && screen !== 'chat' && screen !== 'privacy' && <Header big={big} />}
          {screen === 'admin' && <SimpleTop />}
          {notice && (
            <button className="toast" style={{ border: 0, width: 'calc(100% - 28px)', textAlign: 'start', background: notice.kind === 'love' ? '#E73C6E' : '#3D1A47' }} onClick={() => go('chat')}>
              <span style={{ flex: 1 }}>{notice.text}</span><span style={{ fontWeight: 800 }}>{t('افتح')}</span>
            </button>
          )}
          {toast && (
            <div className="toast" role="status">
              <span style={{ flex: 1 }}>{toast.text}</span>
              {toast.plus && <button className="pill gold" style={{ minHeight: 34, fontSize: 12 }} onClick={async () => { await run(() => api.trialPlus()); await refresh(); say(t('تفعّل Plus تجريبياً: كل المميز صار مفتوح')); }}>{t('فعّل Plus (تجربة)')}</button>}
              <button aria-label={t('سكّر')} onClick={() => setToast(null)} style={{ width: 30, height: 30, borderRadius: '50%', border: 0, background: 'rgba(255,255,255,.15)', color: '#fff', fontWeight: 800 }}>×</button>
            </div>
          )}
          {panel === 'frames' && <FramePanel />}
          {panel === 'hearts' && <HeartPanel />}
          <S />
        </div>
        {screen === 'chat' && <Chat.Composer />}
        <Dock items={NAV()} active={navKey} badges={badges} hideBadge={(k) => k === 'chat' && screen === 'chat'} onGo={go} />
        {overlay && (
          <div className="overlay" role="dialog" aria-label={t('إعلان')}>
            <div style={{ fontSize: 13, fontWeight: 700, opacity: .8 }}>{t('إعلان تجريبي (مكان إعلان AdMob)')}</div>
            <div style={{ width: 300, height: 250, borderRadius: 18, background: '#2B1633', border: '2px dashed rgba(255,255,255,.3)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <div style={{ fontSize: 54, fontWeight: 800 }}>{overlay.sec > 0 ? overlay.sec : '✓'}</div>
              <div style={{ fontSize: 14 }}>{overlay.sec > 0 ? t('ناطرين يخلص الإعلان...') : t('خلص الإعلان')}</div>
            </div>
            <button className={'pill ' + (overlay.sec > 0 ? 'ghost' : 'gold')} style={{ width: 300, minHeight: 48 }} disabled={overlay.sec > 0}
              onClick={() => { overlay.resolve(true); setOverlay(null); }}>{overlay.sec > 0 ? t('{l} بعد {n} ثواني', { l: overlay.label, n: overlay.sec }) : t('خود {l}', { l: overlay.label })}</button>
            <button style={{ border: 0, background: 'none', color: '#fff', opacity: .8, fontSize: 13, textDecoration: 'underline' }}
              onClick={() => { overlay.resolve(false); setOverlay(null); say(t('سكّرت الإعلان قبل ما يخلص، فما في مكافأة')); }}>{t('سكّر بلا مكافأة')}</button>
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}

// ---------------- أشياء مشتركة ----------------
// الكلمة جوّا إطار مزيّن: الكتابة بتضل جوّا فراغ الإطار، وإذا طويلة بتمشي
const CAP_IN = { 7: 27, 14: 25, 11: 21, 16: 21, 20: 23, 17: 22, 3: 21, 10: 20, 24: 21, 29: 21, 13: 20, 5: 21 };
export function CapTag({ p, text, w = 160, onClick, small, move }) {
  const c = p?.cap_id ? capOf(p.cap_id) : null;
  const tx = text ?? p?.caption ?? '';
  const box = useRef(null), inner = useRef(null);
  const [mq, setMq] = useState(0);
  useEffect(() => {
    setMq(0);
    const id = requestAnimationFrame(() => { const b = box.current, i = inner.current; if (b && i && (move || i.scrollWidth > b.clientWidth + 2)) { const rtl = /^[^A-Za-z]*[\u0590-\u08FF]/.test(tx); setMq(rtl ? [-i.scrollWidth, b.clientWidth] : [b.clientWidth, -i.scrollWidth]); } });
    return () => cancelAnimationFrame(id);
  }, [tx, w, c?.[0], move]);
  // حركة الكلمة الطويلة بالـ Web Animations: بتمشي على كرت الشاشة وما بتتعّب التلفون
  useEffect(() => {
    const el = inner.current; if (!mq || !el || !el.animate) return;
    const a = el.animate([{ transform: `translateX(${mq[0]}px)` }, { transform: `translateX(${mq[1]}px)` }], { duration: Math.max(6, Math.abs(mq[1] - mq[0]) / 28) * 1000, iterations: Infinity, easing: 'linear' });
    return () => a.cancel();
  }, [mq]);
  if (!c) return tx ? <div className={'cap ro' + (small ? ' sm' : '')} onClick={onClick} style={{ cursor: onClick ? 'pointer' : undefined }}>{tx}</div> : null;
  const tier = c[2] / 100, h = w / 3, x = (CAP_IN[c[0]] || 19) + '%';
  return (
    <button type="button" className={'capf t' + tier} onClick={onClick} style={{ backgroundImage: `url(${capImg(c[0])})`, width: w, cursor: onClick ? 'pointer' : 'default' }}>
      <span className={'capin' + (mq ? ' mqb' : '')} ref={box} style={{ left: x, right: x, top: '22%', bottom: '22%' }}>
        <span ref={inner} className={'capt' + (mq ? ' mq' : '')} dir="auto" style={{ fontSize: Math.max(8, Math.round(h * 0.22)), }}>{tx || '♡'}</span>
      </span>
    </button>
  );
}

// راس الشات متل واتساب: صورة الشريك صغيرة واسمه وكلمته
function ChatBar() {
  const { data, go, chatSt } = React.useContext(Ctx);
  const p = data.partner;
  const ls = chatSt?.last_seen ? new Date(chatSt.last_seen) : null;
  const online = ls && Date.now() - ls.getTime() < 75000;
  const lastTxt = !ls ? '' : online ? t('أونلاين') : (todayBeirut() === new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Beirut' }).format(ls) ? timeOf(ls.toISOString()) : new Intl.DateTimeFormat(lang(), { day: 'numeric', month: 'short', timeZone: 'Asia/Beirut' }).format(ls));
  const fw = Math.min(230, Math.round((window.innerWidth || 390) * 0.5));
  return (
    <div className="chatbar" dir="ltr">
      <button className="who" onClick={() => go('profile', { who: 'partner' })} aria-label={p?.name} style={{ flex: '0 1 auto' }}>
        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0, gap: 1 }}>
          <span className="photo" style={{ width: 50, height: 50, position: 'relative', display: 'inline-block' }}><Avatar p={p} size={50} frameId={p?.frame_id} /></span>
          {lastTxt && <span style={{ fontSize: 9, fontWeight: 700, color: online ? '#2F855A' : 'var(--mut)', display: 'flex', flexDirection: online ? 'row' : 'column', alignItems: 'center', gap: online ? 3 : 0, lineHeight: 1.15, textAlign: 'center', maxWidth: 64 }}>{online ? <span style={{ width: 6, height: 6, borderRadius: 3, background: '#38A169', display: 'inline-block', flexShrink: 0 }} /> : <span>{t('آخر ظهور')}</span>}<span style={{ whiteSpace: 'nowrap' }}>{lastTxt}</span></span>}
        </span>
        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0, gap: 2 }}>
          <span className="nm" dir="auto">{p?.name}</span>
          {p?.caption ? <span className="mut" style={{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: p?.cap_id ? '28vw' : '60vw' }} dir="auto">{p.caption}</span> : null}
        </span>
      </button>
      {p?.cap_id ? <span style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', minWidth: 0 }}><CapTag p={p} text={p.cap_phrase || p.caption || ''} w={fw} move onClick={() => go('profile', { who: 'partner' })} /></span> : null}
    </div>
  );
}
export function Avatar({ p, size, frameId }) {
  const f = FRAMES[frameId ?? 4] || FRAMES[4];
  // الصورة بتعبّي فتحة الإطار بالظبط (أكبر بشوي لتنزل تحت حفافه)
  const [hr, hx, hy] = FRAME_HOLE[f[0]] || [f[3], 0, 0];
  const ph = Math.round(2 * hr * size * 1.08), left = Math.round((size - ph) / 2 + hx * size), top = Math.round((size - ph) / 2 + hy * size);
  return (
    <>
      {p?.avatar_url
        ? <img className="ph" src={p.avatar_url} alt={p.name} style={{ left, top, width: ph, height: ph }} />
        : <span className="ph" style={{ left, top, width: ph, height: ph, fontSize: ph * 0.42 }}>{(p?.name || '?').trim().charAt(0)}</span>}
      <img className="fr" src={img(f[0])} alt="" />
    </>
  );
}

export function Wallet() {
  const { data, go } = React.useContext(Ctx);
  return (
    <div className="wallet">
      <button onClick={() => go('store')} aria-label={t('العملات')}><img src={ICON.coin} alt="" style={{ width: 22, height: 22 }} />{data.me.coins}</button>
      <button onClick={() => go('ads')} aria-label={t('الجواهر')}><Gem />{data.me.gems || 0}</button>
    </div>
  );
}

function SimpleTop() {
  const { go, prev } = React.useContext(Ctx);
  const [tt, sub] = TITLES().admin;
  return (
    <div className="hdr" style={{ paddingTop: 12 }}>
      <button className="back" aria-label={t('رجوع')} onClick={() => go(prev && prev !== 'admin' ? prev : 'more')}><Chevron /></button>
      <div className="ttl" style={{ fontSize: 23, marginTop: 8 }}>{tt}</div><div className="mut" style={{ fontSize: 13 }}>{sub}</div>
    </div>
  );
}
export const Chevron = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E73C6E" strokeWidth="2.4" aria-hidden="true" style={{ transform: isRTL() ? 'none' : 'scaleX(-1)' }}><path d="M9 6l6 6-6 6" /></svg>;

// ---------------- الرأس: الصور والإطارات وقلب الـ Streak ----------------
// الكتابة جوّا القلب: بمحل الكتابة تبعه بالظبط، وعلى كذا سطر، والخط بيصغر لحاله ليساع
function HeartText({ k, text, size }) {
  const [l, tp, w, hh] = HEART_BOX[k] || [22, 36, 56, 26];
  let lines = String(text || '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 3);
  // محل الكتابة عريض (شريطة) → سطر واحد. محل طويل أو مربّع (لوحة) → أسطر
  const wide = w / hh >= 2.4;
  if (wide && lines.length > 1) lines = [lines.join(' ')];
  // سطر واحد طويل (متل «حسن &فاطمة») بمحل طويل: منقسمو لحالو على أسطر
  if (!wide && lines.length === 1 && [...lines[0]].length > 6) {
    const w = lines[0].replace(/\s*([&+♡❤♥])\s*/g, ' $1 ').split(/\s+/).filter(Boolean);
    if (w.length > 1) lines = w.length <= 3 ? w : [w[0], w[1], w.slice(2).join(' ')];
  }
  const bw = (size * w) / 100, bh = (size * hh) / 100;
  const longest = Math.max(1, ...lines.map((x) => [...x].length));
  const fs = Math.max(6, Math.min(bh / (lines.length * 1.18), bw / (longest * 0.6), size * 0.15));
  return (
    <span className="hearttx" style={{ left: l + '%', top: tp + '%', width: w + '%', height: hh + '%', fontSize: fs }}>
      {lines.map((x, i) => <span key={i} dir="auto">{x}</span>)}
    </span>
  );
}

function Header({ big }) {
  const { data, screen, go, prev, run, refresh, setPanel, say, api: a } = React.useContext(Ctx);
  const { me, partner, couple, taps } = data;
  const home = screen === 'home', chat = screen === 'chat';
  // المقاسات حسب عرض الشاشة، حتى ما يطلع شي برّا الطرف
  const vw = Math.min(typeof window !== 'undefined' ? window.innerWidth : 390, 480) - 8;
  const HS = chat ? 66 : big ? 128 : 50;
  const S = chat ? 92 : big ? Math.max(98, Math.min(132, Math.floor((vw - HS - 6) / 2) - 4)) : 72;
  const capW = Math.min(S + 34, Math.floor(vw / 2) - 8);
  const mine = taps.some((x) => x.user_id === me.id), his = taps.some((x) => x.user_id === partner?.id);
  const full = mine && his;
  const h = HEARTS[couple.heart_id] || HEARTS[0];
  const writable = h[2] === 'w', beating = h[2] === 'b';
  const text = couple.heart_mode === 'names' ? `${partner?.name || ''}\n♡\n${me.name}` : couple.heart_word;
  const [tt, sub] = TITLES()[screen] || ['', ''];
  const gap = streakGap(couple, todayBeirut()), cost = restoreCost(gap);
  const pn = partner?.name || t('شريكك');
  const tap = async () => { if (mine) return; await run(() => a.tapHeart()); await refresh(); };
  const restore = async () => {
    if ((me.gems || 0) < cost) { say(t('بدك {c} جوهرة، معك {g}. كل إعلان بـ 10 جواهر', { c: cost, g: me.gems || 0 })); go('ads', { keepToast: true }); return; }
    const r = await run(() => a.restoreStreak()); if (r) { await refresh(); say(t('رجع الـ Streak! كمّلوا اليوم لتحافظوا عليه')); }
  };
  const status = full ? t('اكتمل القلب اليوم! كمّلتو {n} يوم ورا بعض', { n: couple.streak }) : mine ? t('عبّيت نصّك، ناطرين {p} يعبّي نصّه', { p: pn }) : his ? t('{p} عبّى نصّه، دورك هلق!', { p: pn }) : t('دوس عالقلب لتعبّي نصّك اليوم');
  // بالعربي والفارسي الشريك يمين وأنا شمال، وبباقي اللغات العكس. نصّي دايماً من جهتي
  const myClip = isRTL() ? 'inset(0 50% 0 0)' : 'inset(0 0 0 50%)', hisClip = isRTL() ? 'inset(0 0 0 50%)' : 'inset(0 50% 0 0)';
  const col = (p, isMe) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, width: S + 4 }}>
      <button className="photo" style={{ width: S, height: S }} onClick={() => go('profile', { who: isMe ? 'me' : 'partner' })} aria-label={p?.name}>
        <Avatar p={p} size={S} frameId={p?.frame_id} />
      </button>
      <div style={{ fontSize: chat ? 13 : big ? 15 : 13, fontWeight: 800 }}>{p?.name}{isMe ? ' (' + t('إنت') + ')' : ''}</div>
      {big && (p?.caption || p?.cap_id ? <CapTag p={p} w={capW} onClick={() => go('profile', { who: isMe ? 'me' : 'partner' })} /> : isMe ? <button className="cap" onClick={() => go('profile', { who: 'me' })}>{t('اكتب كلمة...')}</button> : null)}
    </div>
  );
  return (
    <div className={'hdr' + (chat ? ' sticky' : '')}>
      {SUB[screen] && <button className="back" aria-label={t('رجوع')} onClick={() => go(prev && prev !== screen ? prev : SUB[screen])}><Chevron /></button>}
      {!chat && <Wallet />}
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', marginTop: chat ? 2 : 44 }}>
        {col(partner, false)}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: chat ? 8 : big ? 18 : 12, width: HS + 6 }}>
          <button onClick={tap} className={full || beating ? 'beat' : ''} aria-label={t('عبّي نصّك من القلب')} style={{ position: 'relative', width: HS, height: HS, border: 0, background: 'none', padding: 0 }}>
            <img className={'half' + (his ? '' : ' dim')} src={img(h[0])} alt="" style={{ clipPath: hisClip }} />
            <img className={'half' + (mine ? '' : ' dim')} src={img(h[0])} alt="" style={{ clipPath: myClip }} />
            {writable && <HeartText k={h[0]} text={text} size={HS} />}
          </button>
          {big && <>
            <div className="row" style={{ gap: 3, fontSize: 13, fontWeight: 800, color: 'var(--deep)', marginTop: 2 }}>Streak {gap > 3 ? 0 : couple.streak}</div>
            {!chat && <button onClick={() => setPanel((x) => (x === 'hearts' ? null : 'hearts'))} style={{ marginTop: 2, border: 0, background: 'var(--soft)', color: 'var(--deep)', borderRadius: 10, fontSize: 11, fontWeight: 800, padding: '3px 8px' }}>{t('غيّر القلب')}</button>}
          </>}
        </div>
        {col(me, true)}
      </div>
      {home && gap > 0 && gap <= 3 && (
        <div className="card" style={{ margin: '8px 14px 0', padding: 10, background: 'var(--warm)', borderColor: '#F6C453' }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>{t('انقطع الـ Streak ({n} يوم)! فاتكن {g} يوم', { n: couple.streak, g: gap })}</div>
          <button className="pill" style={{ marginTop: 6, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }} onClick={restore}>{t('رجّعه بـ {c}', { c: cost })} <Gem /></button>
        </div>
      )}
      {home && gap > 3 && <div className="mut" style={{ fontSize: 12, marginTop: 6 }}>{t('انقطع الـ Streak لأكتر من 3 أيام، بلّشوا من جديد اليوم')}</div>}
      {home && <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--deep)', marginTop: 6 }}>{status}</div>}
      {tt && <div className="ttl" style={{ fontSize: 23, lineHeight: 1.3, marginTop: 2 }}>{tt}</div>}
      {!chat && sub && <div className="mut" style={{ fontSize: 13 }}>{sub}</div>}
    </div>
  );
}

export function FramePanel() {
  const { data, acquire, run, refresh, setPanel, api: a } = React.useContext(Ctx);
  const pick = async (i) => { if (await acquire('frame', i)) { await run(() => a.setFrame(i)); await refresh(); } };
  return (
    <div style={{ padding: '0 12px 8px' }}>
      <div className="card" style={{ padding: 12 }}>
        <div className="between"><span className="ttl" style={{ fontSize: 16 }}>{t('إطار صورتك')}</span><button className="pill" style={{ minHeight: 34 }} onClick={() => setPanel(null)}>{t('تم')}</button></div>
        <div className="grid4" style={{ gap: 6, marginTop: 8, maxHeight: 330, overflowY: 'auto' }}>
          {FRAMES.map((f, i) => {
            const own = owns(data, 'frame', i), cur = data.me.frame_id === i, [tag, c] = tagOf(priceOf(data, 'frame', i), own, cur);
            return <button key={i} className={'pick' + (cur ? ' on' : '')} onClick={() => pick(i)}><img src={img(f[0])} alt="" style={{ width: 62, height: 62 }} /><span className="nm">{itemName(f[1], f[4])}</span><span className="tag" style={{ color: c }}>{tag}</span></button>;
          })}
        </div>
      </div>
    </div>
  );
}

function HeartPanel() {
  const { data, acquire, run, refresh, setPanel, api: a } = React.useContext(Ctx);
  const c = data.couple;
  const [tab, setTab] = useState((HEARTS[c.heart_id] || HEARTS[0])[2]);
  const [word, setWord] = useState(c.heart_word);
  const pick = async (i) => { if (await acquire('heart', i)) { await run(() => a.setHeart(i, c.heart_mode, c.heart_word)); await refresh(); } };
  const mode = async (m) => { await run(() => a.setHeart(c.heart_id, m, word)); await refresh(); };
  return (
    <div style={{ padding: '0 12px 8px' }}>
      <div className="card" style={{ padding: 12 }}>
        <div className="between"><span className="ttl" style={{ fontSize: 16 }}>{t('قلب الـ Streak (مشترك للتنين)')}</span><button className="pill" style={{ minHeight: 34 }} onClick={() => setPanel(null)}>{t('تم')}</button></div>
        <div className="tabs" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginTop: 8 }}>
          {[['w', t('بينكتب فيه')], ['b', t('نابض')], ['s', t('ثابت')]].map(([k, l]) => <button key={k} className={'tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{l}</button>)}
        </div>
        {tab === 'w' && (
          <div className="row" style={{ gap: 6, marginTop: 8 }}>
            <button className={'pill ' + (c.heart_mode === 'names' ? '' : 'soft')} style={{ minHeight: 34, fontSize: 12 }} onClick={() => mode('names')}>{t('أسماءكن')}</button>
            <label className="sr" htmlFor="hw">{t('الكلمة جوّا القلب')}</label>
            <textarea id="hw" className="input" rows={Math.min(3, Math.max(1, word.split('\n').length))} style={{ minHeight: 34, fontSize: 13, padding: '6px 10px', resize: 'none', lineHeight: 1.4 }} maxLength={24} value={word} onChange={(e) => setWord(e.target.value.split('\n').slice(0, 3).join('\n'))} placeholder={t('اكتب كلمة... (Enter لسطر جديد)')} />
            <button className={'pill ' + (c.heart_mode === 'word' ? '' : 'soft')} style={{ minHeight: 34, fontSize: 12 }} onClick={() => mode('word')}>{t('حط الكلمة')}</button>
          </div>
        )}
        <div className="grid4" style={{ gap: 6, marginTop: 8, maxHeight: 300, overflowY: 'auto' }}>
          {HEARTS.map((h, i) => ({ h, i })).filter((x) => x.h[2] === tab).map(({ h, i }) => {
            const own = owns(data, 'heart', i), cur = c.heart_id === i, [tag, col] = tagOf(priceOf(data, 'heart', i), own, cur);
            return <button key={i} className={'pick' + (cur ? ' on' : '')} onClick={() => pick(i)}><img src={img(h[0])} alt="" style={{ width: 60, height: 60, objectFit: 'contain' }} /><span className="nm">{itemName(h[1], h[4])}</span><span className="tag" style={{ color: col }}>{tag}</span></button>;
          })}
        </div>
      </div>
    </div>
  );
}
