// تفعيل إشعارات التلفون (Web Push). عالآيفون لازم يكون التطبيق مضاف عالشاشة الرئيسية
const b64 = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
export const pushSupported = () => !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const pushState = () => (pushSupported() ? Notification.permission : 'unsupported');
export async function enablePush(api) {
  if (!pushSupported()) throw new Error('unsupported');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('denied');
  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  const key = (window.MZ_CONFIG || {}).vapid;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
  await api.savePush(sub);
  return true;
}
