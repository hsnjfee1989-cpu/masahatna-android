import { CAPS as CAPSM } from '../lib/catalog.js';
import { MOCK_GAMES } from './mockGames.js';
// نسخة تجربة محلية (بلا سيرفر): كل شي بينحفظ بالمتصفح.
// كل تبويب = مستخدم، فيك تفتح تبويبين وتجرب جوز كامل. بتشتغل لحالها إذا ما في إعدادات Supabase.
import { FRAMES, HEARTS, GIFTS } from '../lib/catalog.js';
import { todayBeirut, uid } from './common.js';

const KEY = 'mz-mock-db';
const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('mz-mock') : null;
const QS = [
  ['أكل', 'شو أكتر أكلة بتحبها؟', ['مشاوي', 'سوشي', 'ملوخية', 'بيتزا']],
  ['سفر', 'وين بتحب تسافر أكتر؟', ['بحر', 'جبل', 'مدينة كبيرة', 'طبيعة وتخييم']],
  ['مشاعر', 'كيف بتعبّر عن حبك أكتر؟', ['بالكلام', 'بالأفعال', 'بالهدايا', 'باللمسة']],
  ['عادات', 'إنت إنسان صباحي ولا ليلي؟', ['صباحي', 'ليلي', 'حسب النهار', 'دايماً نعسان']]
];
const LOVE = [
  { id: 1, category: 'love', lang: 'ar', text: 'بحبك، وما في كلمة تانية بتوصف يلي بقلبي.' }, { id: 2, category: 'love', lang: 'ar', text: 'إنت مش بس حبيبي، إنت بيتي.' },
  { id: 3, category: 'morning', lang: 'ar', text: 'صباحك أحلى من أول فنجان قهوة.' }, { id: 4, category: 'night', lang: 'ar', text: 'تصبح على خير يا أحلى شي صار معي.' },
  { id: 5, category: 'miss', lang: 'ar', text: 'اشتقتلك، والوقت بلاك ما عم يمشي.' }, { id: 6, category: 'sorry', lang: 'ar', text: 'آسف، ما كان قصدي زعّلك.' },
  { id: 7, category: 'support', lang: 'ar', text: 'إنت أقوى مما بتتخيّل.' }, { id: 8, category: 'thanks', lang: 'ar', text: 'شكراً لأنك موجود بحياتي.' },
  { id: 9, category: 'surprise', lang: 'ar', text: 'جهّز حالك، الليلة عندي إلك مفاجأة.' }, { id: 10, category: 'love', lang: 'en', text: 'I love you, there is no other word for what I feel.' },
  { id: 11, category: 'morning', lang: 'en', text: 'Good morning, my love.' }
];
const blank = () => ({ users: {}, profiles: {}, couples: {}, words: [], messages: [], taps: [], owned: [], claims: [], dq: {}, answers: [], qa: [], occ: [], ads: 0, buys: [], seq: 1 });
const load = () => { try { return { ...blank(), ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; } catch { return blank(); } };
const save = (db, ev) => { localStorage.setItem(KEY, JSON.stringify(db)); if (ev && bc) bc.postMessage(ev); };
const fail = (code) => { throw new Error(code); };
const catalog = [
  ...FRAMES.map((f, i) => ({ item_type: 'frame', item_id: i, name: f[1], price: String(f[2]) })),
  ...HEARTS.map((h, i) => ({ item_type: 'heart', item_id: i, name: h[1], price: String(h[3]) })),
  ...GIFTS.map((g, i) => ({ item_type: 'gift', item_id: i, name: g[1], price: String(g[2]) })),
  { item_type: 'stk', item_id: 0, name: 'إيموجي القلب', price: 'free' },
  { item_type: 'stk', item_id: 1, name: 'كلام بالقلب', price: 'ad' },
  { item_type: 'stk', item_id: 2, name: 'قلوب متحركة', price: 'plus' }
];
const price = (t, id) => (catalog.find((c) => c.item_type === t && c.item_id === id) || {}).price;

export function makeMock() {
  let me = sessionStorage.getItem('mz-mock-uid');
  const db = () => load();
  const myCouple = (d) => (d.profiles[me] || {}).couple_id || null;
  const partnerOf = (d) => { const c = d.couples[myCouple(d)]; return c ? (c.user_a === me ? c.user_b : c.user_a) : null; };
  const handlers = new Set();
  if (bc) bc.onmessage = (e) => handlers.forEach((h) => h(e.data));

  const api = {
    kind: 'mock',
    async session() { return me; },
    async register({ name, phone, pin }) {
      const d = db();
      if (Object.values(d.users).some((u) => u.phone === phone)) fail('registered');
      const id = uid();
      d.users[id] = { phone, pin };
      d.profiles[id] = { id, name, phone, pin6: String(pin).length >= 6, avatar_url: null, caption: '', frame_id: 4, couple_id: null, coins: 1000, gems: 0, plus: false, ads_day: null, ads_count: 0, birthday: null, lang: 'ar', created_at: new Date().toISOString() };
      save(d); me = id; sessionStorage.setItem('mz-mock-uid', id);
    },
    async login({ phone, pin }) {
      const d = db();
      const id = Object.keys(d.users).find((k) => d.users[k].phone === phone && d.users[k].pin === pin);
      if (!id) fail('bad_login');
      me = id; sessionStorage.setItem('mz-mock-uid', id);
    },
    async logout() { me = null; sessionStorage.removeItem('mz-mock-uid'); },
    async load() {
      let plusGrant = false;
      { const d0 = db(); const q = d0.profiles[me];
        if (q && q.plus && ['month', 'year'].includes(q.plus_kind) && (!q.plus_grant_at || Date.now() - new Date(q.plus_grant_at) > 30 * 864e5)) {
          q.coins += 10000; q.gems += 500; q.plus_grant_at = new Date().toISOString(); save(d0); plusGrant = true; } }
      const d = db(); const p = d.profiles[me] || null; const cid = p && p.couple_id;
      const c = cid ? d.couples[cid] : null; const pid = partnerOf(d);
      return {
        me: p, partner: pid ? d.profiles[pid] : null, couple: c,
        words: d.words.filter((w) => w.couple_id === cid),
        owned: d.owned.filter((o) => o.owner === me || o.owner === cid),
        claims: d.claims.filter((x) => x.couple_id === cid),
        catalog, taps: d.taps.filter((t) => t.couple_id === cid && t.day === todayBeirut()),
        occasions: d.occ.filter((o) => o.couple_id === cid).sort((a, b) => (a.date < b.date ? -1 : 1)), admin: !!(p && p.phone === '96171292988'), plusGrant
      };
    },
    async messages() { const d = db(); return d.messages.filter((m) => m.couple_id === myCouple(d)); },
    async send({ kind, body, counts, meta }) {
      const d = db(); const cid = myCouple(d); if (!cid) fail('no_couple');
      const clean = {};
      if (kind === 'text') for (const [k, v] of Object.entries(counts || {})) {
        const w = d.words.find((x) => String(x.id) === String(k) && x.couple_id === cid);
        const n = Math.min(Math.max(parseInt(v) || 0, 0), 3);
        if (w && n) { w.count += n; clean[k] = n; }
      }
      const m = { id: d.seq++, couple_id: cid, sender: me, kind, body, counts: clean, meta: ['gift', 'love', 'occasion', 'present', 'game'].includes(kind) ? meta : {}, created_at: new Date().toISOString() };
      d.messages.push(m); d.couples[cid].msg_count++;
      save(d, { t: 'message', cid, m });
      return m;
    },
    async createCouple() {
      const d = db(); const p = d.profiles[me];
      if (p.couple_id && d.couples[p.couple_id]) return d.couples[p.couple_id];
      const id = uid(), code = Math.random().toString(36).slice(2, 8).toUpperCase();
      d.couples[id] = { id, code, user_a: me, user_b: null, heart_id: 0, heart_mode: 'names', heart_word: 'للأبد', streak: 0, last_complete: null, msg_count: 0, since: todayBeirut() };
      p.couple_id = id;
      d.words.push({ id: d.seq++, couple_id: id, label: 'بحبك', rx: 'love', vars: [], fixed: true, count: 0 },
        { id: d.seq++, couple_id: id, label: 'يا عمري', rx: 'gen', vars: ['عمري', '3omri', '3omry', 'omri', 'omry', '3mri'], fixed: false, count: 0 },
        { id: d.seq++, couple_id: id, label: 'اشتقتلك', rx: 'miss', vars: [], fixed: false, count: 0 });
      d.owned.push({ owner: id, item_type: 'heart', item_id: 0 }, { owner: id, item_type: 'stk', item_id: 0 });
      save(d); return d.couples[id];
    },
    async joinCouple(code) {
      const d = db(); const c = Object.values(d.couples).find((x) => x.code === String(code).trim().toUpperCase());
      if (!c) fail('bad_code'); if (c.user_a === me) fail('own_code'); if (c.user_b && c.user_b !== me) fail('code_taken');
      const old = d.profiles[me].couple_id;
      if (old && old !== c.id && d.couples[old] && !d.couples[old].user_b) delete d.couples[old];
      c.user_b = me; d.profiles[me].couple_id = c.id;
      save(d, { t: 'couple', cid: c.id }); return c;
    },
    async tapHeart() {
      const d = db(); const cid = myCouple(d); const day = todayBeirut();
      if (!d.taps.some((t) => t.couple_id === cid && t.day === day && t.user_id === me)) d.taps.push({ couple_id: cid, day, user_id: me });
      const n = d.taps.filter((t) => t.couple_id === cid && t.day === day).length; const c = d.couples[cid];
      if (n >= 2 && c.user_b && c.last_complete !== day) {
        const y = new Date(Date.now() - 864e5); const yd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Beirut' }).format(y);
        c.streak = c.last_complete === yd ? c.streak + 1 : 1; c.last_complete = day;
      }
      save(d, { t: 'tap', cid }); return { taps: n, streak: c.streak, complete: c.last_complete === day };
    },
    async setHeart(id, mode, word) {
      const d = db(); const cid = myCouple(d); const pr = price('heart', id);
      if (pr !== 'free' && !d.owned.some((o) => o.owner === cid && o.item_type === 'heart' && o.item_id === id)) fail('not_owned');
      Object.assign(d.couples[cid], { heart_id: id, heart_mode: mode || d.couples[cid].heart_mode, heart_word: ((word || '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 3).join('\n') || d.couples[cid].heart_word).slice(0, 24) });
      save(d, { t: 'couple', cid }); return d.couples[cid];
    },
    async buy(type, id) {
      const d = db(); const pr = price(type, id); const p = d.profiles[me]; const owner = type === 'frame' ? me : myCouple(d);
      if (!pr || type === 'gift') fail('bad_item');
      if (d.owned.some((o) => o.owner === owner && o.item_type === type && o.item_id === id)) return { ok: true, coins: p.coins };
      if (pr === 'plus' && !p.plus) fail('need_plus');
      if (/^\d+$/.test(pr)) { if (p.coins < +pr) fail('no_coins'); p.coins -= +pr; }
      d.owned.push({ owner, item_type: type, item_id: id }); save(d, { t: 'couple', cid: myCouple(d) }); return { ok: true, coins: p.coins };
    },
    async setFrame(id) {
      const d = db(); const pr = price('frame', id);
      if (pr !== 'free' && !d.owned.some((o) => o.owner === me && o.item_type === 'frame' && o.item_id === id)) fail('not_owned');
      d.profiles[me].frame_id = id; save(d, { t: 'profile', cid: myCouple(d) }); return d.profiles[me];
    },
    async sendGift(id) {
      const d = db(); const p = d.profiles[me]; const pr = +price('gift', id);
      if (p.coins < pr) fail('no_coins'); p.coins -= pr; save(d);
      await api.send({ kind: 'gift', body: GIFTS[id][1], meta: { gift_id: id } });
      return { ok: true, coins: p.coins };
    },
    async trialPlus() { const d = db(); d.profiles[me].plus = true; save(d); return d.profiles[me]; },
    async adReward() {
      const d = db(); const p = d.profiles[me]; const day = todayBeirut(); const cid = myCouple(d);
      let n = p.ads_day === day ? p.ads_count : 0; if (n >= 10) fail('ads_cap'); n++;
      let bonus = 0, extra = '';
      if (n === 3) { d.owned.push({ owner: me, item_type: 'frame', item_id: 2 }); extra = 'frame2'; }
      if (n === 4 && cid) { d.owned.push({ owner: cid, item_type: 'heart', item_id: 10 }); extra = 'heart10'; }
      if (n === 5) bonus = 50;
      Object.assign(p, { ads_day: day, ads_count: n, coins: p.coins + 20 + bonus, gems: (p.gems || 0) + 10 }); d.ads++; save(d);
      return { watched: n, coins: p.coins, gems: p.gems, extra, bonus };
    },
    async claimAward(key) {
      const d = db(); const cid = myCouple(d); const parts = key.split(':'); const lvl = +parts[parts.length - 1]; const c = d.couples[cid];
      const T = { w: { 100: 20, 500: 50, 1000: 100, 5000: 300 }, msgs: { 1000: 30, 5000: 80, 10000: 150, 50000: 500 }, streak: { 7: 10, 30: 50, 100: 150, 365: 500 } };
      const val = parts[0] === 'w' ? (d.words.find((w) => String(w.id) === parts[1]) || {}).count : parts[0] === 'msgs' ? c.msg_count : c.streak;
      const reward = (T[parts[0]] || {})[lvl];
      if (!reward || val == null) fail('bad_key'); if (val < lvl) fail('not_reached');
      if (d.claims.some((x) => x.couple_id === cid && x.key === key)) fail('already_claimed');
      d.claims.push({ couple_id: cid, key, user_id: me, coins: reward }); d.profiles[me].coins += reward; save(d);
      return { ok: true, coins: d.profiles[me].coins, reward };
    },
    async todayQuestion() {
      const d = db(); const cid = myCouple(d); const day = todayBeirut(); const k = cid + day;
      if (d.dq[k] == null) { d.dq[k] = Math.floor(Math.random() * QS.length); save(d); }
      const q = QS[d.dq[k]]; const pid = partnerOf(d);
      const mine = d.answers.find((a) => a.cid === cid && a.day === day && a.user === me);
      const his = d.answers.find((a) => a.cid === cid && a.day === day && a.user === pid);
      const both = !!(mine && his);
      const days = [...new Set(d.answers.filter((a) => a.cid === cid).map((a) => a.day))];
      let total = 0, myOk = 0, pOk = 0;
      for (const dy of days) { const a = d.answers.find((x) => x.cid === cid && x.day === dy && x.user === me), b = d.answers.find((x) => x.cid === cid && x.day === dy && x.user === pid); if (a && b) { total++; if (a.guess === b.self) myOk++; if (b.guess === a.self) pOk++; } }
      return { id: d.dq[k], category: q[0], text: q[1], options: q[2], my_self: mine ? mine.self : null, my_guess: mine ? mine.guess : null, partner_done: !!his, partner_self: both ? his.self : null, partner_guess: both ? his.guess : null, total, my_ok: myOk, partner_ok: pOk };
    },
    async answerToday(s, g) {
      const d = db(); const cid = myCouple(d); const day = todayBeirut();
      if (!d.answers.some((a) => a.cid === cid && a.day === day && a.user === me)) d.answers.push({ cid, day, user: me, self: s, guess: g });
      save(d, { t: 'answer', cid }); return api.todayQuestion();
    },
    async addWord(label, vars) {
      const d = db(); const cid = myCouple(d);
      if (d.words.filter((w) => w.couple_id === cid).length >= 8) fail('max_words');
      const w = { id: d.seq++, couple_id: cid, label, rx: 'gen', vars, fixed: false, count: 0 }; d.words.push(w); save(d, { t: 'words', cid }); return w;
    },
    async delWord(id) { const d = db(); d.words = d.words.filter((w) => !(w.id === id && !w.fixed)); save(d, { t: 'words', cid: myCouple(d) }); },
    async updateMe(f) { const d = db(); Object.assign(d.profiles[me], f); save(d, { t: 'profile', cid: myCouple(d) }); return d.profiles[me]; },
    async upload(blob) { return await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); }); },
    async ai({ problem }) {
      await new Promise((r) => setTimeout(r, 800));
      return { summary: 'ملخص تجريبي: ' + String(problem || '').slice(0, 80), feelings: ['كل واحد عندو حق يحس هيك', 'المهم تسمعوا بعض للآخر'], steps: ['اقعدوا ربع ساعة بلا تلفونات', 'كل واحد يحكي شو بيحتاج بجملة وحدة', 'اتفقوا على خطوة صغيرة لهالأسبوع'], message: 'بحبك، وبدنا نلاقي حل سوا' };
    },
    async todayQuestion() {
      const d = db(); const cid = myCouple(d); const day = todayBeirut(); const k = cid + day;
      if (d.dq[k] == null) { d.dq[k] = Math.floor(Math.random() * QS.length); save(d); }
      const q = QS[d.dq[k]]; const pid = partnerOf(d);
      const m = d.qa.find((a) => a.cid === cid && a.day === day && a.user === me) || {};
      const pa = d.qa.find((a) => a.cid === cid && a.day === day && a.user === pid) || {};
      const mine = d.qa.filter((a) => a.cid === cid && a.user === me && a.ok != null), his = d.qa.filter((a) => a.cid === cid && a.user === pid && a.ok != null);
      return { id: d.dq[k], category: q[0], text: q[1], i18n: {}, options: q[2], my_self: m.self || null, my_choices: m.choices || null, my_guess: m.guess || null, my_guess_ok: m.ok ?? null,
        partner_self_done: !!pa.self, partner_choices: pa.self && !m.guess ? pa.choices : null, partner_self: m.guess ? pa.self || null : null, partner_guess: m.self ? pa.guess || null : null, partner_guess_ok: pa.ok ?? null,
        total: mine.length, ok: mine.filter((a) => a.ok).length, partner_total: his.length, partner_ok: his.filter((a) => a.ok).length };
    },
    qaRow(d) { const cid = myCouple(d), day = todayBeirut(); let r = d.qa.find((a) => a.cid === cid && a.day === day && a.user === me); if (!r) { r = { cid, day, user: me }; d.qa.push(r); } return r; },
    async answerSelf(t) { const d = db(); const r = api.qaRow(d); if (!r.self) { r.self = String(t).trim().slice(0, 60); const q = QS[d.dq[myCouple(d) + todayBeirut()]]; const o = q[2].filter((x) => x.toLowerCase() !== r.self.toLowerCase()).sort(() => Math.random() - 0.5).slice(0, 3); r.choices = [r.self, ...o].sort(() => Math.random() - 0.5); } save(d, { t: 'answer', cid: myCouple(d) }); return api.todayQuestion(); },
    async answerGuess(t) {
      const d = db(); const pid = partnerOf(d); const day = todayBeirut();
      if (!d.qa.some((a) => a.cid === myCouple(d) && a.day === day && a.user === pid && a.self)) fail('partner_not_answered');
      const pa = d.qa.find((a) => a.cid === myCouple(d) && a.day === day && a.user === pid); if (!pa.choices.includes(t)) fail('suspicious');
      const r = api.qaRow(d); if (!r.guess) { r.guess = t; r.ok = t === pa.self; } save(d, { t: 'answer', cid: myCouple(d) }); return api.todayQuestion();
    },
    async judgeGuess(ok) { const d = db(); const pid = partnerOf(d); const r = d.qa.find((a) => a.cid === myCouple(d) && a.day === todayBeirut() && a.user === pid); if (r && r.guess && r.ok == null) r.ok = !!ok; save(d, { t: 'answer', cid: myCouple(d) }); return api.todayQuestion(); },
    async restoreStreak() {
      const d = db(); const c = d.couples[myCouple(d)]; const p = d.profiles[me]; const today = todayBeirut();
      if (!c.last_complete || !c.streak) fail('nothing_to_restore');
      const missed = Math.round((new Date(today) - new Date(c.last_complete)) / 864e5) - 1;
      if (missed <= 0) fail('nothing_to_restore'); if (missed > 3) fail('too_late');
      const cost = [0, 10, 50, 100][missed]; if ((p.gems || 0) < cost) fail('no_gems');
      p.gems -= cost; c.last_complete = new Date(new Date(today) - 864e5).toISOString().slice(0, 10); save(d, { t: 'couple', cid: c.id });
      return { ok: true, gems: p.gems, missed, cost };
    },
    async loveMessages() { return LOVE; },
    async sendLove(id) {
      const d = db(); const p = d.profiles[me]; if (p.coins < 10) fail('no_coins'); p.coins -= 10; save(d);
      const lm = LOVE.find((x) => x.id === id); await api.send({ kind: 'love', body: lm.text, meta: { msg_id: id, category: lm.category } }); return { ok: true, coins: p.coins };
    },
    async addOccasion(title, date, kind) {
      const d = db(); const cid = myCouple(d); const n = d.occ.filter((o) => o.couple_id === cid).length; const p = d.profiles[me]; const cost = n >= 3 ? 30 : 0;
      if ((p.gems || 0) < cost) fail('no_gems'); p.gems -= cost;
      d.occ.push({ id: d.seq++, couple_id: cid, title, date, kind, created_by: me }); save(d, { t: 'couple', cid }); return { ok: true, cost, gems: p.gems };
    },
    async adminLocked() { return []; },
    async adminUnlock() {},
    async adminUsers(q = '', limit = 50, offset = 0) {
      const d = db(); const dq = q.replace(/\D/g, '');
      let ps = Object.values(d.profiles).filter((p) => !q || p.name.includes(q) || (dq && p.phone.includes(dq)));
      ps.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
      const users = ps.slice(offset, offset + limit).map((p) => { const c = p.couple_id && d.couples[p.couple_id]; const oid = c && (c.user_a === p.id ? c.user_b : c.user_a);
        return { id: p.id, name: p.name, phone: p.phone, created_at: p.created_at, coins: p.coins, gems: p.gems || 0, plus: p.plus, plus_kind: p.plus_kind || null, plus_until: p.plus_until || null, plus_gift: !!p.plus_gift, locked: false, strikes: 0, streak: c ? c.streak : null, push: 0, partner: oid && d.profiles[oid] ? d.profiles[oid].name : null }; });
      return { total: ps.length, users };
    },
    async adminGrantPlus(id, kind) {
      const d = db(); const p = d.profiles[id]; if (!p) fail('no_user');
      if (kind === 'none') Object.assign(p, { plus: false, plus_kind: null, plus_until: null, plus_gift: false });
      else { const base = Math.max(Date.now(), p.plus_until ? Date.parse(p.plus_until) : 0); const u = new Date(base); kind === 'month' ? u.setMonth(u.getMonth() + 1) : u.setFullYear(u.getFullYear() + 1);
        Object.assign(p, { plus: true, plus_kind: kind, plus_until: u.toISOString(), plus_gift: true }); }
      save(d, { t: 'profile', cid: p.couple_id }); return { plus: p.plus, plus_kind: p.plus_kind, plus_until: p.plus_until, plus_gift: p.plus_gift };
    },
    async adminGiveCoins(id, n) { const d = db(); const p = d.profiles[id]; if (!p) fail('no_user'); if (!(n >= 1 && n <= 1000000)) fail('bad_amount'); p.coins += n; save(d, { t: 'profile', cid: p.couple_id }); return p.coins; },
    async adminSetStreak(id, n) { const d = db(); const p = d.profiles[id]; const c = p && d.couples[p.couple_id]; if (!c) fail('no_couple'); c.streak = n; c.last_complete = n ? new Date(Date.now() - 864e5).toISOString().slice(0, 10) : null; save(d, { t: 'couple', cid: c.id }); return n; },
    async adminTestPush() { return { subs: 0, request: null, config: false }; },
    async adminPushLog() { return { log: [], subs_total: 0 }; },
    async setCounterUnit(u) { const d = db(); d.profiles[me].counter_unit = u; save(d, { t: 'profile', cid: d.profiles[me].couple_id }); },
    async addCounter(u) { const d = db(); const p = d.profiles[me]; if ((p.gems || 0) < 30) fail('no_gems'); p.gems -= 30; p.counter_extra = [...(p.counter_extra || []), u]; save(d, { t: 'profile', cid: p.couple_id }); return { gems: p.gems }; },
    async removeCounter(u) { const d = db(); const p = d.profiles[me]; p.counter_extra = (p.counter_extra || []).filter((x) => x !== u); save(d); },
    async e2eKeys() { const d = db(); const pid = partnerOf(d); return (d.e2e || []).filter((k) => k.user_id === me || k.user_id === pid); },
    async e2eSave(kid, pub, backup) { const d = db(); d.e2e = d.e2e || []; if (!d.e2e.some((k) => k.user_id === me && k.kid === kid)) d.e2e.push({ user_id: me, kid, pub, backup, created_at: new Date().toISOString() }); save(d); return { ok: true }; },
    async deleteMessage(id) { const d = db(); const m = d.messages.find((x) => x.id === id && x.sender === me); if (!m) fail('bad_item'); m.deleted = true; m.body = ''; m.meta = {}; save(d, { t: 'refresh', cid: m.couple_id }); return { ok: true }; },
    async deleteAccount() {
      const d = db(); const cid = myCouple(d);
      if (cid) { Object.values(d.profiles).forEach((p) => { if (p.couple_id === cid) p.couple_id = null; }); delete d.couples[cid]; d.messages = d.messages.filter((m) => m.couple_id !== cid); }
      delete d.profiles[me]; delete d.users[me]; d.e2e = (d.e2e || []).filter((k) => k.user_id !== me);
      save(d, { t: 'refresh', cid }); me = null; sessionStorage.removeItem('mz-mock-uid'); return { ok: true };
    },
    async ping() { await new Promise((r) => setTimeout(r, 30)); return true; },
    async supportSend(text) { const d = db(); const p = d.profiles[me]; d.support = d.support || []; if (!String(text || '').trim()) fail('empty'); d.support.push({ id: d.seq++, user_id: me, name: p.name, phone: p.phone, body: String(text).trim().slice(0, 1000), done: false, created_at: new Date().toISOString() }); save(d); return { ok: true }; },
    async adminSupport(all) { const d = db(); return (d.support || []).filter((x) => all || !x.done).slice().reverse(); },
    async adminSupportDone(id) { const d = db(); const x = (d.support || []).find((y) => y.id === id); if (x) x.done = true; save(d); },
    async adminResetPin(id) { const d = db(); if (!d.users[id]) fail('no_user'); const pin = String(100000 + Math.floor(Math.random() * 900000)); d.users[id].pin = pin; d.profiles[id].pin6 = false; save(d); return pin; },
    async setPin6() { const d = db(); d.profiles[me].pin6 = true; save(d); },
    async checkPin(pin) { const d = db(); if (!d.users[me] || d.users[me].pin !== pin) fail('bad_login'); return true; },
    async changePin(oldPin, newPin) { const d = db(); if (!d.users[me] || d.users[me].pin !== oldPin) fail('bad_login'); d.users[me].pin = newPin; d.profiles[me].pin6 = true; save(d); return true; },
    async markSeen(dl, rd) { const d = db(); d.profiles[me].last_seen = new Date().toISOString(); d.reads = d.reads || {}; const r = d.reads[me] || { delivered_id: 0, read_id: 0 }; r.delivered_id = Math.max(r.delivered_id, dl || 0, rd || 0); r.read_id = Math.max(r.read_id, rd || 0); d.reads[me] = r; save(d); },
    async chatStatus() { const d = db(); const pid = partnerOf(d); const r = (d.reads || {})[pid] || { delivered_id: 0, read_id: 0 }; return { last_seen: (d.profiles[pid] || {}).last_seen || null, now: new Date().toISOString(), ...r, del: d.messages.filter((m) => m.couple_id === myCouple(d) && m.deleted).map((m) => m.id) }; },
    async challengeToday() {
      const d = db(); const cid = myCouple(d); const day = todayBeirut(); d.chal = d.chal || {};
      const L = [['msgs', 500, 60], ['love', 200, 60], ['miss', 100, 50], ['images', 20, 40], ['stickers', 50, 40], ['msgs300', 300, 40], ['love100', 100, 40], ['stickers20', 20, 25]];
      const c = L[[...(cid + day)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % L.length];
      const tm = d.messages.filter((m) => m.couple_id === cid && m.created_at.slice(0, 10) === new Date().toISOString().slice(0, 10));
      const love = d.words.find((w) => w.couple_id === cid && w.rx === 'love'), miss = d.words.find((w) => w.couple_id === cid && w.rx === 'miss');
      const sum = (w) => (w ? tm.reduce((a, m) => a + ((m.counts || {})[w.id] || 0), 0) : 0);
      const prog = { msgs: tm.length, msgs300: tm.length, love: sum(love), love100: sum(love), miss: sum(miss), images: tm.filter((m) => m.kind === 'image').length, stickers: tm.filter((m) => m.kind === 'sticker').length, stickers20: tm.filter((m) => m.kind === 'sticker').length }[c[0]] || 0;
      return { key: c[0], target: c[1], reward: c[2], progress: prog, claimed: !!d.chal[cid + day] };
    },
    async challengeClaim() { const r = await api.challengeToday(); if (r.claimed) fail('already_claimed'); if (r.progress < r.target) fail('not_reached'); const d = db(); d.chal[myCouple(d) + todayBeirut()] = 1; const c = d.couples[myCouple(d)]; [c.user_a, c.user_b].forEach((u) => { d.profiles[u].coins += r.reward; }); save(d, { t: 'profile', cid: c.id }); return { ...r, claimed: true }; },
    ...MOCK_GAMES(() => db(), (d, e) => save(d, e), () => me, (d) => myCouple(d), (d) => partnerOf(d), fail, (x) => api.send(x)),
    async givePartner(type, id, amount, pay) {
      const d = db(); const p = d.profiles[me]; const pid = partnerOf(d); const pt = d.profiles[pid]; let c = 0, g = 0, nm = '';
      if (type === 'coins') { c = amount; pt.coins += amount; } else if (type === 'gems') { g = amount; pt.gems = (pt.gems || 0) + amount; }
      else if (type === 'cap') { const x = CAPSM.find((y) => y[0] === id); if (pay === 'coins') c = x[2]; else g = x[3]; d.owned.push({ owner: pid, item_type: 'cap', item_id: id }); }
      else { c = 200; d.owned.push({ owner: pid, item_type: 'frame', item_id: id }); }
      if (p.coins < c) fail('no_coins'); if ((p.gems || 0) < g) fail('no_gems'); p.coins -= c; p.gems = (p.gems || 0) - g; save(d);
      await api.send({ kind: 'present', body: nm, meta: { type, id, amount } }); return { ok: true };
    },
    async adminGiveCap(uid, id) { const d = db(); const p = d.profiles[uid]; if (!p) fail('no_user'); if (!d.owned.some((o) => o.owner === uid && o.item_type === 'cap' && o.item_id === id)) d.owned.push({ owner: uid, item_type: 'cap', item_id: id }); p.cap_id = id; save(d, { t: 'profile', cid: p.couple_id }); },
    async buyCap(id, pay) {
      const d = db(); const p = d.profiles[me]; const c = CAPSM.find((x) => x[0] === id); if (!c) fail('suspicious');
      if (d.owned.some((o) => o.owner === me && o.item_type === 'cap' && o.item_id === id)) return { ok: true };
      if (pay === 'coins') { if (p.coins < c[2]) fail('no_coins'); p.coins -= c[2]; } else { if ((p.gems || 0) < c[3]) fail('no_gems'); p.gems -= c[3]; }
      d.owned.push({ owner: me, item_type: 'cap', item_id: id }); save(d, { t: 'profile', cid: p.couple_id }); return { ok: true };
    },
    async setCap(id) { const d = db(); const p = d.profiles[me]; if (id && !d.owned.some((o) => o.owner === me && o.item_type === 'cap' && o.item_id === id)) fail('not_owned'); p.cap_id = id; save(d, { t: 'profile', cid: p.couple_id }); },
    async sendCard(title, body, pay, at) {
      const d = db(); const p = d.profiles[me]; const c = pay === 'coins' ? 100 : 0, g = pay === 'gems' ? 10 : 0;
      if (p.coins < c) fail('no_coins'); if ((p.gems || 0) < g) fail('no_gems'); p.coins -= c; p.gems = (p.gems || 0) - g;
      d.cards = d.cards || [];
      if (!at || Date.parse(at) <= Date.now() + 30000) { save(d); await api.send({ kind: 'occasion', body, meta: { title } }); return { ok: true, sent: true }; }
      d.cards.push({ id: d.seq++, sender: me, cid: myCouple(d), title, body, send_at: at, c, g }); save(d); return { ok: true, sent: false, send_at: at };
    },
    async myCards() { const d = db(); return (d.cards || []).filter((x) => x.sender === me).map(({ id, title, body, send_at }) => ({ id, title, body, send_at })); },
    async cancelCard(id) { const d = db(); const x = (d.cards || []).find((y) => y.id === id && y.sender === me); if (!x) fail('not_found'); d.cards = d.cards.filter((y) => y !== x); const p = d.profiles[me]; p.coins += x.c; p.gems = (p.gems || 0) + x.g; save(d); return { ok: true }; },
    async setSince(date, kind) { const d = db(); const c = d.couples[myCouple(d)]; c.since = date; c.since_kind = kind; c.since_set = true; save(d, { t: 'couple', cid: c.id }); return { since: date, since_kind: kind }; },
    async adminGiveGems(id, n) { const d = db(); const p = d.profiles[id]; if (!p) fail('no_user'); if (!(n >= 1 && n <= 1000000)) fail('bad_amount'); p.gems = (p.gems || 0) + n; save(d, { t: 'profile', cid: p.couple_id }); return p.gems; },
    async savePush() {},
    async delOccasion(id) { const d = db(); d.occ = d.occ.filter((o) => o.id !== id); save(d, { t: 'couple', cid: myCouple(d) }); },
    async adminStats() {
      const d = db(); const ps = Object.values(d.profiles);
      return { users: ps.length, users_new: ps.length, couples: Object.values(d.couples).filter((c) => c.user_b).length, active_today: 1, messages: d.messages.length,
        ads_total: d.ads, ads_period: d.ads, ads_today: d.ads, ads_unlock: 0, buys: d.owned.length, coins_spent: 0, gems_spent: 0, usd: 0, plus_users: ps.filter((p) => p.plus).length,
        by_kind: [{ kind: 'frame', count: 1, coins: 0, gems: 0, ad: 0 }], top: [], daily: [...Array(14)].map((_, i) => ({ day: new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10), ads: i === 13 ? d.ads : 0, buys: 0, coins: 0, users: i === 13 ? ps.length : 0 })) };
    },
    subscribe(h) {
      const cid = myCouple(db());
      const f = (e) => {
        if (e.cid !== cid) return;
        if (e.t === 'message' && h.message) h.message(e.m);
        if ((e.t === 'couple' || e.t === 'profile' || e.t === 'tap' || e.t === 'words') && h.refresh) h.refresh();
        if (e.t === 'answer' && h.answer) h.answer();
      };
      handlers.add(f); return () => handlers.delete(f);
    },
    watchJoin(cid, cb) { const f = (e) => { if (e.t === 'couple' && e.cid === cid) cb(db().couples[cid]); }; handlers.add(f); return () => handlers.delete(f); }
  };
  return api;
}
