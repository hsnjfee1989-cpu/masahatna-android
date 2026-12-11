import { LEVELS } from './words.js';
// بيحسب مجموعات الجوائز: لكل كلمة، والرسايل، والـ Streak
export function awardGroups(data) {
  const claimed = new Set((data.claims || []).map((c) => c.key));
  const group = (id, title, val, lv, unit) => {
    const next = lv.find(([n]) => val < n), prev = [...lv].reverse().find(([n]) => val >= n);
    const base = prev ? prev[0] : 0, target = next ? next[0] : lv[lv.length - 1][0];
    return {
      id, title, val, unit, next, w: next ? Math.round(((val - base) / (target - base)) * 100) : 100,
      sub: next ? 'الجايزة الجاية عند ' + target.toLocaleString('en-US') + ' (+' + next[1] + ' عملة)' : 'خلّصتو كل المراحل',
      rows: lv.map(([n, r]) => { const key = id + ':' + n; return { key, n, r, reached: val >= n, got: claimed.has(key) }; })
    };
  };
  return (data.words || []).map((w) => group('w:' + w.id, '«' + w.label + '»', w.count, LEVELS.word, 'مرة'))
    .concat([group('msgs', 'الرسايل', data.couple?.msg_count || 0, LEVELS.msgs, 'رسالة'), group('streak', 'الـ Streak', data.couple?.streak || 0, LEVELS.streak, 'يوم')]);
}
export const readyCount = (data) => awardGroups(data).reduce((a, g) => a + g.rows.filter((r) => r.reached && !r.got).length, 0);
