// Football Cartoon Studio — illustrated environments.
// Each environment = static parallax layers (pre-rendered once per scene, blurred for depth of field)
// + optional live(ctx, t, o, cam) animation + optional front(ctx, t, o) foreground drawn over the actors.
// World space is the 1920x1080 base frame; layers may extend past it (x -960..2880) so the camera can pan.
'use strict';
(function () {
const W = 1920, H = 1080, X0 = -960, X1 = 2880, Y0 = -420, Y1 = 1500;
const E = {};
const GROUND = (y0 = 1030, y1 = 720, s0 = 1, s1 = .52) => ({ y0, y1, s0, s1 });

// ---------- shared painters ----------
function sky(ctx, top, bot, y1 = H) { const g = ctx.createLinearGradient(0, Y0, 0, y1); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(X0, Y0, X1 - X0, y1 - Y0); }
function cloud(ctx, x, y, s, col = '#ffffff', sh = '#d9e9f5') {
  const b = [[-1.1, .15, .45], [-.55, -.2, .62], [.1, -.38, .72], [.75, -.12, .55], [1.2, .18, .4]];
  const shape = () => { ctx.beginPath(); b.forEach(([bx, by, br]) => { ctx.moveTo(x + (bx + br) * s, y + by * s); ctx.arc(x + bx * s, y + by * s, br * s, 0, TAU); }); ctx.rect(x - 1.3 * s, y + .05 * s, 2.6 * s, .4 * s); };
  shape(); ctx.lineWidth = s * .05; ctx.strokeStyle = 'rgba(60,90,130,.35)'; ctx.stroke(); shape(); ctx.fillStyle = col; ctx.fill();
  ctx.save(); shape(); ctx.clip(); ctx.fillStyle = sh; ctx.fillRect(x - 1.5 * s, y + .1 * s, 3 * s, .5 * s); ctx.restore();
}
function treeBlob(ctx, x, y, s, col = '#4f9a3a', seed = 1) {
  const R = rng(seed); strokeLine(ctx, [[x, y], [x, y - s * .9]], s * .16 + 10, FCS.INK); strokeLine(ctx, [[x, y], [x, y - s * .9]], s * .16, '#6b4a2e');
  const blobs = []; for (let i = 0; i < 7; i++) blobs.push([x + (R() - .5) * s * 1.1, y - s * (1.1 + R() * .7), s * (.3 + R() * .22)]);
  ctx.beginPath(); blobs.forEach(b => { ctx.moveTo(b[0] + b[2], b[1]); ctx.arc(b[0], b[1], b[2], 0, TAU); }); ctx.lineWidth = 10; ctx.strokeStyle = FCS.INK; ctx.stroke(); ctx.fillStyle = col; ctx.fill();
  ctx.beginPath(); blobs.forEach(b => { ctx.moveTo(b[0] + b[2] * .6, b[1] - b[2] * .2); ctx.arc(b[0] - b[2] * .15, b[1] - b[2] * .2, b[2] * .6, 0, TAU); }); ctx.fillStyle = shade(col, .15); ctx.fill();
}
function crowd(ctx, x0, x1, y0, y1, cols, seed = 3, density = 1, size = 1) {
  const R = rng(seed); const n = Math.floor((x1 - x0) * (y1 - y0) / 260 * density);
  ctx.fillStyle = '#1a1622'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), r = (5 + R() * 6) * size * (.7 + (y - y0) / (y1 - y0) * .6);
    const c = R() < .18 ? '#f2efe9' : cols[Math.floor(R() * cols.length)];
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    if (R() < .5) { ctx.fillStyle = shade(c, -.35); ctx.beginPath(); ctx.arc(x, y + r * 1.3, r * 1.1, 0, TAU); ctx.fill(); }
  }
}
function adBoards(ctx, y, h, cols, label, x0 = X0, x1 = X1) {
  const segW = 520; let i = 0;
  for (let x = x0; x < x1; x += segW, i++) {
    const c = cols[i % cols.length]; ctx.fillStyle = c; ctx.fillRect(x, y, segW, h);
    ctx.fillStyle = shade(c, -.25); ctx.fillRect(x, y + h - 8, segW, 8);
    text(ctx, label, x + segW / 2, y + h / 2, h * .55, rgba('#ffffff', .85), null, 0, 'Anton');
    ctx.fillStyle = '#0d0d12'; ctx.fillRect(x + segW - 6, y, 6, h);
  }
  ctx.fillStyle = '#101015'; ctx.fillRect(x0, y - 6, x1 - x0, 6);
}
function pitch(ctx, top, cols = ['#4d9a3b', '#43893a'], horizon = top) {
  ctx.fillStyle = cols[0]; ctx.fillRect(X0, top, X1 - X0, Y1 - top);
  // perspective stripes
  const vx = W / 2, n = 18;
  for (let i = -n; i < n; i += 2) {
    ctx.beginPath(); ctx.moveTo(vx + i * 160, top); ctx.lineTo(vx + (i + 1) * 160, top); ctx.lineTo(vx + (i + 1) * 900, Y1); ctx.lineTo(vx + i * 900, Y1); ctx.closePath(); ctx.fillStyle = cols[1]; ctx.fill();
  }
  const g = ctx.createLinearGradient(0, top, 0, top + 260); g.addColorStop(0, 'rgba(10,30,10,.28)'); g.addColorStop(1, 'rgba(10,30,10,0)'); ctx.fillStyle = g; ctx.fillRect(X0, top, X1 - X0, 260);
}
function floor(ctx, top, col, plank = 0, tile = 0) {
  ctx.fillStyle = col; ctx.fillRect(X0, top, X1 - X0, Y1 - top);
  ctx.strokeStyle = shade(col, -.18); ctx.lineWidth = 3;
  if (plank) for (let y = top + 30, k = 1; y < Y1; y += plank * k, k *= 1.12) { ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(X1, y); ctx.stroke(); }
  if (tile) { const vx = W / 2; for (let i = -14; i <= 14; i++) { ctx.beginPath(); ctx.moveTo(vx + i * tile, top); ctx.lineTo(vx + i * tile * 4.5, Y1); ctx.stroke(); } }
  const g = ctx.createLinearGradient(0, top, 0, top + 120); g.addColorStop(0, 'rgba(0,0,0,.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(X0, top, X1 - X0, 120);
}
function wall(ctx, top, bot, col, pattern) {
  ctx.fillStyle = col; ctx.fillRect(X0, top, X1 - X0, bot - top);
  if (pattern === 'damask') { const R = rng(4); ctx.strokeStyle = rgba(shade(col, -.12), .8); ctx.lineWidth = 3; for (let x = X0; x < X1; x += 90) for (let y = top; y < bot; y += 110) { const ox = ((y / 110) | 0) % 2 ? 45 : 0; ctx.beginPath(); ctx.arc(x + ox, y + 30, 16, 0, TAU); ctx.moveTo(x + ox - 26, y + 60); ctx.quadraticCurveTo(x + ox, y + 40, x + ox + 26, y + 60); ctx.stroke(); } }
  else if (pattern === 'stripes') { ctx.fillStyle = shade(col, -.07); for (let x = X0; x < X1; x += 80) ctx.fillRect(x, top, 40, bot - top); }
  else if (pattern === 'tiles') { ctx.strokeStyle = shade(col, -.15); ctx.lineWidth = 3; for (let x = X0; x < X1; x += 70) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke(); } for (let y = top; y < bot; y += 70) { ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(X1, y); ctx.stroke(); } }
  else if (pattern === 'bricks') brick(ctx, X0, top, X1 - X0, bot - top, col);
  else if (pattern === 'panels') { ctx.strokeStyle = shade(col, -.2); ctx.lineWidth = 4; for (let x = X0; x < X1; x += 240) { rrect(ctx, x + 20, top + 40, 200, bot - top - 80, 6); ctx.stroke(); } }
}
function brick(ctx, x, y, w, h, col = '#a4503f') {
  ctx.fillStyle = col; ctx.fillRect(x, y, w, h); const R = rng(9);
  for (let yy = y, r = 0; yy < y + h; yy += 44, r++) for (let xx = x - (r % 2) * 60; xx < x + w; xx += 120) { ctx.fillStyle = shade(col, (R() - .5) * .16); ctx.fillRect(xx + 3, yy + 3, 114, 38); }
  ctx.fillStyle = rgba('#000000', .08); ctx.fillRect(x, y, w, h);
}
function windowFrame(ctx, x, y, w, h, inner, frame = '#f2ede2', bars = true) {
  rrect(ctx, x - 14, y - 14, w + 28, h + 28, 6); fillStroke(ctx, frame, 6);
  ctx.save(); rrect(ctx, x, y, w, h, 2); ctx.clip(); inner(ctx, x, y, w, h); ctx.restore();
  rrect(ctx, x, y, w, h, 2); fillStroke(ctx, null, 6);
  if (bars) { strokeLine(ctx, [[x + w / 2, y], [x + w / 2, y + h]], 12, frame); strokeLine(ctx, [[x, y + h / 2], [x + w, y + h / 2]], 12, frame); strokeLine(ctx, [[x + w / 2, y], [x + w / 2, y + h]], 2.5); strokeLine(ctx, [[x, y + h / 2], [x + w, y + h / 2]], 2.5); }
  ctx.save(); rrect(ctx, x, y, w, h, 2); ctx.clip(); ctx.globalAlpha = .25; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + w * .1, y + h); ctx.lineTo(x + w * .45, y); ctx.lineTo(x + w * .6, y); ctx.lineTo(x + w * .25, y + h); ctx.fill(); ctx.restore();
}
function daySky(ctx, x, y, w, h) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#62aee8'); g.addColorStop(1, '#bfe3f7'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); cloud(ctx, x + w * .3, y + h * .35, w * .12); }
function nightSky(ctx, x, y, w, h) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#141a3a'); g.addColorStop(1, '#3a3f74'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); const R = rng(2); ctx.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { circle(ctx, x + R() * w, y + R() * h * .6, 1.6); ctx.fill(); } for (let i = 0; i < 9; i++) { const bx = x + i * w / 8, bh = h * (.25 + R() * .35); ctx.fillStyle = '#1b2040'; ctx.fillRect(bx, y + h - bh, w / 9, bh); ctx.fillStyle = '#f5d76e'; for (let k = 0; k < 6; k++) if (R() < .5) ctx.fillRect(bx + 8 + (k % 3) * 18, y + h - bh + 12 + Math.floor(k / 3) * 26, 9, 12); } }
function frameRect(ctx, x, y, w, h, col = '#7a5230', inner = '#e8d9b5') { rrect(ctx, x, y, w, h, 4); fillStroke(ctx, col, 6); rrect(ctx, x + 12, y + 12, w - 24, h - 24, 2); fillStroke(ctx, inner, 4); }
function lampShade(ctx, x, y, s = 1, col = '#f5d27a', cordTop = Y0) { strokeLine(ctx, [[x, cordTop], [x, y]], 4); ctx.beginPath(); ctx.moveTo(x - 50 * s, y + 60 * s); ctx.lineTo(x - 22 * s, y); ctx.lineTo(x + 22 * s, y); ctx.lineTo(x + 50 * s, y + 60 * s); ctx.closePath(); fillStroke(ctx, col, 5); }
function glow(ctx, x, y, r, col, a = .6) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function sunburst(ctx, cx, cy, c1, c2, n = 24) { ctx.fillStyle = c1; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0); ctx.fillStyle = c2; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + .5) / n * TAU; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a0) * 4000, cy + Math.sin(a0) * 4000); ctx.lineTo(cx + Math.cos(a1) * 4000, cy + Math.sin(a1) * 4000); ctx.closePath(); ctx.fill(); } }
const teamCols = (o, fallback) => (o.crowd && o.crowd.length ? o.crowd : fallback);

// ---------- environments ----------
E.stadium = {
  ground: GROUND(1030, 700, 1, .5), dof: 1,
  layers(o) {
    const night = o.time === 'night', cols = teamCols(o, ['#d2262c', '#2a4fd0', '#f2f2f2']);
    const view = o.view || 'pitch';
    if (view === 'crowd') return [
      { depth: .35, blur: 9, draw(ctx) { crowd(ctx, X0, X1, Y0, 640, cols, 5, 1.1, 1.6); } },
      { depth: .8, blur: 2, draw(ctx) { adBoards(ctx, 600, 64, o.boards || ['#1f4fa8', '#e8e8f0', '#1f4fa8'], o.boardText || 'FOOTBALL'); pitch(ctx, 664); } },
    ];
    if (view === 'tunnel') return [
      { depth: .4, blur: 6, draw(ctx) { ctx.fillStyle = '#20232c'; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0); glow(ctx, W / 2, 470, 520, '#fff6d8', .95); ctx.fillStyle = '#fff8e0'; rrect(ctx, W / 2 - 220, 200, 440, 520, [200, 200, 0, 0]); ctx.fill(); crowd(ctx, W / 2 - 200, W / 2 + 200, 230, 520, cols, 4, .6, .8); pitch(ctx, 600); ctx.fillStyle = '#20232c'; ctx.fillRect(X0, 720, X1 - X0, 900); } },
      { depth: .85, blur: 1, draw(ctx) { ctx.fillStyle = '#2b2f3b'; ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(W / 2 - 330, 140); ctx.lineTo(W / 2 - 330, 760); ctx.lineTo(X0, Y1); ctx.fill(); ctx.beginPath(); ctx.moveTo(X1, Y0); ctx.lineTo(W / 2 + 330, 140); ctx.lineTo(W / 2 + 330, 760); ctx.lineTo(X1, Y1); ctx.fill(); ctx.strokeStyle = '#3c4252'; ctx.lineWidth = 6; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(W / 2 - 330 - k * 260, 140 - k * 110); ctx.lineTo(W / 2 - 330 - k * 260, 760 + k * 150); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W / 2 + 330 + k * 260, 140 - k * 110); ctx.lineTo(W / 2 + 330 + k * 260, 760 + k * 150); ctx.stroke(); } floor(ctx, 760, '#3a3f4a'); ctx.fillStyle = '#2b2f3b'; ctx.fillRect(X0, 760, W / 2 - 330 - X0 - 200, 900); } },
    ];
    const L = [
      { depth: .12, blur: 10, draw(ctx) {
        sky(ctx, night ? '#0b1030' : '#4d9be0', night ? '#2b2e5e' : '#b6dcf3', 300);
        // roof + upper tier
        ctx.fillStyle = night ? '#1c1d2c' : '#c9ccd6'; ctx.beginPath(); ctx.moveTo(X0, -120); ctx.quadraticCurveTo(W / 2, -40, X1, -120); ctx.lineTo(X1, 80); ctx.quadraticCurveTo(W / 2, 140, X0, 80); ctx.fill();
        crowd(ctx, X0, X1, 70, 330, cols, 7, 1, 1);
        if (night) for (let i = 0; i < 5; i++) glow(ctx, X0 + 300 + i * 860, -60, 340, '#fff7dc', .7);
      } },
      { depth: .3, blur: 6, draw(ctx) { ctx.fillStyle = night ? '#24263a' : '#e7e8ee'; ctx.fillRect(X0, 318, X1 - X0, 22); crowd(ctx, X0, X1, 340, 560, cols, 11, 1.05, 1.25); } },
      { depth: .62, blur: 2.5, draw(ctx) { adBoards(ctx, 560, 70, o.boards || ['#1f4fa8', '#e8e8f0', '#1f4fa8'], o.boardText || 'FOOTBALL'); pitch(ctx, 630, night ? ['#3d8a34', '#367b2f'] : ['#4fa03c', '#45903a']); } },
    ];
    if (view === 'goal') L.push({ depth: .72, blur: 1.5, draw(ctx) { FCS.Props.draw(ctx, { type: 'goal', x: W / 2, y: 760, s: 1.25 }, 0); } });
    L.push({ depth: 1, blur: 0, draw(ctx) { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(X0, 700); ctx.lineTo(X1, 700); ctx.stroke(); if (o.lines !== false) { ctx.beginPath(); ctx.ellipse(W / 2 + 1200, 980, 420, 120, 0, 0, TAU); ctx.stroke(); } } });
    return L;
  },
  live(ctx, t, o, cam, applyCam) { // camera flashes in the stands + floating bokeh
    const R = rng(Math.floor(t * 6) + 3); applyCam(.3);
    for (let i = 0; i < (o.flashes || 4); i++) { const x = X0 + R() * (X1 - X0), y = 80 + R() * 420; glow(ctx, x, y, 26 + R() * 30, '#ffffff', .8 * R()); }
    applyCam(.5); for (let i = 0; i < 6; i++) { const x = (i * 431 + t * 14 * (i % 2 ? 1 : -1)) % 2400 - 200, y = 120 + (i * 97) % 380; ctx.globalAlpha = .07; circle(ctx, x, y, 40 + (i % 3) * 22); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.globalAlpha = 1; }
  },
};
E.training = {
  ground: GROUND(1030, 720, 1, .5), dof: .8,
  layers(o) { return [
    { depth: .15, blur: 7, draw(ctx) { sky(ctx, '#5aa6e6', '#cbe8f7', 620); cloud(ctx, 300, 120, 110); cloud(ctx, 1500, 60, 90); for (let i = 0; i < 14; i++) treeBlob(ctx, X0 + i * 290, 640, 190 + (i % 3) * 40, ['#3f8a35', '#4f9a3a', '#5aa642'][i % 3], i); } },
    { depth: .45, blur: 3, draw(ctx) { pitch(ctx, 600, ['#5aa845', '#4f9a3d']); ctx.strokeStyle = '#2b2f36'; ctx.lineWidth = 3; for (let x = X0; x < X1; x += 60) { ctx.beginPath(); ctx.moveTo(x, 470); ctx.lineTo(x, 610); ctx.stroke(); } ctx.lineWidth = 2; for (let y = 470; y < 610; y += 18) { ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(X1, y); ctx.stroke(); } if (o.goal !== false) FCS.Props.draw(ctx, { type: 'goal', x: 1500, y: 650, s: .6 }, 0); } },
    { depth: 1, blur: 0, draw(ctx) { [[300, 900], [700, 860], [1250, 900], [1650, 870]].forEach(([x, y]) => FCS.Props.draw(ctx, { type: 'cone', x, y, s: .8 }, 0)); } },
  ]; },
};
E.park = {
  ground: GROUND(1030, 740, 1, .5), dof: .8,
  layers(o) { return [
    { depth: .12, blur: 6, draw(ctx) { sky(ctx, o.time === 'sunset' ? '#f08a4b' : '#62aee8', o.time === 'sunset' ? '#ffd28a' : '#cfe9f7', 600); cloud(ctx, 500, 160, 100); const R = rng(6); for (let i = 0; i < 12; i++) { const x = X0 + i * 330, h = 180 + R() * 160, c = ['#e9c98f', '#d98b6a', '#f2e2c2', '#c9d6e8'][i % 4]; ctx.fillStyle = c; ctx.fillRect(x, 640 - h, 300, h); ctx.fillStyle = '#9b4a3a'; ctx.beginPath(); ctx.moveTo(x - 10, 640 - h); ctx.lineTo(x + 150, 640 - h - 70); ctx.lineTo(x + 310, 640 - h); ctx.fill(); ctx.fillStyle = '#5b6f8f'; for (let k = 0; k < 3; k++) ctx.fillRect(x + 30 + k * 90, 640 - h + 40, 50, 60); } } },
    { depth: .4, blur: 3, draw(ctx) { for (let i = 0; i < 8; i++) treeBlob(ctx, X0 + 200 + i * 520, 690, 170, '#4f9a3a', i + 20); ctx.fillStyle = '#7fae4c'; ctx.fillRect(X0, 680, X1 - X0, Y1); } },
    { depth: 1, blur: 0, draw(ctx) { ctx.fillStyle = '#b8935a'; ctx.beginPath(); ctx.ellipse(W / 2, 1000, 1600, 290, 0, 0, TAU); ctx.fill(); const R = rng(3); ctx.fillStyle = '#a0804c'; for (let i = 0; i < 60; i++) { circle(ctx, R() * W * 1.4 - 200, 780 + R() * 400, 4 + R() * 6); ctx.fill(); } } },
  ]; },
};
E.locker_room = {
  ground: GROUND(1040, 860, 1, .82), dof: .7,
  layers(o) { const shirt = o.shirt || '#d22b2b', shirt2 = o.shirt2 || '#ffffff'; return [
    { depth: .55, blur: 3, draw(ctx) {
      wall(ctx, Y0, 860, o.wall || '#cfd6dd', 'tiles');
      for (let i = 0; i < 16; i++) { const x = X0 + 40 + i * 240; ctx.fillStyle = shade(o.wood || '#8a5a32', (i % 2) * .06); rrect(ctx, x, 60, 220, 700, 6); fillStroke(ctx, null, 6); ctx.fillStyle = '#5b3a20'; ctx.fillRect(x, 60, 220, 70); text(ctx, String(i + 1), x + 110, 95, 40, '#f2e6c8', null, 0, 'Anton');
        // hanging shirt
        ctx.save(); ctx.translate(x + 110, 210); ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(-95, 50); ctx.lineTo(-70, 75); ctx.lineTo(-52, 60); ctx.lineTo(-52, 190); ctx.lineTo(52, 190); ctx.lineTo(52, 60); ctx.lineTo(70, 75); ctx.lineTo(95, 50); ctx.lineTo(60, 0); ctx.quadraticCurveTo(0, 22, -60, 0); fillStroke(ctx, shirt, 5); text(ctx, String((i * 7) % 23 + 1), 0, 100, 60, shirt2, FCS.INK, 4, 'Anton'); ctx.restore(); }
      floor(ctx, 860, o.floor || '#7d8590', 0, 120);
    } },
  ]; },
  front(ctx, t, o) { /* bench */ rrect(ctx, X0, 960, X1 - X0, 40, 6); fillStroke(ctx, '#a9733f', 6); },
  frontDepth: 1.15,
};
E.press_room = {
  ground: GROUND(1080, 900, 1, .9), dof: .6,
  layers(o) { const c1 = o.color || '#1f3f8f', c2 = o.color2 || '#ffffff'; return [
    { depth: .7, blur: 2, draw(ctx) {
      ctx.fillStyle = c1; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      for (let x = X0, i = 0; x < X1; x += 220, i++) for (let y = -300, j = 0; y < 1100; y += 150, j++) { const ox = j % 2 ? 110 : 0; ctx.save(); ctx.translate(x + ox, y); if ((i + j) % 2) { ctx.beginPath(); ctx.moveTo(-26, -30); ctx.lineTo(26, -30); ctx.lineTo(26, 6); ctx.quadraticCurveTo(0, 36, 0, 36); ctx.quadraticCurveTo(-26, 20, -26, 6); ctx.closePath(); fillStroke(ctx, c2, 4); } else text(ctx, o.text || 'PRESS', 0, 0, 34, rgba(c2, .9), null, 0, 'Anton'); ctx.restore(); }
    } },
  ]; },
  live(ctx, t, o, cam, applyCam) { applyCam(.7); const R = rng(Math.floor(t * 5) + 1); for (let i = 0; i < 3; i++) if (R() < .5) glow(ctx, R() * W, 200 + R() * 500, 90, '#ffffff', .55); },
  front(ctx, t, o) { // table with microphones
    rrect(ctx, X0, 820, X1 - X0, 300, 0); fillStroke(ctx, o.table || '#1b2440', 6); ctx.fillStyle = rgba('#ffffff', .1); ctx.fillRect(X0, 820, X1 - X0, 16);
    if (o.mics !== false) FCS.Props.draw(ctx, { type: 'mic_cluster', x: o.micX || W / 2, y: 828, s: 1.1 }, t);
  },
  frontDepth: 1.05,
};
E.home = {
  ground: GROUND(1040, 860, 1, .82), dof: .7,
  layers(o) { const night = o.time === 'night'; return [
    { depth: .6, blur: 3, draw(ctx) {
      wall(ctx, Y0, 860, o.wall || '#e9d7b4', 'damask'); ctx.fillStyle = shade(o.wall || '#e9d7b4', -.15); ctx.fillRect(X0, 760, X1 - X0, 100);
      windowFrame(ctx, 1240, 160, 420, 440, night ? nightSky : daySky);
      frameRect(ctx, 260, 180, 240, 180); frameRect(ctx, 560, 230, 160, 200, '#3a3a3a', '#cfe0ee'); FCS.Props.draw(ctx, { type: 'ball', x: 640, y: 330, s: .6 }, 0);
      FCS.Props.draw(ctx, { type: 'tv', x: 2050, y: 520, s: 1 }, 0);
      lampShade(ctx, 900, 60, 1.2);
      floor(ctx, 860, o.floor || '#a8743f', 26);
    } },
    { depth: .85, blur: 1, draw(ctx) { if (o.sofa !== false) FCS.Props.draw(ctx, { type: 'sofa', x: o.sofaX || 560, y: 900, s: 1, color: o.sofaColor || '#c4503d' }, 0); FCS.Props.draw(ctx, { type: 'plant', x: -200, y: 900, s: 1.2 }, 0); } },
  ]; },
  live(ctx, t, o, cam, applyCam) { applyCam(.6); glow(ctx, 900, 140, 260, '#ffe9a8', .35 + Math.sin(t * 2) * .02); },
};
E.street = {
  ground: GROUND(1040, 860, 1, .78), dof: 1,
  layers(o) { const night = o.time === 'night'; return [
    { depth: .2, blur: 7, draw(ctx) { sky(ctx, night ? '#161c40' : '#4c9fe8', night ? '#3b3f72' : '#bfe2f7', 700); for (let i = 0; i < 9; i++) treeBlob(ctx, X0 + i * 470, 720, 230, '#57a43c', i + 3); } },
    { depth: .55, blur: 4, draw(ctx) {
      brick(ctx, 700, -200, 2300, 1000, o.brick || '#a4503f');
      ctx.fillStyle = '#ece3cf'; ctx.fillRect(1640, -200, 220, 1000); strokeLine(ctx, [[1640, -200], [1640, 800]], 6); strokeLine(ctx, [[1860, -200], [1860, 800]], 6);
      ctx.fillStyle = '#7a4a24'; rrect(ctx, 1180, 220, 320, 580, 6); fillStroke(ctx, null, 6); ctx.fillStyle = '#1c2340'; ctx.fillRect(1215, 300, 250, 500); strokeLine(ctx, [[1215, 300], [1465, 300]], 5);
      windowFrame(ctx, 830, 140, 230, 280, (c, x, y, w, h) => { c.fillStyle = night ? '#f5d76e' : '#2b3550'; c.fillRect(x, y, w, h); }, '#e9e2d0');
      ctx.fillStyle = '#6e737c'; ctx.fillRect(X0, 800, X1 - X0, 60); strokeLine(ctx, [[X0, 800], [X1, 800]], 5);
      strokeLine(ctx, [[400, 80], [400, 820]], 16 + 10); strokeLine(ctx, [[400, 80], [400, 820]], 16, '#3a3d44'); ctx.beginPath(); ctx.moveTo(360, 80); ctx.lineTo(440, 80); ctx.lineTo(420, 40); ctx.lineTo(380, 40); ctx.closePath(); fillStroke(ctx, '#3a3d44', 5); if (night) glow(ctx, 400, 90, 200, '#ffe7a0', .7);
    } },
    { depth: 1, blur: 0, draw(ctx) { floor(ctx, 860, o.road || '#5d6068'); ctx.fillStyle = '#e8e8e8'; for (let x = X0; x < X1; x += 300) ctx.fillRect(x, 1180, 160, 16); } },
  ]; },
};
E.restaurant = {
  ground: GROUND(1040, 880, 1, .85), dof: .8,
  layers(o) { return [
    { depth: .5, blur: 4, draw(ctx) { wall(ctx, Y0, 880, o.wall || '#7a3b2e', 'stripes'); windowFrame(ctx, 1150, 120, 600, 420, nightSky, '#3b2a20'); for (let i = 0; i < 5; i++) { lampShade(ctx, X0 + 500 + i * 700, 40, 1, '#e8b04a'); } floor(ctx, 880, '#4a2f22', 0, 90); for (let i = 0; i < 4; i++) FCS.Props.draw(ctx, { type: 'table', x: X0 + 400 + i * 900, y: 900, s: .8, cloth: '#f2ece0' }, 0); } },
  ]; },
  live(ctx, t, o, cam, applyCam) { applyCam(.5); for (let i = 0; i < 5; i++) glow(ctx, X0 + 500 + i * 700, 110, 240, '#ffcf73', .4); },
};
E.airport = {
  ground: GROUND(1040, 860, 1, .8), dof: .9,
  layers(o) { return [
    { depth: .25, blur: 6, draw(ctx) { sky(ctx, '#4d9be0', '#d4ecf9', 760); cloud(ctx, 400, 200, 120); ctx.fillStyle = '#8b8f96'; ctx.fillRect(X0, 700, X1 - X0, 120); FCS.Props.draw(ctx, { type: 'plane', x: 1300, y: 640, s: 1.6 }, 0); } },
    { depth: .6, blur: 3, draw(ctx) { ctx.fillStyle = '#d8dde3'; ctx.fillRect(X0, Y0, X1 - X0, 120); for (let x = X0; x < X1; x += 320) { strokeLine(ctx, [[x, Y0], [x, 800]], 22, '#c7ccd3'); strokeLine(ctx, [[x, Y0], [x, 800]], 5); } strokeLine(ctx, [[X0, 100], [X1, 100]], 8);
      // departures board
      rrect(ctx, 80, 160, 560, 300, 10); fillStroke(ctx, '#1a1d24', 6); text(ctx, 'DEPARTURES', 360, 200, 40, '#f5c542', null, 0, 'Anton');
      (o.cities || ['MADRID', 'LONDON', 'PARIS', 'MILAN', 'MUNICH']).slice(0, 5).forEach((c, i) => { text(ctx, c, 110, 250 + i * 44, 30, '#f2f2f2', null, 0, 'Anton', 400, 'left'); text(ctx, `${10 + i}:${i % 2 ? '45' : '15'}`, 610, 250 + i * 44, 30, '#7fe07f', null, 0, 'Anton', 400, 'right'); });
      floor(ctx, 800, '#c9ced6', 0, 160); } },
    { depth: .9, blur: 1, draw(ctx) { for (let i = 0; i < 6; i++) FCS.Props.draw(ctx, { type: 'seat_row', x: X0 + 300 + i * 700, y: 900, s: .9 }, 0); } },
  ]; },
};
E.hotel = {
  ground: GROUND(1040, 880, 1, .85), dof: .7,
  layers(o) { const night = o.time === 'night'; return [
    { depth: .6, blur: 3, draw(ctx) { wall(ctx, Y0, 880, o.wall || '#d9c6a5', 'panels'); windowFrame(ctx, 1350, 130, 420, 460, night ? nightSky : daySky, '#efe6d6'); ctx.fillStyle = '#8a2f3a'; ctx.fillRect(1290, 100, 70, 560); ctx.fillRect(1760, 100, 70, 560); lampShade(ctx, 250, 420, 1, '#f3e2b6', 520); floor(ctx, 880, '#7d5a8a'); FCS.Props.draw(ctx, { type: 'bed', x: 700, y: 920, s: 1 }, 0); } },
  ]; },
};
E.office = {
  ground: GROUND(1040, 880, 1, .85), dof: .7,
  layers(o) { return [
    { depth: .4, blur: 5, draw(ctx) { ctx.fillStyle = '#cfd7df'; ctx.fillRect(X0, Y0, X1 - X0, 1000); windowFrame(ctx, 520, 80, 1200, 600, (c, x, y, w, h) => { daySky(c, x, y, w, h); c.fillStyle = '#7d8aa3'; for (let i = 0; i < 10; i++) { const bh = 150 + (i * 53) % 260; c.fillRect(x + i * 125, y + h - bh, 100, bh); } }, '#3b3f48'); } },
    { depth: .7, blur: 2, draw(ctx) { ctx.fillStyle = '#6b4a2e'; rrect(ctx, -500, 120, 760, 700, 6); fillStroke(ctx, null, 6); for (let k = 0; k < 3; k++) { strokeLine(ctx, [[-500, 330 + k * 200], [260, 330 + k * 200]], 10, '#4a321f'); FCS.Props.draw(ctx, { type: 'trophy', x: -380 + k * 220, y: 320 + k * 200, s: .45 }, 0); }
      if (o.flag) FCS.Props.draw(ctx, { type: 'flag', x: 1900, y: 860, s: 1, colors: o.flag }, 0); floor(ctx, 880, '#3d3f49'); } },
  ]; },
  front(ctx, t, o) { if (o.desk !== false) { rrect(ctx, o.deskX || 520, 850, 900, 260, 6); fillStroke(ctx, '#5a3b24', 6); ctx.fillStyle = '#6e4a2e'; ctx.fillRect((o.deskX || 520) + 6, 856, 888, 22); } },
  frontDepth: 1.05,
};
E.stage = {
  ground: GROUND(1000, 880, 1, .9), dof: .5,
  layers(o) { const c = o.colors || ['#c8202a', '#ffffff', '#2a3ea8']; return [
    { depth: .45, blur: 3, draw(ctx) { ctx.fillStyle = '#0d0d16'; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0); const g = ctx.createRadialGradient(W / 2, 400, 50, W / 2, 400, 1200); g.addColorStop(0, '#3a3f6a'); g.addColorStop(1, '#0d0d16'); ctx.fillStyle = g; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      // ribbon sweep (reference 4)
      [[0, c[0]], [1, c[1]], [2, c[2]]].forEach(([k, col]) => { ctx.beginPath(); ctx.moveTo(X0, 260 + k * 50); ctx.bezierCurveTo(400, 180 + k * 50, 1300, -40 + k * 50, X1, -120 + k * 50); ctx.lineTo(X1, -80 + k * 50); ctx.bezierCurveTo(1300, 0 + k * 50, 400, 220 + k * 50, X0, 300 + k * 50); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); });
      ctx.fillStyle = '#2a2f63'; ctx.beginPath(); ctx.moveTo(X0, 560); ctx.bezierCurveTo(600, 420, 1300, 640, X1, 500); ctx.lineTo(X1, Y1); ctx.lineTo(X0, Y1); ctx.fill(); } },
    { depth: 1, blur: 0, draw(ctx) { floor(ctx, 880, '#1d2244'); ctx.fillStyle = '#2b3266'; ctx.fillRect(X0, 980, X1 - X0, 30); } },
  ]; },
  live(ctx, t, o, cam, applyCam) { applyCam(.6); [-1, 1].forEach(s => { ctx.save(); ctx.globalAlpha = .16 + .04 * Math.sin(t * 2 + s); ctx.fillStyle = '#fff6d0'; ctx.beginPath(); const x = W / 2 + s * (500 + Math.sin(t * .8) * 120); ctx.moveTo(x - 30, -200); ctx.lineTo(x + 30, -200); ctx.lineTo(x + 260, 1000); ctx.lineTo(x - 260, 1000); ctx.fill(); ctx.restore(); }); },
};
E.hospital = {
  ground: GROUND(1040, 880, 1, .85), dof: .7,
  layers(o) { return [
    { depth: .6, blur: 3, draw(ctx) { wall(ctx, Y0, 880, '#cfe6e2', null); ctx.fillStyle = '#a9d3cc'; ctx.fillRect(X0, 600, X1 - X0, 280); windowFrame(ctx, 1300, 150, 380, 360, daySky); FCS.Props.draw(ctx, { type: 'monitor', x: 380, y: 520, s: 1 }, 0); floor(ctx, 880, '#e2e6e8', 0, 140); FCS.Props.draw(ctx, { type: 'bed', x: 900, y: 930, s: 1, sheet: '#eef6f8', frame: '#b8c3cc' }, 0); } },
  ]; },
  live(ctx, t, o, cam, applyCam) { applyCam(.6); ctx.strokeStyle = '#5be37a'; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const x = 300 + i * 4, ph = (i / 40 + t * .8) % 1; const y = 500 + (ph > .45 && ph < .5 ? -40 : ph > .5 && ph < .55 ? 25 : 0); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); },
};
E.tv_studio = {
  ground: GROUND(1060, 900, 1, .9), dof: .6,
  layers(o) { return [
    { depth: .5, blur: 3, draw(ctx) { ctx.fillStyle = '#0e1a3a'; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0); for (let i = 0; i < 8; i++) { rrect(ctx, X0 + 300 + i * 520, 140, 460, 280, 8); fillStroke(ctx, i % 2 ? '#1f4fa8' : '#2a6fd0', 6); } ctx.strokeStyle = '#3d7bff'; ctx.lineWidth = 4; for (let y = 520; y < 900; y += 60) { ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(X1, y); ctx.stroke(); } } },
  ]; },
  front(ctx, t, o) { ctx.beginPath(); ctx.moveTo(200, 860); ctx.lineTo(1720, 860); ctx.lineTo(1640, 1100); ctx.lineTo(280, 1100); ctx.closePath(); fillStroke(ctx, '#e8ecf4', 6); ctx.fillStyle = '#1f4fa8'; ctx.fillRect(240, 900, 1440, 40); text(ctx, o.text || 'FOOTBALL TONIGHT', W / 2, 920, 34, '#fff', null, 0, 'Anton'); },
  frontDepth: 1.05,
};
E.sky = {
  ground: GROUND(1040, 860, 1, .8), dof: 0,
  layers(o) { return [{ depth: .2, blur: 3, draw(ctx) { sky(ctx, o.time === 'night' ? '#0f1640' : '#3f8fe0', o.time === 'night' ? '#3a3f74' : '#cfe9f7', 1500); } }]; },
  live(ctx, t, o, cam, applyCam) { applyCam(.6); for (let i = 0; i < 6; i++) { const x = ((i * 520 - t * 900 * (1 + i % 2)) % 3400 + 3400) % 3400 - 900; cloud(ctx, x, 150 + (i * 173) % 700, 90 + (i % 3) * 50); } },
};
E.flat = {
  ground: GROUND(1040, 860, 1, .85), dof: 0,
  layers(o) { return [{ depth: .3, blur: 0, draw(ctx) { if (o.rays !== false) sunburst(ctx, W / 2, 560, o.color || '#f2c230', o.color2 || shade(o.color || '#f2c230', .25)); else { ctx.fillStyle = o.color || '#2a4fa8'; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0); } } }]; },
};
E.desk = {
  ground: GROUND(1000, 900, 1, .9), dof: .9,
  layers(o) { return [
    { depth: .3, blur: 8, draw(ctx) { wall(ctx, Y0, 900, o.wall || '#d8cfbf', 'damask'); glow(ctx, 300, 300, 400, '#fff3cf', .5); } },
    { depth: 1, blur: 0, draw(ctx) { ctx.fillStyle = o.wood || '#8a5428'; ctx.beginPath(); ctx.moveTo(X0, 900); ctx.lineTo(X1, 900); ctx.lineTo(X1, Y1); ctx.lineTo(X0, Y1); ctx.fill(); ctx.strokeStyle = shade(o.wood || '#8a5428', -.2); ctx.lineWidth = 3; for (let x = X0; x < X1; x += 160) { ctx.beginPath(); ctx.moveTo(x, 900); ctx.lineTo(x + (x - W / 2) * .3, Y1); ctx.stroke(); } ctx.fillStyle = shade(o.wood || '#8a5428', .12); ctx.fillRect(X0, 890, X1 - X0, 16); strokeLine(ctx, [[X0, 890], [X1, 890]], 4); } },
  ]; },
  live(ctx, t, o, cam, applyCam) { applyCam(.3); for (let i = 0; i < 4; i++) { ctx.globalAlpha = .22; circle(ctx, 120 + i * 90 + Math.sin(t + i) * 10, 260 + i * 70, 26 + i * 6); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.globalAlpha = 1; } },
};
E.bus = {
  ground: GROUND(1040, 860, 1, .82), dof: .8,
  layers(o) { return [
    { depth: .2, blur: 7, draw(ctx) { sky(ctx, '#4c9fe8', '#bfe2f7', 700); for (let i = 0; i < 9; i++) treeBlob(ctx, X0 + i * 470, 720, 230, '#57a43c', i + 3); } },
    { depth: .6, blur: 3, draw(ctx) { floor(ctx, 760, '#6e737c'); FCS.Props.draw(ctx, { type: 'bus', x: 1150, y: 860, s: 1.25, color: o.color || '#1f4fa8', text: o.text || 'TEAM' }, 0); } },
    { depth: 1, blur: 0, draw(ctx) { floor(ctx, 880, '#585b63'); } },
  ]; },
};
// aliases
E.pitch = E.stadium; E.training_ground = E.training; E.locker = E.locker_room; E.dressing_room = E.locker_room; E.press = E.press_room; E.press_conference = E.press_room;
E.living_room = E.home; E.house = E.home; E.city = E.street; E.cafe = E.restaurant; E.hotel_room = E.hotel; E.awards = E.stage; E.ceremony = E.stage; E.studio = E.tv_studio; E.backyard = E.park; E.youth = E.park;

FCS.ENV = E;
FCS.EnvPaint = { sky, cloud, treeBlob, crowd, adBoards, pitch, floor, wall, brick, windowFrame, glow, sunburst, daySky, nightSky, X0, X1, Y0, Y1 };
})();
