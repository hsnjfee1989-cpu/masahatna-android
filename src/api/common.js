import { t } from '../i18n/index.js';
// أشياء مشتركة بين السيرفر الحقيقي ونسخة التجربة المحلية
export const todayBeirut = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Beirut' }).format(new Date());

const MSG = {
  bad_code: 'الكود غلط، تأكد منه',
  own_code: 'هيدا كودك إنت، ابعته لشريكك',
  code_taken: 'هالكود مستعمل من جوز تاني',
  no_coins: 'ما معك عملات كفاية، فيك تشوف إعلانات واربح',
  need_plus: 'هيدا مميز لمشتركين Plus',
  ads_cap: 'خلصت إعلانات اليوم، رجاع بكرا',
  not_reached: 'بعدكن ما وصلتو لهالرقم',
  already_claimed: 'هالجايزة انأخدت',
  max_words: 'الحد 8 كلمات، شيل وحدة لتضيف غيرها',
  not_owned: 'لازم تشتريه الأول',
  already_owned: 'شريكك عنده هالشي من قبل',
  no_couple: 'لازم تربط حسابك مع شريكك الأول',
  bad_item: 'هالشي مش موجود',
  registered: 'هالرقم مسجّل من قبل، فوت من «دخول»',
  no_gems: 'ما معك جواهر كفاية، كل إعلان بيعطيك 10 جواهر',
  too_late: 'فات أكتر من 3 أيام، ما عاد فينا نرجّع الـ Streak',
  nothing_to_restore: 'الـ Streak مش مقطوع',
  partner_not_answered: 'ناطرين شريكك يجاوب الأول',
  max_occasions: 'وصلتو للحد الأقصى للمناسبات',
  empty: 'اكتب شي الأول',
  not_admin: 'هالصفحة للمدير بس',
  bad_amount: 'اكتب عدد صحيح',
  no_user: 'المستخدم مش موجود',
  account_locked: 'في خطأ: حسابك متوقف بسبب نشاط غريب. تواصل مع الدعم',
  suspicious: 'في خطأ بالطلب. إذا تكرر، الحساب رح يتوقف',
  too_fast: 'عم تبعت بسرعة كتير، استنى شوي',
  too_many_tries: 'جربت أكواد كتير، استنى ساعة',
  bad_login: 'الرقم أو الـ PIN غلط',
  network: 'في مشكلة بالإنترنت، جرّب كمان مرة'
};

export function niceError(e) {
  const m = String((e && (e.message || e.error_description || e.msg)) || e || '');
  for (const k of Object.keys(MSG)) if (m.includes(k)) return t(MSG[k]);
  if (/already registered|already been registered|User already/i.test(m)) return t(MSG.registered);
  if (/Invalid login|invalid_credentials/i.test(m)) return t(MSG.bad_login);
  if (/fetch|network|Failed to/i.test(m)) return t(MSG.network);
  return m || t('صار في غلط، جرّب كمان مرة');
}

// تصغير الصورة قبل الرفع (أقصى 1280 بكسل، JPEG) حتى ما ناكل من المساحة المجانية
export async function compressImage(file, max = 1280, quality = 0.8) {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const r = Math.min(1, max / Math.max(im.width, im.height));
    const c = document.createElement('canvas');
    c.width = Math.round(im.width * r); c.height = Math.round(im.height * r);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return await new Promise((res) => c.toBlob(res, 'image/jpeg', quality));
  } finally { URL.revokeObjectURL(url); }
}

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'x' + Math.random().toString(36).slice(2) + Date.now().toString(36));
