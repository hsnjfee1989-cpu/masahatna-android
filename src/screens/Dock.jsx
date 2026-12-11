// الشريط السفلي السائل المتوهّج (Liquid Silk Dock): حركة الانحناء، الجوهرة، الشرارات، والنغمة
import React, { useEffect, useRef } from 'react';

const ICONS = {
  home: <svg className="ico-home" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" /></svg>,
  chat: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4a2 2 0 0 0-2 2v17l4-3.5h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z" /><circle className="cd1" cx="8.2" cy="10" r="1.4" fill="var(--ms-dot)" /><circle className="cd2" cx="12" cy="10" r="1.4" fill="var(--ms-dot)" /><circle className="cd3" cx="15.8" cy="10" r="1.4" fill="var(--ms-dot)" /></svg>,
  letters: <svg style={{ overflow: 'visible' }} viewBox="0 0 24 24" fill="currentColor"><path className="ico-lheart" d="M12 9.2l-.7-.65C9.2 6.7 8 5.6 8 4.2 8 3.1 8.9 2.2 10 2.2c.65 0 1.25.3 1.65.8.4-.5 1-.8 1.65-.8 1.1 0 2 .9 2 2 0 1.4-1.2 2.5-3.3 4.35L12 9.2z" fill="#F4C77B" /><path d="M20 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2zm0 3.5-8 5-8-5V8l8 5 8-5v1.5z" /></svg>,
  stats: <svg viewBox="0 0 24 24" fill="currentColor"><rect className="sbar sb1" x="4" y="12" width="4" height="8" rx="1.6" /><rect className="sbar sb2" x="10" y="7" width="4" height="13" rx="1.6" /><rect className="sbar sb3" x="16" y="4" width="4" height="16" rx="1.6" /></svg>,
  challenges: <svg className="ico-trophy" viewBox="0 0 24 24" fill="currentColor"><path d="M19 5h-2V3H7v2H5a1 1 0 0 0-1 1v3a4 4 0 0 0 3.2 3.92A5.02 5.02 0 0 0 11 15.9V19H8v2h8v-2h-3v-3.1a5.02 5.02 0 0 0 3.8-2.98A4 4 0 0 0 20 9V6a1 1 0 0 0-1-1zM6 9V7h1v3.83A2 2 0 0 1 6 9zm12 0a2 2 0 0 1-1 1.83V7h1v2z" /></svg>,
  more: <svg className="ico-more" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="6.5" height="6.5" rx="2" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="2" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="2" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" /></svg>,
};
const NOTES = { home: 523.25, chat: 587.33, letters: 659.25, stats: 783.99, challenges: 880, more: 1046.5 };
const H = 104;

export default function Dock({ items, active, badges, hideBadge, onGo }) {
  const root = useRef(null), svg = useRef(null), fill = useRef(null), rimB = useRef(null), rimG = useRef(null), jewel = useRef(null), canvas = useRef(null);
  const st = useRef({ w: 396, cur: -1, target: 0, vel: 0, sparks: [], ac: null, click: false });

  const centerOf = (k) => {
    const d = root.current, b = d && d.querySelector(`[data-tab="${k}"]`);
    if (!b) return null; const dr = d.getBoundingClientRect(), br = b.getBoundingClientRect();
    return br.left - dr.left + br.width / 2;
  };
  const chime = (f) => {
    try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const s = st.current; if (!s.ac) s.ac = new AC(); if (s.ac.state === 'suspended') s.ac.resume();
      const now = s.ac.currentTime, o = s.ac.createOscillator(), g = s.ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.05, now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      o.connect(g); g.connect(s.ac.destination); o.start(now); o.stop(now + 0.52); } catch {}
  };
  const spark = (x, y) => { for (let i = 0; i < 16; i++) { const a = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.4, v = 1.4 + Math.random() * 2.4; st.current.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.7, r: 1.4 + Math.random() * 2.1, life: 1, gold: i % 2 === 0 }); } };

  useEffect(() => {
    const s = st.current, ctx = canvas.current.getContext('2d');
    const resize = () => {
      s.w = Math.max(280, root.current.clientWidth); svg.current.setAttribute('viewBox', `0 0 ${s.w} ${H}`);
      const dpr = Math.min(window.devicePixelRatio || 1, 2); canvas.current.width = Math.floor(s.w * dpr); canvas.current.height = Math.floor(148 * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const c = centerOf(activeRef.current); if (c != null) { s.target = c; s.cur = c; } if (s.kick) { s.cur = s.target - 0.5; s.kick(); }
    };
    const path = (cx) => {
      const top = 30, dip = 38, sp = 52, l = Math.max(16, cx - sp), r = Math.min(s.w - 16, cx + sp);
      const rim = `M 0 ${top} L ${l.toFixed(1)} ${top} C ${(cx - sp * 0.52).toFixed(1)} ${top}, ${(cx - sp * 0.46).toFixed(1)} ${top + dip}, ${cx.toFixed(1)} ${top + dip} C ${(cx + sp * 0.46).toFixed(1)} ${top + dip}, ${(cx + sp * 0.52).toFixed(1)} ${top}, ${r.toFixed(1)} ${top} L ${s.w} ${top}`;
      return [rim, rim + ` L ${s.w} ${H} L 0 ${H} Z`];
    };
    let raf = 0;
    // الحركة بتشتغل بس وقت في شي عم يتحرك، وبعدها بتوقف لتريّح التلفون
    const loop = () => {
      raf = 0;
      s.vel = (s.vel + (s.target - s.cur) * 0.16) * 0.72; s.cur += s.vel;
      const [rim, f] = path(s.cur); fill.current.setAttribute('d', f); rimB.current.setAttribute('d', rim); rimG.current.setAttribute('d', rim); jewel.current.style.left = s.cur.toFixed(2) + 'px';
      ctx.clearRect(0, 0, s.w, 148);
      for (let i = s.sparks.length - 1; i >= 0; i--) { const p = s.sparks[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.04; p.life -= 0.028; if (p.life <= 0) { s.sparks.splice(i, 1); continue; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2); ctx.fillStyle = p.gold ? `rgba(244,199,123,${p.life.toFixed(2)})` : `rgba(255,77,141,${p.life.toFixed(2)})`; ctx.fill(); }
      const moving = Math.abs(s.target - s.cur) > 0.2 || Math.abs(s.vel) > 0.05 || s.sparks.length;
      if (moving) raf = requestAnimationFrame(loop); else { s.cur = s.target; }
    };
    s.kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    resize(); window.addEventListener('resize', resize); s.kick();
    const ro = window.ResizeObserver ? new ResizeObserver(resize) : null; if (ro) ro.observe(root.current);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); if (ro) ro.disconnect(); };
  }, []); // eslint-disable-line

  const activeRef = useRef(active); activeRef.current = active;
  useEffect(() => {
    const s = st.current, c = centerOf(active); if (c == null) return;
    s.target = c; if (s.cur < 0) s.cur = c;
    // لمعة الحفّة بتمشي مرتين بس بعد كل تنقيل
    const g = rimG.current; if (g) { g.style.animation = 'none'; void g.getBoundingClientRect(); g.style.animation = ''; }
    if (s.click) { s.click = false; spark(c + 0, 74); chime(NOTES[active]); }
    if (s.kick) s.kick();
  }, [active]); // eslint-disable-line

  return (
    <div ref={root} className="ms-liquid-dock">
      <canvas ref={canvas} className="ms-spark-canvas" />
      <svg ref={svg} className="ms-liquid-svg" viewBox={`0 0 396 ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="msSilkGlowGrad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#FF4D8D" stopOpacity="0" /><stop offset="28%" stopColor="#FF4D8D" stopOpacity="1" /><stop offset="72%" stopColor="#F4C77B" stopOpacity="1" /><stop offset="100%" stopColor="#F4C77B" stopOpacity="0" /></linearGradient></defs>
        <path ref={fill} className="ms-liquid-fill" d="" /><path ref={rimB} className="ms-liquid-rim-base" d="" /><path ref={rimG} className="ms-liquid-rim-glow" d="" />
      </svg>
      <div ref={jewel} className="ms-magnetic-jewel" />
      <nav className="ms-dock-buttons">
        {items.map(([k, label]) => (
          <button key={k} type="button" data-tab={k} className={'ms-dock-btn' + (k === active ? ' active' : '')} aria-current={k === active ? 'page' : undefined}
            onClick={() => { st.current.click = true; if (k === active) { const c = centerOf(k); if (c != null) { spark(c, 74); chime(NOTES[k]); if (st.current.kick) st.current.kick(); } st.current.click = false; } onGo(k); }}>
            <span className="ms-dock-icon">{badges[k] > 0 && !hideBadge(k) && <span className="ms-chat-badge">{badges[k] > 99 ? '99+' : badges[k]}</span>}{ICONS[k]}</span>
            <span className="ms-dock-label">{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
