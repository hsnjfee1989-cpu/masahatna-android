// عدّ الكلمات الحلوة من الشات: بالعربي وبلغة النت (bhbk، b7bk، 3omri...)
// السيرفر بيحط حد أقصى 3 لكل كلمة بالرسالة الوحدة

// طرق كتابة معروفة لكلمات شائعة. بالنسخة الجاية بتنزاد من لوحة الإدارة
export const VAR = {
  'عمري': ['عمري', '3omri', '3omry', 'omri', 'omry', '3mri', '3emri'],
  'روحي': ['روحي', 'ro7i', 'rou7i', 'r7i', 'rohi', 'ro7e', 'rou7e'],
  'عيوني': ['عيوني', '3youni', '3yuni', '3iyoni', '3yoni', '3ioni', '3youne', 'eyoni'],
  'قلبي': ['قلبي', 'albi', '2albi', 'alby', '2alby', 'galbi'],
  'حياتي': ['حياتي', '7ayati', 'hayati', '7yati', '7ayate'],
  'حبيبي': ['حبيبي', 'habibi', '7abibi', '7bibi', 'habibe'],
  'حبيبتي': ['حبيبتي', 'habibti', '7abibti', '7bibti'],
  'تقبرني': ['تقبرني', 'to2borni', 'te2borni', 'tegborni'],
  'يسلملي': ['يسلملي', 'yeslamli', 'yslmli', 'yeslamle']
};

// تنظيف: بلا تشكيل، توحيد الألف، وشيل الأحرف المكررة (بحبككك = بحبك)
export function norm(t) {
  return (' ' + t + ' ').toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي')
    .replace(/(.)\1+/g, '$1');
}

const A = '[^\\u0600-\\u06FF]', L = '[^a-z0-9]';
const cnt = (n, re) => (n.match(re) || []).length;

function rxCount(n, rx) {
  if (rx === 'love') return cnt(n, new RegExp('(?<=' + A + ')(ب|ا|بي)?حبك(ي)?(?=' + A + ')', 'g'))
    + cnt(n, new RegExp('(?<=' + L + ')(b|a|ba|bi|be)?[h7][aei]?b[aei]?k(i)?(?=' + L + ')', 'g'))
    + cnt(n, new RegExp('(?<=' + L + ')bk(?=' + L + ')', 'g'))
    + cnt(n, /(love (you|u|ya)|luv (u|you)|(?<=[^a-z])ily(?=[^a-z]))/g)
    // لغات تانية: فرنسي، إسباني، إيطالي، برتغالي، فارسي
    + cnt(n, /(je t'?aime|(?<=[^a-z])jtm(?=[^a-z])|te amo|te quiero|(?<=[^a-z])tqm(?=[^a-z])|ti amo|ti voglio bene|(?<=[^a-z])tvb(?=[^a-z])|amo-te|amo voc[eê])/g)
    + cnt(n, /(دوست ?دارم|عاشقتم)/g);
  if (rx === 'miss') return cnt(n, /(اشتقتل(ك|كي|ي)|مشتاق(لك|تلك|ه)?|مشتاقتلك)/g)
    + cnt(n, new RegExp('(?<=' + L + ')(e|i)?shta[2q]tl[aei]?k(i)?(?=' + L + ')', 'g'))
    + cnt(n, new RegExp('(?<=' + L + ')mi?shta[2q](lk|lak|tlk|tlak)?(?=' + L + ')', 'g'))
    + cnt(n, /(tu me manques|te extra[nñ]o|te echo de menos|mi manchi|sinto (sua|tua) falta|saudades|دلم برات تنگ|دلتنگتم)/g);
  return 0;
}

function genCount(n, vars) {
  let c = 0;
  for (const raw of vars || []) {
    const v = norm(raw).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!v) continue;
    const ar = /[؀-ۿ]/.test(v);
    const re = ar
      ? new RegExp('(?<=[^\\u0600-\\u06FF])(يا|و)?' + v + '(?=[^\\u0600-\\u06FF])', 'g')
      : new RegExp('(?<=[^a-z0-9])' + v + '(?=[^a-z0-9])', 'g');
    c += cnt(n, re);
  }
  return c;
}

// بيرجع { [word.id]: عدد } للكلمات يلي انذكرت
export function countWords(text, words) {
  const n = norm(text), out = {};
  for (const w of words || []) {
    const k = w.rx === 'gen' ? genCount(n, w.vars) : rxCount(n, w.rx);
    if (k) out[w.id] = Math.min(k, 3);
  }
  return out;
}

// طرق الكتابة لكلمة جديدة: المعروفة + يلي كتبها المستخدم
export function varsFor(label, extra) {
  const base = label.replace(/^يا\s*/, '').trim();
  const d = VAR[base] || [base];
  const more = (extra || '').split(/[,،\s]+/).filter(Boolean);
  return Array.from(new Set(d.concat(more)));
}

export const ALSO = {
  love: 'bhbk · b7bk · ba7bk · BK · احبك · i love you',
  miss: 'eshta2tlak · مشتاقلك · shta2tlk'
};

// الجوائز: أرقام لا سهلة ولا صعبة (لازم تطابق claim_award بالسيرفر)
export const LEVELS = {
  word: [[100, 20], [500, 50], [1000, 100], [5000, 300]],
  msgs: [[1000, 30], [5000, 80], [10000, 150], [50000, 500]],
  streak: [[7, 10], [30, 50], [100, 150], [365, 500]]
};
