import { createClient } from '@supabase/supabase-js';
import { todayBeirut, uid } from './common.js';

// التسجيل بالرقم والـ PIN: منحوّلهن لإيميل وكلمة سر داخلية (بلا SMS وبلا تأكيد إيميل)
const email = (phone) => `p${phone}@masahatna.app`;
const pass = (phone, pin) => `mz-${pin}-${phone}`;

export function makeSupabase(url, key) {
  const sb = createClient(url, key, { auth: { persistSession: true, storageKey: 'mz-auth', autoRefreshToken: true } });
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  // الدوال بترجع {error} لما في محاولة غريبة (حتى ينحفظ الإنذار)، فمنحوّلها لخطأ
  const rpc = async (fn, args) => { const r = ok(await sb.rpc(fn, args || {})); if (r && typeof r === 'object' && !Array.isArray(r) && r.error) throw new Error(r.error); return r; };
  let me = null, couple = null, myPhone = null, catalogCache = null, adminCache = null, lastHouse = 0, cacheFor = null;

  return {
    kind: 'supabase',
    async session() { const { data } = await sb.auth.getSession(); me = data.session?.user?.id || null; return me; },
    async register({ name, phone, pin }) {
      const r = await sb.auth.signUp({ email: email(phone), password: pass(phone, pin) });
      if (r.error) {
        // إذا التسجيل الأول انقطع بالنص: نفس الرقم ونفس الـ PIN بيكمّل التسجيل
        if (!/already/i.test(r.error.message || '')) throw r.error;
        const s = await sb.auth.signInWithPassword({ email: email(phone), password: pass(phone, pin) });
        if (s.error) throw r.error;
        await this.session();
        const has = ok(await sb.from('profiles').select('id').eq('id', me).maybeSingle());
        if (has) return;
        await rpc('create_profile', { p_name: name, p_phone: phone });
        return;
      }
      if (!r.data.session) { const s = await sb.auth.signInWithPassword({ email: email(phone), password: pass(phone, pin) }); if (s.error) throw s.error; }
      await this.session();
      await rpc('create_profile', { p_name: name, p_phone: phone });
      if (String(pin).length >= 6) await sb.rpc('set_pin6');
    },
    async login({ phone, pin }) {
      const r = await sb.auth.signInWithPassword({ email: email(phone), password: pass(phone, pin) });
      if (r.error) throw r.error;
      await this.session();
    },
    async logout() { await sb.auth.signOut(); me = null; couple = null; },

    // كل الطلبات بنفس الوقت (رحلة وحدة عالسيرفر بدل 6 ورا بعض)، والأشياء يلي ما بتتغيّر منحفظها
    async load() {
      await this.session();
      if (cacheFor !== me) { cacheFor = me; adminCache = null; lastHouse = 0; }
      const now = Date.now();
      const housekeeping = now - lastHouse > 300000 ? (lastHouse = now, Promise.all([
        sb.rpc('refresh_plus').then((r) => !!(r.data && r.data.granted), () => false), sb.rpc('deliver_due').then(() => {}, () => {})]).then((x) => x[0])) : Promise.resolve(false);
      const q = (p) => Promise.resolve(p).then((r) => { if (r.error) throw r.error; return r.data || []; });
      const [profiles, couples, words, owned, claims, catalog, taps, occasions, admin, plusGrant] = await Promise.all([
        q(sb.from('profiles').select('*')),
        q(sb.from('couples').select('*')),
        q(sb.from('words').select('*').order('id')),
        q(sb.from('owned').select('*')),
        q(sb.from('claims').select('*')),
        catalogCache ? catalogCache : q(sb.from('catalog').select('*')).then((r) => (catalogCache = r)),
        q(sb.from('streak_taps').select('*').eq('day', todayBeirut())),
        q(sb.from('occasions').select('*').order('date')).catch(() => []),
        adminCache !== null ? adminCache : sb.rpc('is_admin').then((r) => (adminCache = !!r.data), () => false),
        housekeeping
      ]);
      const mine = profiles.find((p) => p.id === me) || null;
      myPhone = mine ? mine.phone : null;
      couple = mine && mine.couple_id ? couples.find((c) => c.id === mine.couple_id) || null : null;
      const partner = profiles.find((p) => p.id !== me) || null;
      return { me: mine, partner, couple, words: couple ? words : [], owned, claims: couple ? claims : [], catalog, taps: couple ? taps : [], occasions: couple ? occasions : [], admin, plusGrant };
    },
    async messages(limit = 200) {
      if (!couple) return [];
      const rows = ok(await sb.from('messages').select('*').eq('couple_id', couple.id).order('id', { ascending: false }).limit(limit));
      return rows.reverse();
    },
    async send({ kind, body, counts, meta }) {
      return ok(await sb.from('messages').insert({ couple_id: couple.id, kind, body, counts: counts || {}, meta: meta || {} }).select().single());
    },
    async e2eKeys() { return ok(await sb.from('e2e_keys').select('user_id, kid, pub, backup, created_at')); },
    e2eSave: (kid, pub, backup) => rpc('e2e_save', { p_kid: kid, p_pub: pub, p_backup: backup }),
    deleteMessage: (id) => rpc('delete_message', { p_id: id }),
    async deleteAccount() { await rpc('delete_account'); try { await sb.auth.signOut(); } catch {} me = null; couple = null; },
    setPin6: () => rpc('set_pin6'),
    // التأكد من الرمز: منجرّب ندخل فيه (بلا ما نغيّر الجلسة)
    async checkPin(pin) { const r = await sb.auth.signInWithPassword({ email: email(myPhone), password: pass(myPhone, pin) }); if (r.error) throw new Error('bad_login'); return true; },
    async changePin(oldPin, newPin) {
      await this.checkPin(oldPin);
      const r = await sb.auth.updateUser({ password: pass(myPhone, newPin) }); if (r.error) throw r.error;
      await rpc('set_pin6'); return true;
    },
    async ping() { const r = await sb.rpc('is_admin'); if (r.error) throw r.error; return true; },
    supportSend: (text) => rpc('support_send', { p_text: text }),
    adminSupport: (all) => rpc('admin_support', { p_all: !!all }),
    adminSupportDone: (id) => rpc('admin_support_done', { p_id: id }),
    adminResetPin: (id) => rpc('admin_reset_pin', { p_user: id }),
    createCouple: () => rpc('create_couple'),
    joinCouple: async (code) => { const r = await rpc('join_couple', { p_code: code }); if (!r || !r.id) throw new Error('bad_code'); return r; },
    tapHeart: () => rpc('tap_heart'),
    setHeart: (id, mode, word) => rpc('set_heart', { p_heart: id, p_mode: mode, p_word: word }),
    buy: (type, id) => rpc('buy', { p_type: type, p_id: id }),
    setFrame: (id) => rpc('set_frame', { p_id: id }),
    sendGift: (id) => rpc('send_gift', { p_id: id }),
    trialPlus: () => rpc('trial_plus'),
    adReward: () => rpc('ad_reward'),
    claimAward: (key) => rpc('claim_award', { p_key: key }),
    todayQuestion: () => rpc('today_question'),
    answerSelf: (t) => rpc('answer_self', { p_text: t }),
    answerGuess: (t) => rpc('answer_guess', { p_text: t }),
    judgeGuess: (ok) => rpc('judge_guess', { p_ok: ok }),
    restoreStreak: () => rpc('restore_streak'),
    sendLove: (id) => rpc('send_love_message', { p_id: id }),
    async loveMessages() { return ok(await sb.from('love_messages').select('id, category, lang, text').limit(5000)); },
    addOccasion: (title, date, kind) => rpc('add_occasion', { p_title: title, p_date: date, p_kind: kind }),
    async delOccasion(id) { ok(await sb.from('occasions').delete().eq('id', id)); },
    adminStats: (days) => rpc('admin_stats', { p_days: days }),
    adminLocked: () => rpc('admin_locked'),
    adminUnlock: (id) => rpc('admin_unlock', { p_user: id }),
    adminUsers: (q, limit, offset) => rpc('admin_users', { p_q: q || '', p_limit: limit || 50, p_offset: offset || 0 }),
    adminGrantPlus: (id, kind) => rpc('admin_grant_plus', { p_user: id, p_kind: kind }),
    adminGiveGems: (id, n) => rpc('admin_give_gems', { p_user: id, p_amount: n }),
    adminGiveCoins: (id, n) => rpc('admin_give_coins', { p_user: id, p_amount: n }),
    adminSetStreak: (id, n) => rpc('admin_set_streak', { p_user: id, p_n: n }),
    adminTestPush: () => rpc('admin_test_push'),
    adminPushLog: () => rpc('admin_push_log'),
    setCounterUnit: (u) => rpc('set_counter_unit', { p_unit: u }),
    addCounter: (u) => rpc('add_counter', { p_unit: u }),
    removeCounter: (u) => rpc('remove_counter', { p_unit: u }),
    markSeen: (d, r) => rpc('mark_seen', { p_delivered: d || 0, p_read: r || 0 }),
    chatStatus: () => rpc('chat_status'),
    challengeToday: () => rpc('challenge_today'),
    challengeClaim: () => rpc('challenge_claim'),
    gamesHome: () => rpc('games_home'),
    gameNew: (kind) => rpc('game_new', { p_kind: kind }),
    gameGet: (id) => rpc('game_get', { p_id: id }),
    gameMove: (id, move) => rpc('game_move', { p_id: id, p_move: move }),
    gameQuit: (id) => rpc('game_quit', { p_id: id }),
    givePartner: (type, id, amount, pay) => rpc('give_partner', { p_type: type, p_id: id || 0, p_amount: amount || 0, p_pay: pay || 'coins' }),
    adminGiveCap: (id, cap) => rpc('admin_give_cap', { p_user: id, p_id: cap }),
    buyCap: (id, pay) => rpc('buy_cap', { p_id: id, p_pay: pay }),
    setCap: (id) => rpc('set_cap', { p_id: id }),
    sendCard: (title, body, pay, at) => rpc('send_occasion_card', { p_title: title, p_body: body, p_pay: pay, p_at: at || null }),
    myCards: () => rpc('my_cards'),
    cancelCard: (id) => rpc('cancel_card', { p_id: id }),
    setSince: (date, kind) => rpc('set_since', { p_date: date, p_kind: kind }),
    savePush: (sub) => { const j = sub.toJSON(); return rpc('save_push', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }); },
    async addWord(label, vars) { return ok(await sb.from('words').insert({ couple_id: couple.id, label, vars }).select().single()); },
    async delWord(id) { ok(await sb.from('words').delete().eq('id', id)); },
    async updateMe(fields) { return ok(await sb.from('profiles').update(fields).eq('id', me).select().single()); },
    async upload(blob, folder) {
      const path = `${folder || couple?.id || me}/${uid()}.jpg`;
      ok(await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg', upsert: false }));
      return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
    },
    subscribe(h) {
      if (!couple) return () => {};
      const cid = couple.id;
      const ch = sb.channel('couple-' + cid)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `couple_id=eq.${cid}` }, (p) => h.message && h.message(p.new))
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'couples', filter: `id=eq.${cid}` }, (p) => h.couple && h.couple(p.new))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'streak_taps', filter: `couple_id=eq.${cid}` }, (p) => h.tap && h.tap(p.new))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'words', filter: `couple_id=eq.${cid}` }, () => h.words && h.words())
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `couple_id=eq.${cid}` }, (p) => h.profile && h.profile(p.new))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'occasions', filter: `couple_id=eq.${cid}` }, () => h.refresh && h.refresh())
        .subscribe();
      return () => { sb.removeChannel(ch); };
    },
    // قبل ما ينضم الشريك: منسمع على جدول الجوز لنعرف إيمتى انضم
    watchJoin(cid, cb) {
      const ch = sb.channel('join-' + cid)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'couples', filter: `id=eq.${cid}` }, (p) => cb(p.new))
        .subscribe();
      return () => sb.removeChannel(ch);
    }
  };
}
