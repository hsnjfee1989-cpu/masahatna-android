// الوضع الليلي والنهاري، محفوظ عالجهاز
export const theme = () => { try { return localStorage.getItem('mz-theme') || 'light'; } catch { return 'light'; } };
export function applyTheme(m) {
  try { localStorage.setItem('mz-theme', m); } catch {}
  document.documentElement.dataset.theme = m;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', m === 'dark' ? '#160F19' : '#FCEEF2');
}
applyTheme(theme());
