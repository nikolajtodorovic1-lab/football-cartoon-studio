// Football Cartoon Studio — props. Each painter draws at the origin (bottom-centre) in character units
// (a player is ~590 units tall), so a prop can sit in the scene or in a hand at the same scale.
'use strict';
(function () {
const P = {};
const OL = 5;
// ---- football ----
P.ball = (ctx, o, t) => { const r = 26, rot = o.spin || 0; ctx.save(); ctx.translate(0, -r); ctx.rotate(rot);
  circle(ctx, 0, 0, r); fillStroke(ctx, '#ffffff', OL);
  ctx.save(); circle(ctx, 0, 0, r); ctx.clip(); ctx.fillStyle = FCS.INK;
  const pent = (x, y, s, a) => { const pts = []; for (let i = 0; i < 5; i++) { const q = a + i * TAU / 5; pts.push([x + Math.cos(q) * s, y + Math.sin(q) * s]); } pathPts(ctx, pts); ctx.fill(); };
  pent(0, 0, 9, -Math.PI / 2); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; pent(Math.cos(a) * 25, Math.sin(a) * 25, 8, a + Math.PI); strokeLine(ctx, [[Math.cos(a) * 9, Math.sin(a) * 9], [Math.cos(a) * 18, Math.sin(a) * 18]], 2.5); }
  ctx.fillStyle = 'rgba(30,20,40,.16)'; ctx.beginPath(); ctx.arc(6, 6, r, 0, TAU); ctx.fill(); ctx.restore();
  circle(ctx, 0, 0, r); fillStroke(ctx, null, OL); ctx.restore(); };
P.goal = (ctx, o) => { const w = 700, h = 240; ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; for (let x = -w / 2; x <= w / 2; x += 22) { ctx.beginPath(); ctx.moveTo(x, -h); ctx.lineTo(x * .9, 0); ctx.stroke(); } for (let y = -h; y <= 0; y += 22) { ctx.beginPath(); ctx.moveTo(-w / 2, y); ctx.lineTo(w / 2, y); ctx.stroke(); }
  strokeLine(ctx, [[-w / 2, 0], [-w / 2, -h], [w / 2, -h], [w / 2, 0]], 16 + OL * 2); strokeLine(ctx, [[-w / 2, 0], [-w / 2, -h], [w / 2, -h], [w / 2, 0]], 16, '#ffffff'); ctx.restore(); };
P.cone = (ctx) => { ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-8, -58); ctx.lineTo(8, -58); ctx.lineTo(26, 0); ctx.closePath(); fillStroke(ctx, '#f47b20', OL); ctx.fillStyle = '#fff'; ctx.fillRect(-15, -34, 30, 9); rrect(ctx, -34, -8, 68, 10, 3); fillStroke(ctx, '#f47b20', 4); };
P.corner_flag = (ctx, o, t) => { strokeLine(ctx, [[0, 0], [0, -260]], 8 + OL * 2); strokeLine(ctx, [[0, 0], [0, -260]], 8, '#f2f2f2'); const wv = Math.sin(t * 6) * 8; ctx.beginPath(); ctx.moveTo(0, -260); ctx.quadraticCurveTo(40, -250 + wv, 80, -245 + wv); ctx.lineTo(80, -200 + wv); ctx.quadraticCurveTo(40, -205 - wv, 0, -210); ctx.closePath(); fillStroke(ctx, o.color || '#f2d23a', OL); };
P.boots = (ctx, o) => { for (const dx of [-38, 30]) { ctx.save(); ctx.translate(dx, 0); ctx.beginPath(); ctx.moveTo(-30, -36); ctx.lineTo(10, -36); ctx.quadraticCurveTo(40, -26, 56, -8); ctx.lineTo(56, 0); ctx.lineTo(-34, 0); ctx.closePath(); fillStroke(ctx, o.color || '#e23a2e', OL); strokeLine(ctx, [[-8, -30], [10, -6]], 5, '#fff'); ctx.restore(); } };
P.whistle = (ctx) => { rrect(ctx, -22, -30, 40, 26, 10); fillStroke(ctx, '#c9ccd2', 4); strokeLine(ctx, [[18, -24], [32, -24]], 10); };
P.card = (ctx, o) => { rrect(ctx, -22, -64, 44, 64, 5); fillStroke(ctx, o.color === 'red' ? '#e0262f' : '#f7d21d', 4); };
// ---- trophies & awards ----
P.trophy = (ctx, o) => { // a big-eared silver cup (original design)
  const c = o.color || '#d9dde3', d = shade(c, -.25);
  rrect(ctx, -46, -40, 92, 40, 6); fillStroke(ctx, '#3a2b20', OL); rrect(ctx, -34, -58, 68, 20, 4); fillStroke(ctx, d, OL);
  ctx.beginPath(); ctx.moveTo(-12, -58); ctx.lineTo(-16, -110); ctx.lineTo(16, -110); ctx.lineTo(12, -58); ctx.closePath(); fillStroke(ctx, c, OL);
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 40, -240); ctx.bezierCurveTo(s * 110, -250, s * 110, -150, s * 30, -140); ctx.lineWidth = 14 + OL * 2; ctx.strokeStyle = FCS.INK; ctx.stroke(); ctx.lineWidth = 14; ctx.strokeStyle = c; ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-62, -260); ctx.lineTo(62, -260); ctx.bezierCurveTo(60, -170, 30, -120, 0, -112); ctx.bezierCurveTo(-30, -120, -60, -170, -62, -260); ctx.closePath(); fillStroke(ctx, c, OL);
  ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-40, -262, 16, 160); ctx.fillStyle = rgba(d, .7); ctx.fillRect(30, -262, 40, 160); ctx.restore();
  ellipse(ctx, 0, -260, 62, 12); fillStroke(ctx, shade(c, .2), OL);
  if (o.ribbons) { o.ribbons.forEach((rc, i) => { ctx.beginPath(); ctx.moveTo(-50 + i * 14, -205); ctx.quadraticCurveTo(-90 + i * 10, -150, -70 + i * 16, -90); ctx.lineWidth = 9; ctx.strokeStyle = rc; ctx.stroke(); }); }
};
P.cup = P.trophy;
P.golden_ball = (ctx) => { rrect(ctx, -40, -50, 80, 50, 6); fillStroke(ctx, '#2b2b2b', OL); circle(ctx, 0, -110, 60); fillStroke(ctx, '#f0c43c', OL); ctx.save(); circle(ctx, 0, -110, 60); ctx.clip(); ctx.strokeStyle = '#c99a1e'; ctx.lineWidth = 4; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(0, -110, Math.abs(i) * 22 + 4, 60, 0, 0, TAU); ctx.stroke(); } ctx.fillStyle = 'rgba(255,255,255,.4)'; circle(ctx, -22, -132, 16); ctx.fill(); ctx.restore(); };
P.golden_boot = (ctx) => { rrect(ctx, -46, -40, 92, 40, 6); fillStroke(ctx, '#2b2b2b', OL); ctx.beginPath(); ctx.moveTo(-36, -170); ctx.lineTo(4, -170); ctx.lineTo(8, -96); ctx.quadraticCurveTo(52, -80, 60, -54); ctx.lineTo(60, -40); ctx.lineTo(-40, -40); ctx.closePath(); fillStroke(ctx, '#f0c43c', OL); strokeLine(ctx, [[-20, -90], [10, -60]], 6, '#fff3b0'); };
P.medal = (ctx, o) => { strokeLine(ctx, [[-16, -90], [0, -30], [16, -90]], 8, o.ribbon || '#c8202a'); circle(ctx, 0, -18, 18); fillStroke(ctx, o.color || '#f0c43c', OL); star5(ctx, 0, -18, 8, 0, shade(o.color || '#f0c43c', .3), 2); };
P.podium = (ctx, o) => { [[-260, 90, '2'], [0, 140, '1'], [260, 60, '3']].forEach(([x, h, n]) => { rrect(ctx, x - 130, -h, 260, h, 4); fillStroke(ctx, o.color || '#e8ecf4', OL); text(ctx, n, x, -h / 2, 50, '#1f4fa8', null, 0, 'Anton'); }); };
// ---- media ----
P.tv_camera = (ctx, o) => { strokeLine(ctx, [[0, 0], [-60, -10]], 8); strokeLine(ctx, [[0, 0], [60, -10]], 8); strokeLine(ctx, [[0, 0], [0, -200]], 12); rrect(ctx, -90, -300, 180, 110, 12); fillStroke(ctx, o.color || '#2a2d34', OL); rrect(ctx, 80, -280, 70, 70, 8); fillStroke(ctx, '#15171c', OL); circle(ctx, 150, -245, 26); fillStroke(ctx, '#4b5a74', OL); circle(ctx, -40, -280, 8); ctx.fillStyle = '#e0262f'; ctx.fill(); };
P.photo_camera = (ctx, o) => { rrect(ctx, -60, -84, 120, 84, 12); fillStroke(ctx, '#2a2a2e', OL); ctx.fillStyle = '#c9ccd2'; ctx.fillRect(-56, -72, 112, 30); strokeLine(ctx, [[-56, -72], [56, -72]], 3); circle(ctx, 0, -44, 32); fillStroke(ctx, '#e9ecef', OL); circle(ctx, 0, -44, 20); fillStroke(ctx, '#1b1f2a', OL); rrect(ctx, 26, -100, 26, 16, 3); fillStroke(ctx, '#2a2a2e', 4); if (o.flash) { glowAt(ctx, 0, -60, 120 * o.flash); } };
function glowAt(ctx, x, y, r) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
P.microphone = (ctx, o) => { rrect(ctx, -9, -70, 18, 70, 6); fillStroke(ctx, '#2a2a2e', 4); circle(ctx, 0, -86, 20); fillStroke(ctx, '#9aa0aa', 4); ctx.save(); circle(ctx, 0, -86, 20); ctx.clip(); ctx.strokeStyle = '#5b616b'; ctx.lineWidth = 2; for (let k = -20; k < 20; k += 6) { ctx.beginPath(); ctx.moveTo(k, -110); ctx.lineTo(k, -60); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-20, -86 + k); ctx.lineTo(20, -86 + k); ctx.stroke(); } ctx.restore(); if (o.flagColor) { rrect(ctx, -16, -60, 32, 22, 3); fillStroke(ctx, o.flagColor, 3); } };
P.mic_cluster = (ctx, o, t) => { const cols = ['#e0262f', '#1f4fa8', '#f2c230', '#2a2a2e', '#3fa35b', '#ffffff']; for (let i = 0; i < 6; i++) { ctx.save(); ctx.translate((i - 2.5) * 34, 0); ctx.rotate((i - 2.5) * .12); P.microphone(ctx, { flagColor: cols[i] }); ctx.restore(); } };
P.tv = (ctx, o, t) => { rrect(ctx, -230, -300, 460, 280, 10); fillStroke(ctx, '#1b1c22', OL); rrect(ctx, -212, -284, 424, 248, 4); ctx.fillStyle = o.screen || '#2f6fb0'; ctx.fill(); if (o.text) text(ctx, o.text, 0, -160, 44, '#fff', FCS.INK, 6, 'Anton'); else { ctx.fillStyle = '#4fa03c'; ctx.fillRect(-212, -140, 424, 104); } strokeLine(ctx, [[-60, 0], [60, 0]], 10); strokeLine(ctx, [[0, -20], [0, 0]], 10); };
P.newspaper = (ctx, o) => { ctx.save(); ctx.translate(0, -300); rrect(ctx, -230, -300, 460, 600, 4); fillStroke(ctx, '#f4efe2', OL); text(ctx, o.paper || 'THE DAILY BALL', 0, -250, 44, FCS.INK, null, 0, 'Anton'); strokeLine(ctx, [[-210, -220], [210, -220]], 4); const h = (o.headline || 'SHOCK TRANSFER!').toUpperCase(); const words = h.split(' '); let line = '', lines = []; words.forEach(w => { if ((line + ' ' + w).trim().length > 12) { lines.push(line.trim()); line = w; } else line += ' ' + w; }); lines.push(line.trim()); lines.slice(0, 3).forEach((l, i) => text(ctx, l, 0, -160 + i * 72, fitText(ctx, l, 420, 70), FCS.INK, null, 0, 'Anton')); rrect(ctx, -200, 70, 190, 160, 2); ctx.fillStyle = '#c9c3b2'; ctx.fill(); ctx.strokeStyle = '#8f8a7c'; ctx.lineWidth = 4; for (let y = 80; y < 280; y += 22) { ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(200, y); ctx.stroke(); } ctx.restore(); };
// ---- paperwork & personal ----
P.contract = (ctx, o) => { ctx.save(); ctx.rotate(o.tilt || 0); rrect(ctx, -70, -190, 140, 190, 3); fillStroke(ctx, '#fbfaf5', OL * .8); text(ctx, o.title || 'CONTRACT', 0, -165, 22, FCS.INK, null, 0, 'Anton'); ctx.strokeStyle = '#9aa0aa'; ctx.lineWidth = 3; for (let y = -140; y < -40; y += 14) { ctx.beginPath(); ctx.moveTo(-54, y); ctx.lineTo(54, y); ctx.stroke(); } if (o.signed) { ctx.strokeStyle = '#1f4fa8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-40, -20); ctx.bezierCurveTo(-20, -40, 0, 0, 10, -24); ctx.bezierCurveTo(20, -40, 30, -10, 46, -26); ctx.stroke(); } ctx.restore(); };
P.pen = (ctx) => { strokeLine(ctx, [[0, 0], [0, -70]], 8 + OL * 1.6); strokeLine(ctx, [[0, 0], [0, -70]], 8, '#1f4fa8'); };
P.phone = (ctx, o) => { rrect(ctx, -18, -64, 36, 64, 6); fillStroke(ctx, '#1b1c22', 4); ctx.fillStyle = o.screen || '#5fb0ff'; ctx.fillRect(-13, -58, 26, 50); };
P.laptop = (ctx) => { ctx.beginPath(); ctx.moveTo(-110, 0); ctx.lineTo(110, 0); ctx.lineTo(90, -14); ctx.lineTo(-90, -14); ctx.closePath(); fillStroke(ctx, '#aab1bb', OL); rrect(ctx, -86, -150, 172, 136, 6); fillStroke(ctx, '#2a2d34', OL); ctx.fillStyle = '#5fb0ff'; ctx.fillRect(-76, -140, 152, 116); };
P.suitcase = (ctx, o) => { rrect(ctx, -70, -150, 140, 150, 12); fillStroke(ctx, o.color || '#2f5fa8', OL); strokeLine(ctx, [[-30, -150], [-30, -175], [30, -175], [30, -150]], 8); strokeLine(ctx, [[-70, -80], [70, -80]], 4); circle(ctx, -40, 4, 8); ctx.fillStyle = FCS.INK; ctx.fill(); circle(ctx, 40, 4, 8); ctx.fill(); };
P.scarf = (ctx, o) => { const c = o.colors || ['#d22b2b', '#ffffff']; for (let i = 0; i < 8; i++) { ctx.fillStyle = c[i % c.length]; ctx.fillRect(-160 + i * 40, -40, 40, 40); } rrect(ctx, -160, -40, 320, 40, 4); fillStroke(ctx, null, OL); };
P.coffee = (ctx) => { ctx.beginPath(); ctx.moveTo(-22, -50); ctx.lineTo(22, -50); ctx.lineTo(16, 0); ctx.lineTo(-16, 0); ctx.closePath(); fillStroke(ctx, '#fff', 4); ctx.fillStyle = '#8a5a32'; ctx.fillRect(-20, -40, 40, 10); };
P.envelope = (ctx) => { rrect(ctx, -70, -90, 140, 90, 4); fillStroke(ctx, '#f6f1e1', OL); strokeLine(ctx, [[-70, -90], [0, -40], [70, -90]], 4); };
P.money = (ctx) => { for (let i = 0; i < 3; i++) { rrect(ctx, -70 + i * 6, -40 - i * 16, 140, 40, 4); fillStroke(ctx, '#7cc46a', 4); circle(ctx, i * 6, -20 - i * 16, 12); fillStroke(ctx, '#5aa64c', 3); } };
P.crutches = (ctx) => { for (const s of [-1, 1]) { strokeLine(ctx, [[s * 30, 0], [s * 40, -330]], 9 + OL * 2); strokeLine(ctx, [[s * 30, 0], [s * 40, -330]], 9, '#b8c3cc'); } };
// ---- furniture & vehicles ----
P.table = (ctx, o) => { rrect(ctx, -200, -170, 400, 24, 4); fillStroke(ctx, o.cloth || '#8a5428', OL); if (o.cloth) { ctx.beginPath(); ctx.moveTo(-200, -150); ctx.lineTo(200, -150); ctx.lineTo(210, -70); ctx.lineTo(-210, -70); ctx.closePath(); fillStroke(ctx, o.cloth, OL); } strokeLine(ctx, [[-170, -146], [-170, 0]], 12 + OL * 2); strokeLine(ctx, [[170, -146], [170, 0]], 12 + OL * 2); strokeLine(ctx, [[-170, -146], [-170, 0]], 12, '#5a3b24'); strokeLine(ctx, [[170, -146], [170, 0]], 12, '#5a3b24'); };
P.chair = (ctx, o) => { const c = o.color || '#6b4a2e'; rrect(ctx, -60, -150, 120, 18, 4); fillStroke(ctx, c, OL); rrect(ctx, -60, -330, 18, 180, 4); fillStroke(ctx, c, OL); strokeLine(ctx, [[-50, -132], [-50, 0]], 10); strokeLine(ctx, [[50, -132], [50, 0]], 10); };
P.bench = (ctx, o) => { rrect(ctx, -300, -140, 600, 30, 6); fillStroke(ctx, o.color || '#a9733f', OL); strokeLine(ctx, [[-250, -110], [-250, 0]], 12); strokeLine(ctx, [[250, -110], [250, 0]], 12); };
P.sofa = (ctx, o) => { const c = o.color || '#c4503d'; rrect(ctx, -330, -320, 660, 190, 40); fillStroke(ctx, shade(c, -.1), OL); rrect(ctx, -300, -170, 600, 120, 20); fillStroke(ctx, c, OL); rrect(ctx, -370, -230, 90, 200, 30); fillStroke(ctx, c, OL); rrect(ctx, 280, -230, 90, 200, 30); fillStroke(ctx, c, OL); strokeLine(ctx, [[0, -165], [0, -55]], 4); strokeLine(ctx, [[-320, -30], [-320, 0]], 12); strokeLine(ctx, [[320, -30], [320, 0]], 12); };
P.seat_row = (ctx, o) => { for (let i = 0; i < 4; i++) { rrect(ctx, -280 + i * 140, -200, 120, 110, 14); fillStroke(ctx, o.color || '#2f5fa8', OL); } strokeLine(ctx, [[-300, -90], [280, -90]], 14); strokeLine(ctx, [[-250, -90], [-250, 0]], 10); strokeLine(ctx, [[230, -90], [230, 0]], 10); };
P.bed = (ctx, o) => { rrect(ctx, -380, -300, 40, 300, 6); fillStroke(ctx, o.frame || '#6b4a2e', OL); rrect(ctx, -360, -170, 740, 90, 10); fillStroke(ctx, o.sheet || '#f2f2f6', OL); rrect(ctx, -330, -210, 160, 60, 24); fillStroke(ctx, '#ffffff', OL); rrect(ctx, -150, -175, 520, 60, 14); fillStroke(ctx, o.blanket || '#5b7fc4', OL); strokeLine(ctx, [[-340, -80], [-340, 0]], 12); strokeLine(ctx, [[350, -80], [350, 0]], 12); };
P.monitor = (ctx) => { rrect(ctx, -110, -180, 220, 160, 10); fillStroke(ctx, '#2a2d34', OL); ctx.fillStyle = '#0f1a14'; ctx.fillRect(-96, -166, 192, 132); strokeLine(ctx, [[0, -20], [0, 300]], 10); };
P.plant = (ctx) => { rrect(ctx, -50, -100, 100, 100, 10); fillStroke(ctx, '#c2703d', OL); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .32; ctx.save(); ctx.translate(0, -100); ctx.rotate(a + Math.PI / 2); ctx.beginPath(); ctx.ellipse(0, -90, 26, 90, 0, 0, TAU); fillStroke(ctx, i % 2 ? '#3f8a35' : '#55a443', 4); ctx.restore(); } };
P.bus = (ctx, o) => { const c = o.color || '#1f4fa8'; rrect(ctx, -460, -330, 920, 290, 30); fillStroke(ctx, c, OL); ctx.fillStyle = shade(c, .35); for (let i = 0; i < 6; i++) { rrect(ctx, -420 + i * 130, -300, 110, 100, 10); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = FCS.INK; ctx.stroke(); } rrect(ctx, 360, -300, 80, 180, 8); fillStroke(ctx, '#bfe2f7', 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(-440, -180, 760, 46); text(ctx, o.text || 'TEAM', -60, -157, 36, c, null, 0, 'Anton'); for (const x of [-300, 280]) { circle(ctx, x, -40, 52); fillStroke(ctx, '#1b1c22', OL); circle(ctx, x, -40, 22); fillStroke(ctx, '#aab1bb', 4); } };
P.car = (ctx, o) => { const c = o.color || '#e0262f'; ctx.beginPath(); ctx.moveTo(-300, -60); ctx.lineTo(-290, -140); ctx.lineTo(-150, -150); ctx.lineTo(-90, -230); ctx.lineTo(130, -230); ctx.lineTo(210, -150); ctx.lineTo(300, -130); ctx.lineTo(310, -60); ctx.closePath(); fillStroke(ctx, c, OL); ctx.fillStyle = '#bfe2f7'; ctx.beginPath(); ctx.moveTo(-70, -215); ctx.lineTo(10, -215); ctx.lineTo(10, -155); ctx.lineTo(-120, -155); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(30, -215); ctx.lineTo(120, -215); ctx.lineTo(180, -155); ctx.lineTo(30, -155); ctx.closePath(); ctx.fill(); ctx.stroke(); for (const x of [-180, 190]) { circle(ctx, x, -55, 48); fillStroke(ctx, '#1b1c22', OL); circle(ctx, x, -55, 20); fillStroke(ctx, '#c9ccd2', 4); } };
P.plane = (ctx, o) => { const c = o.color || '#f2f4f8'; ctx.beginPath(); ctx.ellipse(0, -80, 420, 62, 0, 0, TAU); fillStroke(ctx, c, OL); ctx.beginPath(); ctx.moveTo(-340, -110); ctx.lineTo(-420, -260); ctx.lineTo(-330, -260); ctx.lineTo(-240, -120); ctx.closePath(); fillStroke(ctx, o.tail || '#1f4fa8', OL); ctx.beginPath(); ctx.moveTo(-60, -70); ctx.lineTo(-180, 30); ctx.lineTo(-90, 30); ctx.lineTo(80, -60); ctx.closePath(); fillStroke(ctx, shade(c, -.12), OL); ctx.fillStyle = '#5b7fc4'; for (let i = 0; i < 12; i++) { circle(ctx, -220 + i * 40, -95, 9); ctx.fill(); } ctx.beginPath(); ctx.moveTo(330, -110); ctx.quadraticCurveTo(400, -100, 410, -80); ctx.lineTo(340, -86); ctx.closePath(); ctx.fillStyle = '#2b3550'; ctx.fill(); };
P.flag = (ctx, o, t) => { const c = o.colors || ['#2a4fd0', '#ffffff', '#d2262c']; strokeLine(ctx, [[0, 0], [0, -420]], 10 + OL * 2); strokeLine(ctx, [[0, 0], [0, -420]], 10, '#c9ccd2'); const w = 260, h = 170, vert = o.vertical !== false;
  ctx.save(); ctx.translate(0, -410); const wv = (x) => Math.sin(x / 50 + (t || 0) * 4) * 10 * (x / w);
  ctx.beginPath(); ctx.moveTo(0, 0); for (let x = 0; x <= w; x += 20) ctx.lineTo(x, wv(x)); for (let x = w; x >= 0; x -= 20) ctx.lineTo(x, h + wv(x)); ctx.closePath(); ctx.save(); ctx.clip();
  c.forEach((col, i) => { ctx.fillStyle = col; if (vert) ctx.fillRect(i * w / c.length, -20, w / c.length + 1, h + 40); else ctx.fillRect(0, i * h / c.length - 10, w, h / c.length + 12); }); ctx.restore(); ctx.lineWidth = OL; ctx.strokeStyle = FCS.INK; ctx.stroke(); ctx.restore(); };
P.banner = (ctx, o) => { const w = o.w || 700; rrect(ctx, -w / 2, -120, w, 120, 8); fillStroke(ctx, o.color || '#d2262c', OL); text(ctx, o.text || 'CHAMPIONS', 0, -60, 70, '#fff', FCS.INK, 6, 'Anton'); };
// a desk calendar whose page holds a picture: o.picture = {bg, actors:[...] } is painted by the director (see director.js)
P.calendar = (ctx, o, t) => { const w = 820, h = 560; ctx.beginPath(); ctx.moveTo(-w / 2 - 40, 0); ctx.lineTo(-w / 2, -h); ctx.lineTo(-w / 2 + 30, -h); ctx.lineTo(-w / 2 - 10, 0); ctx.closePath(); fillStroke(ctx, '#3a3a40', OL);
  ctx.beginPath(); ctx.moveTo(-w / 2, -h); ctx.lineTo(w / 2, -h); ctx.lineTo(w / 2 + 30, 0); ctx.lineTo(-w / 2 + 30, 0); ctx.closePath(); fillStroke(ctx, o.color || '#1f4fa8', OL);
  for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(-w / 2 + 50 + i * 56, -h, 18, Math.PI * .9, Math.PI * 2.3); ctx.lineWidth = 6; ctx.strokeStyle = FCS.INK; ctx.stroke(); }
  text(ctx, o.month || 'JUN', -w / 2 + 110, -h + 90, 52, o.textColor || '#f2d23a', null, 0, 'Anton'); text(ctx, String(o.year || '2008'), w / 2 - 130, -h + 86, 96, o.textColor || '#f2d23a', null, 0, 'Anton');
  strokeLine(ctx, [[-w / 2 + 50, -h + 150], [w / 2 - 20, -h + 150]], 6, o.stripe || '#d2262c');
  const px = -w / 2 + 60, py = -h + 170, pw = w - 90, ph = h - 220; o._pictureRect = [px, py, pw, ph];
  rrect(ctx, px, py, pw, ph, 2); fillStroke(ctx, (o.picture && o.picture.bg) || '#d2262c', 4); };

// ---- public ----
function draw(ctx, o, t = 0) {
  const f = P[o.type]; if (!f) return false;
  ctx.save(); ctx.translate(o.x || 0, o.y || 0); if (o.rot) ctx.rotate(o.rot); const s = o.s || 1; const m = ctx.getTransform(); const neg = m.a * m.d - m.b * m.c < 0; ctx.scale(s * ((o.flip ? -1 : 1) * (neg ? -1 : 1)), s);
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  f(ctx, o, t); ctx.restore(); return true;
}
// held props: drawn in the hand (character units), rotated along the forearm
// held props stay upright in world space; dy = offset from the hand to the prop's base (character units)
const HELD = {
  trophy: { dy: 26, s: .62 }, cup: { dy: 26, s: .62 }, golden_ball: { dy: 24, s: .55 }, golden_boot: { dy: 24, s: .55 },
  microphone: { dy: 30, s: .9 }, phone: { dy: 30, s: .9 }, contract: { dy: 60, s: .7 }, pen: { dy: 30, s: .8, tilt: .5 }, ball: { dy: 40, s: .95 },
  newspaper: { dy: 60, s: .38 }, photo_camera: { dy: 30, s: .7 }, card: { dy: 30, s: 1 }, scarf: { dy: 14, s: .6 }, banner: { dy: 20, s: .5 },
  suitcase: { dy: 160, s: .7 }, medal: { dy: 50, s: 1 }, coffee: { dy: 30, s: .9 }, boots: { dy: 20, s: .6 }, envelope: { dy: 40, s: .7 }, flag: { dy: 330, s: .8 }, money: { dy: 30, s: .7 },
};
function heldDrawer(spec) {
  const o = typeof spec === 'string' ? { type: spec } : spec; const h = HELD[o.type] || { dy: 30, s: .7 };
  return { behind: !!o.behind, draw(ctx, p, ang, t) {
    ctx.save(); ctx.translate(p[0], p[1]);
    const m = ctx.getTransform(); if (m.a * m.d - m.b * m.c < 0) ctx.scale(-1, 1); // never mirror a prop (text stays readable)
    if (h.tilt) ctx.rotate(h.tilt);
    ctx.translate(0, h.dy * (o.s || 1)); ctx.scale(h.s * (o.s || 1), h.s * (o.s || 1));
    (P[o.type] || (() => {}))(ctx, o, t || 0); ctx.restore(); } };
}
FCS.Props = { P, draw, heldDrawer, HELD, names: Object.keys(P) };
})();
