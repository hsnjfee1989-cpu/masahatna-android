// الترجمة: النص العربي هو المفتاح، وكل لغة إلها قاموس. إذا ناقصة ترجمة بيرجع للإنكليزي ثم للعربي
import en from './en.json';
import fr from './fr.json';
import es from './es.json';
import it from './it.json';
import pt from './pt.json';
import fa from './fa.json';

const D = { en, fr, es, it, pt, fa };
export const LANGS = [['ar', 'العربية'], ['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['it', 'Italiano'], ['pt', 'Português'], ['fa', 'فارسی']];
// أول فتحة دايماً بالإنجليزي، وبعدها اللغة يلي بيختارها الشخص
const detect = () => 'en';
let cur = (() => { try { return localStorage.getItem('mz-lang') || detect(); } catch { return 'en'; } })();
export const lang = () => cur;
export const isRTL = (l = cur) => l === 'ar' || l === 'fa';
export function applyLang(l) {
  cur = l;
  try { localStorage.setItem('mz-lang', l); } catch {}
  document.documentElement.lang = l;
  document.documentElement.dir = isRTL(l) ? 'rtl' : 'ltr';
}
export function t(s, vars) {
  let r = cur === 'ar' ? s : ((D[cur] && D[cur][s]) || (cur !== 'en' && D.en[s]) || s);
  if (vars) r = r.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  return r;
}
// اسم العنصر حسب اللغة (الكاتالوج فيه عربي وإنكليزي)
export const itemName = (ar, en) => (cur === 'ar' ? ar : en || ar);
applyLang(cur);
