// Football Cartoon Studio — visual effects (fx) and on-screen graphics (overlays).
// fx run in world space (bursts, symbols over heads) or screen space (flash, confetti, speed lines).
// overlays are broadcast-style graphics: title banners, date stamps, name tags, scoreboards, stats, chapter cards.
'use strict';
(function () {
const W = 1920, H = 1080;
const FX = {}, OV = {};
const life = (t, a, d) => clamp((t - a) / d);
// ---------- fx (o: spec, k: 0..1 progress, t: scene time, env: {pos(id) -> screen anchor}) ----------
FX.flash = (ctx, o, k) => { ctx.fillStyle = `rgba(255,255,255,${(1 - k) * (o.amount || .85)})`; ctx.fillRect(0, 0, W, H); };
FX.dip = (ctx, o, k) => { ctx.fillStyle = `rgba(0,0,0,${Math.sin(k * Math.PI) * (o.amount || 1)})`; ctx.fillRect(0, 0, W, H); };
FX.confetti = (ctx, o, k, t) => { const R = rng(o.seed || 7), cols = o.colors || ['#e0262f', '#f2c230', '#2a6fd0', '#ffffff', '#3fa35b']; const el = k * (o.dur || 4);
  for (let i = 0; i < 160; i++) { const x0 = R() * W, sp = 180 + R() * 260, ph = R() * 6, del = R() * 1.2; const tt = el - del; if (tt < 0) continue; const y = -40 + tt * sp, x = x0 + Math.sin(tt * 2.2 + ph) * 50; if (y > H + 40) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(tt * 4 + ph); ctx.scale(1, Math.cos(tt * 7 + ph)); ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(-9, -5, 18, 10); ctx.restore(); } };
FX.speedlines = (ctx, o, k, t) => { const R = rng(Math.floor(t * 12)); ctx.save(); ctx.globalAlpha = Math.sin(k * Math.PI) * .8; ctx.fillStyle = '#fff'; const cx = o.cx || W / 2, cy = o.cy || H / 2;
  for (let i = 0; i < 60; i++) { const a = R() * TAU, r0 = 420 + R() * 300, r1 = 1300, w = .004 + R() * .006; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1); ctx.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1); ctx.fill(); } ctx.restore(); };
FX.vignette_pulse = (ctx, o, k) => { const g = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 1100); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(120,0,0,${Math.sin(k * Math.PI) * .5})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
FX.rain = (ctx, o, k, t) => { const R = rng(3); ctx.strokeStyle = 'rgba(200,220,255,.55)'; ctx.lineWidth = 3; for (let i = 0; i < 220; i++) { const x = (R() * W * 1.2 + t * 300) % (W * 1.2) - 100, y = (R() * H + t * 1400 * (.8 + R() * .4)) % (H + 100) - 50; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y + 34); ctx.stroke(); } ctx.fillStyle = 'rgba(20,30,60,.18)'; ctx.fillRect(0, 0, W, H); };
FX.snow = (ctx, o, k, t) => { const R = rng(5); ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 160; i++) { const x = (R() * W + Math.sin(t + i) * 30), y = (R() * H + t * 90 * (.6 + R() * .6)) % (H + 20) - 10; circle(ctx, x, y, 3 + R() * 4); ctx.fill(); } };
FX.fireworks = (ctx, o, k, t) => { for (let j = 0; j < 4; j++) { const R = rng(j * 31 + 1), per = 1.6, tt = ((t + j * .45) % per) / per, bx = 200 + R() * (W - 400), by = 120 + R() * 300, col = ['#f2c230', '#e0262f', '#5fb0ff', '#ffffff'][j];
  ctx.save(); ctx.globalAlpha = 1 - tt; ctx.strokeStyle = col; ctx.lineWidth = 5; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = tt * 170; ctx.beginPath(); ctx.moveTo(bx + Math.cos(a) * r * .6, by + Math.sin(a) * r * .6); ctx.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); ctx.stroke(); } ctx.restore(); } };
FX.smoke = (ctx, o, k, t) => { for (let i = 0; i < 8; i++) puff(ctx, (i * 271 + t * 40) % (W + 200) - 100, H - 80 - (i % 3) * 60 - Math.sin(t + i) * 20, 120, o.color || '#d84a3a', i, .35); };
// actor-anchored symbols (world -> screen anchors passed in env)
function anchor(env, o, dy = 0) { const a = o.target ? env.anchor(o.target) : null; return a ? [a.head[0] + (o.dx || 0) * a.scale, a.head[1] - (130 + dy) * a.scale, a.scale] : [o.x != null ? o.x * W : W / 2, o.y != null ? o.y * H : H / 3, 1]; }
FX.burst = (ctx, o, k, t, env) => { const [x, y, s] = anchor(env, o, -40); const sc = EASE.back(clamp(k * 3)) * (1 - clamp((k - .7) / .3)); if (sc <= 0) return; burst(ctx, x, y, 110 * s * sc * (o.size || 1), 13, o.color || '#ffd23a', 5, .55, 6); if (o.text) text(ctx, o.text, x, y, 60 * s * sc, '#fff', FCS.INK, 9, 'Anton'); };
FX.exclaim = (ctx, o, k, t, env) => { const [x, y, s] = anchor(env, o); const sc = EASE.back(clamp(k * 4)) * (1 - clamp((k - .8) / .2)); if (sc <= 0) return; text(ctx, '!', x + Math.sin(t * 30) * 2, y, 140 * s * sc, '#ffd23a', FCS.INK, 12 * s, 'Anton'); };
FX.question = (ctx, o, k, t, env) => { const [x, y, s] = anchor(env, o); const sc = EASE.back(clamp(k * 4)) * (1 - clamp((k - .85) / .15)); if (sc <= 0) return; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 3) * .15); text(ctx, '?', 0, 0, 130 * s * sc, '#ffffff', FCS.INK, 12 * s, 'Anton'); ctx.restore(); };
FX.hearts = (ctx, o, k, t, env) => { const [x, y, s] = anchor(env, o, -20); for (let i = 0; i < 4; i++) { const kk = (k * 2 + i * .25) % 1; ctx.save(); ctx.globalAlpha = 1 - kk; ctx.translate(x + Math.sin(kk * 6 + i) * 40 * s, y - kk * 160 * s); ctx.scale(s * (1 + kk * .4), s * (1 + kk * .4)); ctx.beginPath(); ctx.moveTo(0, 14); ctx.bezierCurveTo(-34, -8, -18, -34, 0, -16); ctx.bezierCurveTo(18, -34, 34, -8, 0, 14); fillStroke(ctx, '#e0262f', 4); ctx.restore(); } };
FX.stars = (ctx, o, k, t, env) => { const [x, y, s] = anchor(env, o, 20); for (let i = 0; i < 5; i++) { const a = t * 3 + i * TAU / 5; star5(ctx, x + Math.cos(a) * 90 * s, y + 60 * s + Math.sin(a) * 26 * s, 20 * s, a, '#ffe14d', 3); } };
FX.sweat_drops = (ctx, o, k, t, env) => { const [x, y, s] = anchor(env, o, -60); for (let i = 0; i < 3; i++) { const kk = (k * 3 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - kk; ctx.translate(x + (i - 1) * 70 * s, y + kk * 60 * s); ctx.beginPath(); ctx.moveTo(0, -18 * s); ctx.quadraticCurveTo(12 * s, 0, 0, 10 * s); ctx.quadraticCurveTo(-12 * s, 0, 0, -18 * s); fillStroke(ctx, '#8fd8ff', 3); ctx.restore(); } };
FX.anger = (ctx, o, k, t, env) => { const [x, y, s] = anchor(env, o, 10); ctx.save(); ctx.translate(x + 70 * s, y + 40 * s); ctx.scale(s * (1 + Math.sin(t * 12) * .08), s * (1 + Math.sin(t * 12) * .08)); ctx.strokeStyle = '#e0262f'; ctx.lineWidth = 9; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; ctx.beginPath(); ctx.arc(Math.cos(a) * 22, Math.sin(a) * 22, 15, a + 2.1, a + 4.2); ctx.stroke(); } ctx.restore(); };
FX.zzz = (ctx, o, k, t, env) => { const [x, y, s] = anchor(env, o); for (let i = 0; i < 3; i++) { const kk = (t * .6 + i / 3) % 1; ctx.globalAlpha = 1 - kk; text(ctx, 'Z', x + 60 * s + kk * 60 * s, y - kk * 120 * s, (40 + i * 10) * s, '#fff', FCS.INK, 6, 'Anton'); ctx.globalAlpha = 1; } };
FX.spotlight = (ctx, o, k, t, env) => { const a = o.target ? env.anchor(o.target) : null; const x = a ? a.head[0] : W / 2, y = a ? a.head[1] + 200 * a.scale : H / 2; const g = ctx.createRadialGradient(x, y, 160, x, y, 700); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${.72 * clamp(k * 4)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); };
FX.punch = () => {}; FX.shake = () => {}; FX.zoom = () => {}; // camera-side (director)
FX.ball_trail = () => {}; // handled by props

// ---------- overlays ----------
const inOut = (t, o, dIn = .35, dOut = .3) => { const a = clamp((t - o.at) / dIn), b = o.until != null ? clamp((o.until - t) / dOut) : 1; return Math.min(EASE.out(a), EASE.out(b)); };
OV.title = (ctx, o, t) => { // bottom banner, reference-4 style
  const k = inOut(t, o); if (k <= 0) return; const y = H - 170 + (1 - k) * 220, col = o.color || '#1d2a5a';
  ctx.save(); ctx.fillStyle = col; ctx.fillRect(0, y, W, 190); ctx.fillStyle = shade(col, .2); ctx.fillRect(0, y, W, 10); strokeLine(ctx, [[0, y], [W, y]], 5);
  const size = fitText(ctx, o.text.toUpperCase(), W - 420, 120); text(ctx, o.text.toUpperCase(), W / 2, y + 92, size, o.textColor || '#a6d63a', FCS.INK, 0, 'Anton');
  (o.flags || []).slice(0, 2).forEach((f, i) => { const x = i ? W - 110 : 110; ctx.save(); circle(ctx, x, y + 92, 78); ctx.clip(); f.forEach((c, j) => { ctx.fillStyle = c; ctx.fillRect(x - 80, y + 14 + j * 158 / f.length, 160, 158 / f.length + 1); }); ctx.restore(); circle(ctx, x, y + 92, 78); fillStroke(ctx, null, 6); });
  ctx.restore(); };
OV.date = (ctx, o, t) => { // typewriter date / place stamp, top-left
  const k = inOut(t, o, .2); if (k <= 0) return; const str = (o.text || '').toUpperCase(); const n = Math.floor(clamp((t - o.at) / Math.max(.4, str.length * .045)) * str.length);
  ctx.save(); ctx.globalAlpha = k; ctx.font = '400 64px Anton'; const w = ctx.measureText(str).width; rrect(ctx, 60, 60, w + 70, 104, 10); ctx.fillStyle = 'rgba(12,14,24,.72)'; ctx.fill();
  text(ctx, str.slice(0, n), 95, 114, 64, '#ffffff', null, 0, 'Anton', 400, 'left'); if (o.sub) text(ctx, o.sub.toUpperCase(), 95, 196, 38, '#f2c230', FCS.INK, 6, 'Anton', 400, 'left'); ctx.restore(); };
OV.lower_third = (ctx, o, t) => { const k = inOut(t, o); if (k <= 0) return; const x = 80 - (1 - k) * 900, y = H - 250, col = o.color || '#d2262c';
  ctx.save(); ctx.font = '400 66px Anton'; const w = Math.max(ctx.measureText((o.text || '').toUpperCase()).width, 300) + 80; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 30, y + 92); ctx.lineTo(x, y + 92); ctx.closePath(); fillStroke(ctx, '#ffffff', 6);
  ctx.fillStyle = col; ctx.fillRect(x, y, 18, 92); text(ctx, (o.text || '').toUpperCase(), x + 44, y + 48, 66, FCS.INK, null, 0, 'Anton', 400, 'left');
  if (o.sub) { ctx.beginPath(); ctx.moveTo(x, y + 98); ctx.lineTo(x + w * .8, y + 98); ctx.lineTo(x + w * .8 - 20, y + 152); ctx.lineTo(x, y + 152); ctx.closePath(); fillStroke(ctx, col, 6); text(ctx, o.sub.toUpperCase(), x + 44, y + 126, 36, '#fff', null, 0, 'Anton', 400, 'left'); } ctx.restore(); };
OV.scoreboard = (ctx, o, t) => { const k = inOut(t, o); if (k <= 0) return; const y = 50 - (1 - k) * 200, x = 60;
  ctx.save(); rrect(ctx, x, y, 560, 86, 12); fillStroke(ctx, '#11131c', 6); const tm = o.teams || [{ name: 'HOM', color: '#d2262c' }, { name: 'AWY', color: '#2a4fd0' }]; const sc = o.score || [0, 0];
  [0, 1].forEach(i => { const bx = x + 14 + i * 300; rrect(ctx, bx, y + 14, 30, 58, 4); ctx.fillStyle = tm[i].color; ctx.fill(); text(ctx, tm[i].name, bx + 90, y + 43, 48, '#fff', null, 0, 'Anton'); });
  rrect(ctx, x + 196, y + 10, 104, 66, 8); fillStroke(ctx, '#f2f2f2', 0); const pulse = o.goalAt != null && t > o.goalAt && t < o.goalAt + .8 ? 1 + Math.sin((t - o.goalAt) * 20) * .1 : 1; text(ctx, `${sc[0]}-${sc[1]}`, x + 248, y + 44, 50 * pulse, '#11131c', null, 0, 'Anton');
  if (o.clock) { rrect(ctx, x + 560 - 4, y, 130, 86, 12); fillStroke(ctx, '#2a2f44', 6); text(ctx, o.clock, x + 620, y + 43, 44, '#f2c230', null, 0, 'Anton'); } ctx.restore(); };
OV.stat = (ctx, o, t) => { const k = inOut(t, o); if (k <= 0) return; const val = Number(o.value || 0), cur = Math.round(val * EASE.out(clamp((t - o.at) / (o.count || 1.4)))); const x = o.x != null ? o.x * W : W - 380, y = o.y != null ? o.y * H : 300;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); rrect(ctx, -270, -150, 540, 300, 26); fillStroke(ctx, o.color || '#1d2a5a', 7);
  text(ctx, (o.prefix || '') + cur.toLocaleString('en-US') + (o.suffix || ''), 0, -30, 150, '#f2c230', FCS.INK, 8, 'Anton'); text(ctx, (o.label || '').toUpperCase(), 0, 90, fitText(ctx, (o.label || '').toUpperCase(), 480, 56), '#ffffff', null, 0, 'Anton'); ctx.restore(); };
OV.chapter = (ctx, o, t) => { const k = inOut(t, o, .4, .4); if (k <= 0) return; ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = o.color || '#11131c'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  if (o.kicker) text(ctx, o.kicker.toUpperCase(), W / 2, H / 2 - 110, 56, o.accent || '#f2c230', null, 0, 'Anton');
  const s = fitText(ctx, (o.text || '').toUpperCase(), W - 240, 150); ctx.save(); ctx.translate(W / 2, H / 2 + 20); ctx.scale(.9 + .1 * k, .9 + .1 * k); text(ctx, (o.text || '').toUpperCase(), 0, 0, s, '#ffffff', FCS.INK, 0, 'Anton'); ctx.restore();
  strokeLine(ctx, [[W / 2 - 200 * k, H / 2 + 130], [W / 2 + 200 * k, H / 2 + 130]], 10, o.accent || '#f2c230'); ctx.restore(); };
OV.quote = (ctx, o, t) => { const k = inOut(t, o); if (k <= 0) return; ctx.save(); ctx.globalAlpha = k; rrect(ctx, 180, H - 330, W - 360, 220, 24); ctx.fillStyle = 'rgba(12,14,24,.82)'; ctx.fill(); text(ctx, '“' + (o.text || '') + '”', W / 2, H - 240, fitText(ctx, '“' + (o.text || '') + '”', W - 460, 60, 'Poppins', 700), '#fff', null, 0, 'Poppins', 700); if (o.sub) text(ctx, '— ' + o.sub, W / 2, H - 160, 40, '#f2c230', null, 0, 'Anton'); ctx.restore(); };
OV.newspaper = (ctx, o, t) => { const k = clamp((t - o.at) / .7); if (t < o.at || (o.until != null && t > o.until)) return; const e = EASE.out(k); ctx.save(); ctx.translate(W / 2, H / 2 + 40); ctx.rotate((1 - e) * 6 * Math.PI + (o.tilt || -.04)); ctx.scale(e * 1.25, e * 1.25); ctx.translate(0, 300); FCS.Props.draw(ctx, { type: 'newspaper', headline: o.text, paper: o.paper }, t); ctx.restore(); };
OV.caption = (ctx, o, t) => { const k = inOut(t, o, .12, .12); if (k <= 0) return; ctx.save(); ctx.globalAlpha = k; const s = fitText(ctx, o.text, W - 300, 54, 'Poppins', 700); text(ctx, o.text, W / 2, H - 90, s, '#ffffff', FCS.INK, 10, 'Poppins', 700); ctx.restore(); };
OV.travel = (ctx, o, t) => { const k = inOut(t, o); if (k <= 0) return; const p = EASE.inOut(clamp((t - o.at - .3) / (o.dur || 2.2))); const a = [420, 640], b = [1500, 520], c = [960, 220];
  ctx.save(); ctx.globalAlpha = k; ctx.setLineDash([22, 18]); ctx.lineWidth = 10; ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(c[0], c[1], b[0], b[1]); ctx.stroke(); ctx.setLineDash([]);
  [[a, o.from], [b, o.to]].forEach(([q, name]) => { circle(ctx, q[0], q[1], 22); fillStroke(ctx, '#e0262f', 6); text(ctx, (name || '').toUpperCase(), q[0], q[1] + 70, 64, '#fff', FCS.INK, 9, 'Anton'); });
  const x = (1 - p) * (1 - p) * a[0] + 2 * (1 - p) * p * c[0] + p * p * b[0], y = (1 - p) * (1 - p) * a[1] + 2 * (1 - p) * p * c[1] + p * p * b[1];
  const dx = 2 * (1 - p) * (c[0] - a[0]) + 2 * p * (b[0] - c[0]), dy = 2 * (1 - p) * (c[1] - a[1]) + 2 * p * (b[1] - c[1]);
  ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx)); ctx.scale(.22, .22); ctx.translate(0, 80); FCS.Props.draw(ctx, { type: 'plane' }, t); ctx.restore(); };
OV.speech = (ctx, o, t, env) => { const k = inOut(t, o, .2, .2); if (k <= 0) return; const a = o.target ? env.anchor(o.target) : null; const x = a ? a.head[0] + 170 * a.scale : W / 2, y = a ? a.head[1] - 210 * a.scale : 200;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.font = '700 46px Poppins'; const w = Math.min(760, ctx.measureText(o.text).width + 80); rrect(ctx, -w / 2, -60, w, 120, 50); fillStroke(ctx, '#fff', 6); ctx.beginPath(); ctx.moveTo(-w * .25, 50); ctx.lineTo(-w * .38, 110); ctx.lineTo(-w * .1, 56); fillStroke(ctx, '#fff', 6); ctx.fillStyle = '#fff'; ctx.fillRect(-w * .3, 40, w * .25, 20); text(ctx, o.text, 0, 0, fitText(ctx, o.text, w - 60, 46, 'Poppins', 700), FCS.INK, null, 0, 'Poppins', 700); ctx.restore(); };
OV.logo = (ctx, o, t) => { const k = inOut(t, o); if (k <= 0) return; ctx.save(); ctx.globalAlpha = k * .9; text(ctx, o.text || '', W - 40, H - 40, 34, '#ffffff', FCS.INK, 6, 'Anton', 400, 'right', 'bottom'); ctx.restore(); };

FCS.FX = FX; FCS.OV = OV;
FCS.FXNames = Object.keys(FX); FCS.OVNames = Object.keys(OV);
})();
