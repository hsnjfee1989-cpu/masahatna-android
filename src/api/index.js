import { makeSupabase } from './supabase.js';
import { makeMock } from './mock.js';
import { withE2E } from './secure.js';
const cfg = (typeof window !== 'undefined' && window.MZ_CONFIG) || {};
export const api = withE2E(cfg.url && cfg.key ? makeSupabase(cfg.url, cfg.key) : makeMock());
export { niceError, compressImage, todayBeirut } from './common.js';
