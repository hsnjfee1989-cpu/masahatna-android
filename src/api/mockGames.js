// نسخة الألعاب للتجربة المحلية (نفس قواعد السيرفر)
const line = (b, w, h, need) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = b[y * w + x]; if (!v) continue;
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
      let ok = true;
      for (let k = 1; k < need; k++) { const X = x + dx * k, Y = y + dy * k; if (X < 0 || X >= w || Y >= h || b[Y * w + X] !== v) { ok = false; break; } }
      if (ok) return v;
    }
  }
  return null;
};
export function MOCK_GAMES(db, save, me, myCouple, partnerOf, fail, sendMsg) {
  const view = (g) => {
    const st = JSON.parse(JSON.stringify(g.state)); const m = me();
    if (g.kind === 'rps') { st.mine = st.picks[m] || null; st.partner_picked = Object.keys(st.picks).some((k) => k !== m); delete st.picks; }
    if (g.kind === 'mem') st.cards = st.cards.map((c, i) => (st.found[i] || st.flip.includes(i) || st.last.includes(i) ? c : null));
    return { id: g.id, kind: g.kind, state: st, turn: g.turn, status: g.status, winner: g.winner, created_by: g.created_by };
  };
  const all = (d) => (d.games = d.games || []).filter((g) => g.cid === myCouple(d));
  return {
    async gamesHome() {
      const d = db(); const m = me(); const r = {};
      for (const k of ['ttt', 'c4', 'rps', 'mem']) { const gs = all(d).filter((g) => g.kind === k); const act = gs.filter((g) => g.status === 'active').pop();
        r[k] = { me: gs.filter((g) => g.status === 'done' && g.winner === m).length, partner: gs.filter((g) => g.status === 'done' && g.winner && g.winner !== m).length, draw: gs.filter((g) => g.status === 'done' && !g.winner).length, active: act ? view(act) : null }; }
      return r;
    },
    async gameNew(kind) {
      const d = db(); const act = all(d).find((g) => g.kind === kind && g.status === 'active'); if (act) return view(act);
      let st;
      if (kind === 'ttt') st = { b: Array(9).fill(null) }; else if (kind === 'c4') st = { b: Array(42).fill(null) }; else if (kind === 'rps') st = { round: 1, picks: {}, score: {}, last: null };
      else { const k = ['e01', 'e02', 'e03', 'e05', 'e06', 'e07', 'e10', 'e11']; st = { cards: [...k, ...k].sort(() => Math.random() - 0.5), flip: [], last: [], found: {} }; }
      const g = { id: d.seq++, cid: myCouple(d), kind, state: st, turn: kind === 'rps' ? null : me(), status: 'active', winner: null, created_by: me() };
      d.games.push(g); save(d, { t: 'couple', cid: g.cid }); if (sendMsg) await sendMsg({ kind: 'game', body: kind, meta: { game_id: g.id, kind } }); return view(g);
    },
    async gameGet(id) { const d = db(); const g = all(d).find((x) => x.id === id); if (!g) fail('not_found'); return view(g); },
    async gameQuit(id) { const d = db(); const g = all(d).find((x) => x.id === id); g.status = 'done'; g.winner = partnerOf(d); save(d); return view(g); },
    async gameMove(id, mv) {
      const d = db(); const g = all(d).find((x) => x.id === id); const m = me(), pt = partnerOf(d); const st = g.state;
      if (g.status !== 'active') return view(g);
      if (g.kind !== 'rps' && g.turn !== m) fail('not_your_turn');
      if (g.kind === 'ttt' || g.kind === 'c4') {
        let i = mv.i; const w = g.kind === 'ttt' ? 3 : 7, h = g.kind === 'ttt' ? 3 : 6;
        if (g.kind === 'c4') { i = null; for (let r = 5; r >= 0; r--) if (!st.b[r * 7 + mv.c]) { i = r * 7 + mv.c; break; } if (i == null) fail('column_full'); }
        if (st.b[i]) fail('suspicious'); st.b[i] = m; g.turn = pt;
        const win = line(st.b, w, h, g.kind === 'ttt' ? 3 : 4); if (win) { g.status = 'done'; g.winner = win; } else if (st.b.every(Boolean)) g.status = 'done';
      } else if (g.kind === 'rps') {
        if (st.picks[m]) return view(g); st.picks[m] = mv.pick;
        if (st.picks[pt]) { const a = mv.pick, b = st.picks[pt]; let win = null; if (a !== b) win = (a === 'r' && b === 's') || (a === 'p' && b === 'r') || (a === 's' && b === 'p') ? m : pt;
          if (win) st.score[win] = (st.score[win] || 0) + 1; st.last = { [m]: a, [pt]: b, win }; st.picks = {}; st.round++;
          if ((st.score[m] || 0) >= 3) { g.status = 'done'; g.winner = m; } else if ((st.score[pt] || 0) >= 3) { g.status = 'done'; g.winner = pt; } }
      } else {
        const i = mv.i; if (st.found[i] || st.flip.includes(i)) fail('suspicious'); st.flip.push(i); st.last = [];
        if (st.flip.length === 2) { const [a, b] = st.flip; if (st.cards[a] === st.cards[b]) { st.found[a] = m; st.found[b] = m; } else { st.last = [a, b]; g.turn = pt; } st.flip = []; }
        if (Object.keys(st.found).length === 16) { const n = Object.values(st.found).filter((x) => x === m).length; g.status = 'done'; g.winner = n > 8 ? m : n < 8 ? pt : null; }
      }
      save(d, { t: 'couple', cid: g.cid }); return view(g);
    }
  };
}
