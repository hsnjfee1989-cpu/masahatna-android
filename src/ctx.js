import { t, lang } from './i18n/index.js';
import { createContext, useContext } from 'react';
import { todayBeirut } from './api/common.js';

export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

// السعر من كاتالوج السيرفر
export const priceOf = (data, type, id) => {
  const c = (data.catalog || []).find((x) => x.item_type === type && x.item_id === id);
  return c ? c.price : null;
};
// مين المالك: الإطار للشخص، القلب والستيكرات للجوز
export const owns = (data, type, id) => {
  const pr = priceOf(data, type, id);
  if (pr === 'free') return true;
  const owner = type === 'frame' ? data.me?.id : data.couple?.id;
  return (data.owned || []).some((o) => o.owner === owner && o.item_type === type && o.item_id === id);
};
export const tagOf = (pr, own, cur) => {
  if (cur) return [t('مختار'), '#C2185B'];
  if (own) return [t('عندك'), '#2F855A'];
  if (pr === 'free') return [t('ببلاش'), '#2F855A'];
  if (pr === 'ad') return [t('بإعلان'), '#B7791F'];
  if (pr === 'plus') return ['Plus', '#7B2F8E'];
  return [t('{n} عملة', { n: pr || '?' }), '#C2185B'];
};
export const dayOf = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Beirut' }).format(new Date(iso));
export const isToday = (iso) => dayOf(iso) === todayBeirut();
export const timeOf = (iso) => new Intl.DateTimeFormat(lang(), { timeZone: 'Asia/Beirut', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
export const fmt = (n) => Number(n || 0).toLocaleString('en-US');
export const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
// كم يوم فات عالـ Streak (0 = تمام)
export function streakGap(couple, today) {
  if (!couple.last_complete || !couple.streak) return 0;
  const g = daysBetween(couple.last_complete, today) - 1;
  return g > 0 ? g : 0;
}
export const restoreCost = (gap) => [0, 10, 50, 100][gap] ?? null;
