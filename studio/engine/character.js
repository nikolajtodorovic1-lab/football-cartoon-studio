// Football Cartoon Studio — the 2D character rig.
// A character = a JSON config (studio/library/characters/*.json) + a pose (from actions.js) + a face state (expressions.js).
// Everything is drawn in a local frame: feet at (0,0), ~590 units tall, facing +x. dir=-1 mirrors it.
'use strict';
(function () {
const OL = 5;                 // outline width in character units
const BASE = {
  hipY: -252, shY: -385, neckY: -398, thigh: 124, shin: 120, upper: 104, fore: 94,
  headW: 140, headH: 178, armW: 18, legW: 22,
};
const SKIN = { pale: '#f2d3bd', light: '#e9bf9c', tan: '#d39a6f', olive: '#c08a5c', brown: '#9a6440', dark: '#6b4128', deep: '#4a2c1c' };
const HAIR = { black: '#1d1512', darkbrown: '#3a2416', brown: '#5b3820', lightbrown: '#8a5a32', blonde: '#d9b45a', platinum: '#ece0b8', ginger: '#b5562a', grey: '#9c9894', white: '#e8e6e2' };

// ---------- config normalisation ----------
function color(v, table, fallback) { if (!v) return fallback; return table[v] || v; }
function normalize(c) {
  const o = JSON.parse(JSON.stringify(c || {}));
  o.id = o.id || 'anon'; o.name = o.name || o.id;
  o.skin = color(o.skin, SKIN, SKIN.light);
  o.skinShade = o.skinShade || shade(o.skin, -.16);
  o.head = Object.assign({ w: 1, h: 1, jaw: .78, chin: 0, shape: 'oval' }, o.head);
  o.build = Object.assign({ height: 1, width: 1, head: 1, limbs: 1 }, o.build);
  o.hair = Object.assign({ style: 'short', color: 'darkbrown', highlight: null, headband: null }, o.hair);
  o.hair.color = color(o.hair.color, HAIR, HAIR.darkbrown); if (o.hair.highlight) o.hair.highlight = color(o.hair.highlight, HAIR, o.hair.highlight);
  o.beard = Object.assign({ style: 'none', color: null }, o.beard); o.beard.color = color(o.beard.color, HAIR, o.hair.color);
  o.brows = Object.assign({ color: null, thick: 1, tilt: 0 }, o.brows); o.brows.color = color(o.brows.color, HAIR, shade(o.hair.color, -.25));
  o.eyes = Object.assign({ size: 1, spacing: 1, look: .45 }, o.eyes);
  o.nose = Object.assign({ type: 'hook', size: 1 }, o.nose);
  o.ears = Object.assign({ size: 1 }, o.ears);
  o.mouth = Object.assign({ width: 1 }, o.mouth);
  o.features = Object.assign({ freckles: false, wrinkles: false, cheekLines: true, mole: false, glasses: null }, o.features);
  o.outfit = Object.assign({ type: 'kit' }, o.outfit);
  o.accessories = o.accessories || [];
  return o;
}
// resolve a kit reference ("team:home") into colours
function resolveOutfit(c, teams) {
  const o = Object.assign({}, c.outfit);
  if (o.team && teams && teams[o.team]) {
    const t = teams[o.team]; const k = Object.assign({}, t.kits[o.kit || 'home'] || t.kits.home);
    Object.keys(k).forEach(key => { if (o[key] == null) o[key] = k[key]; });
    o.badge = o.badge || t.badge || { shape: 'shield', fill: k.shirt2 || '#fff', text: (t.short || t.name || 'FC').slice(0, 3) };
  }
  const D = { shirt: '#d22b2b', shirt2: '#ffffff', pattern: 'plain', trim: '#ffffff', sleeve: null, shorts: '#ffffff', socks: '#d22b2b', sockTrim: '#ffffff',
    boots: '#16161a', bootStripe: '#ffffff', collar: 'crew', number: null, shirtName: null, numberColor: '#ffffff', longSleeves: false,
    trousers: '#2b2f3a', shoes: '#1b1414', jacket: '#262b38', tie: '#a3242a', shirtUnder: '#f4f4f0', top: '#3b6fb6', stripe: '#ffffff', gloves: '#e8f04a' };
  Object.keys(D).forEach(k => { if (o[k] == null) o[k] = D[k]; });
  if (!o.sleeve) o.sleeve = o.shirt;
  return o;
}

// ---------- geometry helpers ----------
function limb(ox, oy, a1, a2, l1, l2) {
  const ex = ox + Math.sin(a1) * l1, ey = oy + Math.cos(a1) * l1;
  const b = a1 + a2, hx = ex + Math.sin(b) * l2, hy = ey + Math.cos(b) * l2;
  return { o: [ox, oy], e: [ex, ey], h: [hx, hy], a: b };
}
function along(p, q, t) { return [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; }

// ---------- head ----------
function headPath(ctx, g) {
  const w = g.w / 2, h = g.h / 2, j = g.jaw, fx = g.fwd; // fwd: chin shift toward the facing side (3/4 view)
  ctx.beginPath();
  ctx.moveTo(0 + fx * .1, -h);
  ctx.bezierCurveTo(w * .62 + fx * .2, -h, w + fx * .25, -h * .62, w + fx * .25, -h * .05);
  ctx.bezierCurveTo(w + fx * .25, h * .32, w * j + fx * .9, h * .62, w * .42 + fx, h * .9 + g.chin);
  ctx.quadraticCurveTo(fx * .8, h + g.chin + 3, -w * .42 + fx * .6, h * .9 + g.chin);
  ctx.bezierCurveTo(-w * j + fx * .3, h * .62, -w, h * .32, -w, -h * .05);
  ctx.bezierCurveTo(-w, -h * .62, -w * .62, -h, 0 + fx * .1, -h);
  ctx.closePath();
}
function drawEar(ctx, x, y, s, side, skin, skinShade) {
  ctx.save(); ctx.translate(x, y); ctx.scale(side, 1);
  ctx.beginPath(); ctx.ellipse(4, 0, 11 * s, 17 * s, .15, 0, TAU); fillStroke(ctx, skin, OL * .8);
  ctx.beginPath(); ctx.arc(6, 1, 7 * s, -1.6, 1.3); ctx.lineWidth = 3; ctx.strokeStyle = shade(skinShade, -.2); ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}

// --- hair ---
function hairCapPts(g, vol, line, backDrop, front) {
  // returns outline points of a hair cap in head space (clockwise from the front hairline)
  const w = g.w / 2, h = g.h / 2, pts = [];
  const frontX = lerp(w * .78, w * .62, front), frontY = -h + g.h * line;
  pts.push([frontX + 4, frontY + 2]);
  for (let i = 0; i <= 14; i++) { // over the top from front (+x) to back (-x)
    const a = lerp(-.08, Math.PI + .25, i / 14);
    const rx = w + vol, ry = h + vol;
    pts.push([Math.cos(a) * rx * .99, -Math.sin(a) * ry * .98 - h * .02]);
  }
  const backY = lerp(h * backDrop, -h * .15, front);
  pts.push([-w - vol * .55, backY]);
  pts.push([-w * .75, backY + 4]);
  // hairline back toward the front, inside the head
  pts.push([-w * .55, lerp(-h * .25, frontY + 10, front)]);
  pts.push([0, frontY - 4]);
  return pts;
}
function bumpyPath(ctx, pts, r, seed) {
  const R = rng(seed); ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    if (i === 0) ctx.moveTo(p[0], p[1]);
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1;
    const k = r * (.7 + R() * .6);
    ctx.quadraticCurveTo(mx + dy / L * k, my - dx / L * k, q[0], q[1]);
  }
  ctx.closePath();
}
function spikyPath(ctx, pts, len, seed, from = 1, to = 15) {
  const R = rng(seed); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i];
    if (i >= from && i <= to) {
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, a = Math.atan2(my + 10, mx) ;
      const k = len * (.6 + R() * .6);
      ctx.lineTo(mx + Math.cos(a) * k, my + Math.sin(a) * k);
    }
    ctx.lineTo(q[0], q[1]);
  }
  ctx.closePath();
}
function drawHairBack(ctx, C, g, front) {
  const st = C.hair.style, col = C.hair.color, w = g.w / 2, h = g.h / 2;
  if (st === 'long' || st === 'ponytail' || st === 'bob' || st === 'dreads' || st === 'afro' || st === 'bun') {
    ctx.save();
    if (st === 'long') {
      const len = h * (C.hair.length || 1.25);
      ctx.beginPath(); ctx.moveTo(-w * .2, -h * .9);
      ctx.bezierCurveTo(-w * 1.35, -h * .6, -w * 1.25, len * .6, -w * 1.05, len);
      ctx.quadraticCurveTo(-w * .3, len + 10, lerp(w * .1, w * .9, front), len * .9);
      ctx.bezierCurveTo(w * 1.1, h * .2, w * 1.0, -h * .7, w * .2, -h * .95);
      ctx.closePath(); fillStroke(ctx, col, OL);
      ctx.strokeStyle = shade(col, -.35); ctx.lineWidth = 2.5;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); const x = -w * (1.0 - i * .15); ctx.moveTo(x, -h * .2); ctx.quadraticCurveTo(x - 8, len * .5, x - 4 + i * 3, len * .9); ctx.stroke(); }
    } else if (st === 'bob') {
      ctx.beginPath(); ctx.ellipse(-w * .05, -h * .05, w * 1.18, h * .98, 0, 0, TAU); fillStroke(ctx, col, OL);
    } else if (st === 'ponytail') {
      ctx.beginPath(); ctx.moveTo(-w * .7, -h * .55); ctx.bezierCurveTo(-w * 1.6, -h * .5, -w * 1.7, h * .4, -w * 1.25, h * .9); ctx.quadraticCurveTo(-w * 1.1, h * .3, -w * .85, -h * .2); ctx.closePath(); fillStroke(ctx, col, OL);
    } else if (st === 'afro') {
      bumpyPath(ctx, Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU; return [Math.cos(a) * w * 1.42 - w * .08 * (1 - front), Math.sin(a) * h * 1.08 - h * .32]; }), 9, 31); fillStroke(ctx, col, OL);
      ctx.save(); ctx.clip(); ctx.fillStyle = shade(col, .12); const R = rng(4); for (let i = 0; i < 40; i++) { circle(ctx, (R() - .5) * w * 2.6, (R() - .7) * h * 2, 3 + R() * 3); ctx.fill(); } ctx.restore();
    } else if (st === 'dreads') {
      const R = rng(12); ctx.lineCap = 'round';
      for (let i = 0; i < 11; i++) { const a = lerp(Math.PI * 1.05, Math.PI * 2.0, i / 10); const x0 = Math.cos(a) * w * .7, y0 = Math.sin(a) * h * .7 - h * .1; const x1 = x0 * 1.7 + (R() - .5) * 20, y1 = y0 + h * (.9 + R() * .5); strokeLine(ctx, [[x0, y0], [lerp(x0, x1, .5) - 6, lerp(y0, y1, .5)], [x1, y1]], 15 + OL * 2, INK); strokeLine(ctx, [[x0, y0], [lerp(x0, x1, .5) - 6, lerp(y0, y1, .5)], [x1, y1]], 15, col); }
    } else if (st === 'bun') {
      circle(ctx, -w * .55, -h * 1.0, 24); fillStroke(ctx, col, OL);
    }
    ctx.restore();
  }
}
function drawHairFront(ctx, C, g, front, back) {
  const st = C.hair.style, col = C.hair.color, dark = shade(col, -.35), lite = shade(col, .22), w = g.w / 2, h = g.h / 2;
  const hl = C.hair.highlight;
  const strands = (n, len, seed, color = dark, lw = 2.5) => {
    const R = rng(seed); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) { const a = lerp(Math.PI * .15, Math.PI * .95, R()); const r0 = .55 + R() * .3; const x = Math.cos(a) * w * r0, y = -Math.sin(a) * h * r0 - h * .1; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - len * .5, y - len * .3, x - len, y + len * .2); ctx.stroke(); }
  };
  const capClipHead = () => { headPath(ctx, g); ctx.clip(); };
  if (st === 'bald' || st === 'none') {
    ctx.save(); capClipHead(); ellipse(ctx, -w * .25, -h * .72, w * .35, h * .12, -.3); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill(); ctx.restore();
    if (st === 'bald' && C.hair.sides) { ctx.save(); capClipHead(); ctx.fillStyle = rgba(col, .55); ctx.fillRect(-w - 5, -h * .3, w * .45, h * .4); ctx.restore(); }
    return;
  }
  if (back) { // back view: hair covers the whole top/back
    ctx.save(); capClipHead(); ctx.fillStyle = st === 'buzz' ? rgba(col, .8) : col; ctx.fillRect(-w - 10, -h - 10, g.w + 20, h * (st === 'long' ? 2.2 : 1.15)); ctx.restore();
    headPath(ctx, g); fillStroke(ctx, null, OL); return;
  }
  const line = C.hair.line != null ? C.hair.line : .26;
  if (st === 'buzz' || st === 'fade') { // stubble layer on the sides/top
    ctx.save(); capClipHead();
    const pts = hairCapPts(g, 0, line + .02, .1, front); pathPts(ctx, pts); ctx.fillStyle = rgba(col, st === 'buzz' ? .82 : .45); ctx.fill();
    ctx.restore();
    if (st === 'buzz') { ctx.save(); capClipHead(); pathPts(ctx, pts); ctx.clip(); const R = rng(9); ctx.fillStyle = rgba(dark, .5); for (let i = 0; i < 70; i++) { circle(ctx, (R() - .5) * g.w, -h + R() * h, 1.3); ctx.fill(); } ctx.restore(); return; }
  }
  if (st === 'short' || st === 'slick' || st === 'quiff' || st === 'spiky' || st === 'bob' || st === 'ponytail' || st === 'bun' || st === 'long' || st === 'side') {
    const vol = { short: 9, slick: 7, quiff: 10, spiky: 8, bob: 6, ponytail: 5, bun: 5, long: 6, side: 9 }[st];
    const pts = hairCapPts(g, vol, line, st === 'long' || st === 'bob' ? .35 : .05, front);
    if (st === 'spiky') { spikyPath(ctx, pts, 22, 5); }
    else if (st === 'quiff') {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.bezierCurveTo(w * 1.25, -h * .9, w * .9, -h * 1.45, w * .05, -h * 1.28);
      for (let i = 6; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
    } else if (st === 'short' || st === 'side') {
      // fringe: a few soft points along the hairline
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 2; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      const a = pts[pts.length - 2], b = pts[pts.length - 1], z = pts[0];
      ctx.lineTo(a[0], a[1]); ctx.lineTo(b[0] - 12, b[1] + 9); ctx.lineTo(b[0] + 8, b[1] + 1); ctx.lineTo(lerp(b[0], z[0], .5), b[1] + 12); ctx.lineTo(lerp(b[0], z[0], .65), b[1] + 3); ctx.lineTo(z[0] - 6, z[1] + 10);
      ctx.closePath();
    } else smoothPath(ctx, pts);
    fillStroke(ctx, col, OL);
    ctx.save(); ctx.clip(); strands(st === 'slick' ? 9 : 6, 22, 3 + st.length); if (hl) strands(5, 24, 8, hl, 5); ctx.restore();
    if (C.hair.headband) { ctx.save(); capClipHead(); ctx.beginPath(); ctx.ellipse(0, -h * .56, w + 10, 8, -.1, 0, TAU); ctx.fillStyle = C.hair.headband; ctx.fill(); ctx.restore(); }
    return;
  }
  if (st === 'twists') {
    const pts = hairCapPts(g, 6, line + .06, -.25, front); smoothPath(ctx, pts); fillStroke(ctx, col, OL);
    const R = rng(13); ctx.lineCap = 'round';
    for (let i = 0; i < 15; i++) { const a = lerp(Math.PI * .1, Math.PI * .9, i / 14), r0 = .86; const x = Math.cos(a) * w * r0, y = -Math.sin(a) * h * r0 - 4; const len = 20 + R() * 9, ang = (a - Math.PI / 2) * -.8;
      const tip = [x + Math.sin(ang) * len, y - Math.cos(ang) * len]; const c2 = hl && i % 3 === 1 ? hl : col;
      strokeLine(ctx, [[x, y + 6], tip], 15 + OL * 2, INK); strokeLine(ctx, [[x, y + 6], tip], 15, c2); strokeLine(ctx, [[x - 3, y], [tip[0] + 2, tip[1] + 6]], 2.2, shade(c2, -.35)); }
    return;
  }
  if (st === 'curly' || st === 'fade') {
    const vol = st === 'curly' ? 14 : st === 'fade' ? 16 : 13;
    const pts = hairCapPts(g, vol, st === 'curly' ? line - .02 : line + .04, st === 'curly' ? .12 : -.25, front);
    if (st === 'fade') { // flat-ish top block
      ctx.beginPath(); const top = -h - vol - 6; ctx.moveTo(pts[0][0], pts[0][1]); ctx.bezierCurveTo(w + 6, -h * .4, w + 4, top + 6, w * .5, top); ctx.quadraticCurveTo(0, top - 6, -w * .55, top + 4); ctx.bezierCurveTo(-w - 4, top + 10, -w - 6, -h * .55, -w * .82, -h * .35); ctx.lineTo(-w * .4, -h * .45); ctx.lineTo(0, pts[0][1] - 6); ctx.closePath();
      fillStroke(ctx, col, OL); ctx.save(); ctx.clip(); strands(10, 16, 4); if (hl) strands(6, 18, 7, hl, 6); ctx.restore(); return;
    }
    bumpyPath(ctx, pts.slice(0, pts.length - 2).concat([pts[pts.length - 1]]), st === 'curly' ? 11 : 8, 17); fillStroke(ctx, col, OL);
    ctx.save(); ctx.clip(); const R = rng(21); ctx.strokeStyle = dark; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const x = (R() - .5) * g.w * 1.1, y = -h - 8 + R() * h * .8; ctx.beginPath(); ctx.arc(x, y, 4 + R() * 4, R() * TAU, R() * TAU + 4.2); ctx.stroke(); }
    if (hl) { ctx.fillStyle = hl; for (let i = 0; i < 18; i++) { const x = (R() - .3) * g.w * .6, y = -h - 6 + R() * h * .5; circle(ctx, x, y, 4 + R() * 3); ctx.fill(); } }
    ctx.restore(); return;
  }
  if (st === 'afro') {
    ctx.save(); headPath(ctx, g); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(-w - 10, -h - 10, g.w + 20, g.h * .3); ctx.restore(); return;
  }
  if (st === 'dreads') {
    const pts = hairCapPts(g, 8, line, .1, front); smoothPath(ctx, pts); fillStroke(ctx, col, OL);
    ctx.save(); ctx.clip(); ctx.strokeStyle = dark; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { ctx.beginPath(); const x = -w + i * g.w / 7; ctx.moveTo(x, -h - 10); ctx.lineTo(x + 6, -h * .2); ctx.stroke(); } ctx.restore();
    if (hl) { ctx.save(); const R = rng(3); ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const x = -w * .4 + i * 10, y = -h - 4; strokeLine(ctx, [[x, y], [x + (R() - .5) * 16, y - 26 - R() * 14]], 9 + OL * 2, INK); strokeLine(ctx, [[x, y], [x + (R() - .5) * 16, y - 26 - R() * 14]], 9, hl); } ctx.restore(); }
  }
}
// --- beard ---
function drawBeard(ctx, C, g, front, F) {
  const st = C.beard.style; if (!st || st === 'none') return;
  const w = g.w / 2, h = g.h / 2, col = C.beard.color;
  const mx = F.mouthX, my = F.mouthY;
  ctx.save();
  if (st === 'stubble') {
    ctx.save(); headPath(ctx, g); ctx.clip();
    ctx.beginPath(); ctx.moveTo(-w * lerp(.62, .9, front), -h * .05); ctx.quadraticCurveTo(-w * .2, h * .35, mx - 30, my - 18); ctx.lineTo(mx + 30, my - 20); ctx.quadraticCurveTo(w * 1.2, h * .2, w * 1.2, -h * .05); ctx.lineTo(w * 1.3, h * 1.2); ctx.lineTo(-w * 1.3, h * 1.2); ctx.closePath();
    ctx.fillStyle = rgba(col, .28); ctx.fill(); ctx.clip(); const R = rng(5); ctx.fillStyle = rgba(col, .55); for (let i = 0; i < 120; i++) { circle(ctx, (R() - .5) * g.w * 1.1 + g.fwd * .5, R() * h * 1.1, 1.2); ctx.fill(); }
    ctx.restore(); ctx.restore(); return;
  }
  const len = st === 'full' ? 34 : st === 'short' ? 12 : st === 'goatee' ? 18 : 0;
  if (st === 'full' || st === 'short') {
    const backX = -w * lerp(.7, .96, front);
    ctx.beginPath(); ctx.moveTo(backX, -h * .12);
    ctx.bezierCurveTo(backX - 4, h * .5, -w * .35 + g.fwd * .4, h + len, g.fwd * .7 + 6, h + len * .95 + 4);
    ctx.bezierCurveTo(w * .55 + g.fwd, h + len * .7, w * 1.02 + g.fwd * .3, h * .5, w * 1.02 + g.fwd * .25, -h * .05);
    ctx.lineTo(w * .78 + g.fwd * .3, -h * .02);
    ctx.quadraticCurveTo(mx + 36, my - 4, mx + 18, my - 16);
    ctx.quadraticCurveTo(mx, my - 22, mx - 22, my - 14);
    ctx.quadraticCurveTo(mx - 34, my + 4, backX + 22, -h * .05);
    ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    ctx.save(); ctx.clip(); const R = rng(8); ctx.strokeStyle = shade(col, -.35); ctx.lineWidth = 2.2;
    for (let i = 0; i < 40; i++) { const x = (R() - .5) * g.w, y = R() * (h + len); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (R() - .5) * 4, y + 7); ctx.stroke(); }
    ctx.restore();
    ctx.lineWidth = OL * .8; ctx.strokeStyle = INK; ctx.stroke();
  } else if (st === 'goatee') {
    ellipse(ctx, mx, my + 22 + len * .3, 16, 12 + len * .4); fillStroke(ctx, col, OL * .8);
  }
  if (st === 'full' || st === 'short' || st === 'goatee' || st === 'mustache') { // mustache
    ctx.beginPath(); ctx.moveTo(mx - 24, my - 2); ctx.quadraticCurveTo(mx, my - 22, mx + 24, my - 2); ctx.quadraticCurveTo(mx, my - 10, mx - 24, my - 2); fillStroke(ctx, col, OL * .7);
  }
  ctx.restore();
}

// --- eyes, brows, nose, mouth ---
function drawEye(ctx, x, y, rx, ry, E, lookX, lookY, side, C) {
  const open = clamp(E.eyeOpen * (1 - E.blink), 0, 1.5);
  if (E.squint > .5 && E.blink < .5) { // ^ ^ happy-closed eyes
    ctx.beginPath(); ctx.moveTo(x - rx * .9, y + ry * .15); ctx.quadraticCurveTo(x, y - ry * .85, x + rx * .9, y + ry * .15); ctx.lineWidth = 5.5; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); return;
  }
  if (open < .12) { ctx.beginPath(); ctx.moveTo(x - rx * .95, y + 2); ctx.quadraticCurveTo(x, y + ry * .45, x + rx * .95, y + 2); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); return; }
  const ry2 = ry * Math.min(open, 1.3);
  ellipse(ctx, x, y, rx * (E.eyeOpen > 1 ? 1 + (E.eyeOpen - 1) * .4 : 1), ry2); ctx.fillStyle = '#ffffff'; ctx.fill();
  // pupil
  ctx.save(); ellipse(ctx, x, y, rx, ry2); ctx.clip();
  const pr = 6.3 * E.pupil * (C.eyes.size || 1);
  circle(ctx, x + lookX * rx * .5, y + lookY * ry2 * .42 + 1, pr); ctx.fillStyle = INK; ctx.fill();
  // eyelid (sad droop / sleepy / angry)
  const lid = clamp(E.lid + (open < 1 ? (1 - open) * .5 : 0), 0, 1);
  if (lid > .02 || Math.abs(E.lidTilt) > .02) {
    const top = y - ry2 - 2, cut = y - ry2 + ry2 * 2 * lid * .55;
    ctx.beginPath(); ctx.moveTo(x - rx - 4, top - 6); ctx.lineTo(x + rx + 4, top - 6); ctx.lineTo(x + rx + 4, cut + E.lidTilt * side * 10); ctx.lineTo(x - rx - 4, cut - E.lidTilt * side * 10); ctx.closePath();
    ctx.fillStyle = C.skin; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - rx - 4, cut - E.lidTilt * side * 10); ctx.lineTo(x + rx + 4, cut + E.lidTilt * side * 10); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  }
  ctx.restore();
  ellipse(ctx, x, y, rx * (E.eyeOpen > 1 ? 1 + (E.eyeOpen - 1) * .4 : 1), ry2); ctx.lineWidth = 4.2; ctx.strokeStyle = INK; ctx.stroke();
}
function drawBrow(ctx, x, y, len, ang, thick, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(-len / 2, 2); ctx.quadraticCurveTo(0, -4, len / 2, 1); ctx.lineWidth = 7 * thick; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
}
function drawNose(ctx, x, y, s, type, front, skin) {
  const p = 1 - front; // protrusion in 3/4
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineWidth = 4.2; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (type === 'round' || type === 'small') {
    const r = type === 'small' ? 8 : 11;
    ctx.beginPath(); ctx.moveTo(-2 + p * 2, -24); ctx.quadraticCurveTo(r * .6 + p * 8, -6, r * .5 + p * 10, 4); ctx.arc(p * 6, 4, r * .55 + p * 4, 0, Math.PI * .9); ctx.stroke();
  } else { // hook / long: a tall curved nose that pokes out toward the facing side (the reference look)
    const L = type === 'long' ? 1.25 : 1;
    ctx.beginPath(); ctx.moveTo(-3 + p * 2, -14 * L);
    ctx.bezierCurveTo(4 + p * 10, -6 * L, 10 + p * 18, -2, 12 + p * 16, 8);
    ctx.bezierCurveTo(14 + p * 14, 18, 2 + p * 6, 20, -4 + p * 4, 15);
    ctx.fillStyle = skin; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7 + p * 2, 11); ctx.quadraticCurveTo(-11 + p * 2, 15, -5 + p * 4, 16); ctx.stroke();
    if (front > .5) { ctx.beginPath(); ctx.moveTo(4, 11); ctx.quadraticCurveTo(-4, 20, -12, 12); ctx.stroke(); }
  }
  ctx.restore();
}
function drawMouth(ctx, x, y, E, C, front, talk) {
  const wBase = 40 * C.mouth.width * (1 - E.round * .45) * lerp(.92, 1, front);
  const open = clamp(E.open + talk, 0, 1.2), sm = E.smile, skew = E.skew || 0;
  const hw = wBase / 2;
  ctx.save(); ctx.translate(x, y); ctx.rotate(skew * .18);
  const lc = [-hw, -sm * 9 + skew * 4], rc = [hw, -sm * 9 - skew * 4];
  if (open < .07) {
    ctx.beginPath(); ctx.moveTo(lc[0], lc[1]); ctx.quadraticCurveTo(0, sm * 10, rc[0], rc[1]); ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke();
    if (sm > .4) { strokeLine(ctx, [[rc[0] - 2, rc[1] - 5], [rc[0] + 3, rc[1] + 3]], 3.5); }
  } else {
    const top = -2 - sm * 2, bot = 5 + open * 27 * (1 + E.round * .2) - sm * 2;
    const shape = () => {
      ctx.beginPath(); ctx.moveTo(lc[0], lc[1]);
      ctx.quadraticCurveTo(0, top + sm * 6, rc[0], rc[1]);
      ctx.bezierCurveTo(rc[0] + 2 - E.round * 8, bot * .7, hw * .5, bot, 0, bot);
      ctx.bezierCurveTo(-hw * .5, bot, lc[0] - 2 + E.round * 8, bot * .7, lc[0], lc[1]);
      ctx.closePath();
    };
    shape(); ctx.fillStyle = '#7a1418'; ctx.fill();
    ctx.save(); shape(); ctx.clip();
    if (E.teeth > .3) { ctx.fillStyle = '#fff'; ctx.fillRect(-hw - 4, top - 10 + sm * 4, wBase + 8, 12 + E.teeth * 2); if (E.teeth > .8 && open < .5) ctx.fillRect(-hw - 4, bot - 10, wBase + 8, 12); }
    ellipse(ctx, 2, bot + 4, hw * .72, Math.max(6, bot * .38)); ctx.fillStyle = '#e8616a'; ctx.fill();
    ctx.restore();
    shape(); ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  }
  ctx.restore();
}
function drawHead(ctx, C, P, E, talk) {
  const hs = C.build.head, g = { w: BASE.headW * C.head.w, h: BASE.headH * C.head.h, jaw: C.head.jaw, chin: (C.head.chin || 0) * 20, fwd: 0 };
  const front = P.back ? 1 : clamp(P.front + (P.headTurn || 0) * .35, 0, 1);
  g.fwd = (1 - front) * 14;
  const w = g.w / 2, h = g.h / 2;
  ctx.save(); ctx.scale(hs, hs);
  // feature anchors (head space)
  const faceX = lerp(22, 0, front) + (P.headTurn || 0) * 10 * (1 - front);
  const eyeY = -h * .02 + (C.eyes.y || 0), sp = 17 * C.eyes.spacing;
  const F = { faceX, eyeY, noseX: faceX + lerp(12, 0, front), noseY: eyeY + 30, mouthX: faceX + lerp(3, 0, front), mouthY: eyeY + 57 + (C.mouth.y || 0) };
  drawHairBack(ctx, C, g, front);
  // ears
  if (P.back || front > .55) { drawEar(ctx, -w + 2, eyeY + 18, C.ears.size, -1, C.skin, C.skinShade); drawEar(ctx, w - 2, eyeY + 18, C.ears.size, 1, C.skin, C.skinShade); }
  else drawEar(ctx, -w * lerp(.62, .9, front) + 2, eyeY + 18, C.ears.size, -1, C.skin, C.skinShade);
  headPath(ctx, g); ctx.fillStyle = C.skin; ctx.fill();
  // cel shade: the back of the head
  ctx.save(); headPath(ctx, g); ctx.clip(); ctx.fillStyle = rgba(C.skinShade, .75);
  ctx.beginPath(); ctx.ellipse(-w * 1.68 + front * 20, h * .1, w * .95, h * 1.4, 0, 0, TAU); ctx.fill();
  if (E.blush > 0) { ctx.fillStyle = `rgba(235,90,90,${.35 * E.blush})`; ellipse(ctx, faceX + 30, eyeY + 42, 16, 9); ctx.fill(); ellipse(ctx, faceX - 30, eyeY + 42, 16, 9); ctx.fill(); }
  if (C.features.freckles && !P.back) { const R = rng(3); ctx.fillStyle = rgba(shade(C.skin, -.35), .7); for (let i = 0; i < 16; i++) { circle(ctx, faceX + (R() - .5) * 70, eyeY + 30 + R() * 16, 1.8); ctx.fill(); } }
  ctx.restore();
  if (!P.back) drawBeard(ctx, C, g, front, F);
  headPath(ctx, g); fillStroke(ctx, null, OL);
  if (P.back) { drawHairFront(ctx, C, g, front, true); ctx.restore(); return; }
  // cheek lines + wrinkles
  ctx.lineCap = 'round';
  if (C.features.cheekLines) { ctx.beginPath(); ctx.moveTo(F.mouthX - 30, F.mouthY - 28); ctx.quadraticCurveTo(F.mouthX - 40, F.mouthY - 12, F.mouthX - 33, F.mouthY + 2); ctx.lineWidth = 2.6; ctx.strokeStyle = rgba(INK, .55); ctx.stroke(); }
  if (C.features.wrinkles) { ctx.strokeStyle = rgba(INK, .4); ctx.lineWidth = 2.2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(faceX - 22, eyeY - 44 - i * 7); ctx.quadraticCurveTo(faceX, eyeY - 48 - i * 7, faceX + 24, eyeY - 44 - i * 7); ctx.stroke(); } }
  drawHairFront(ctx, C, g, front, false);
  // eyes (far first)
  const rx = 18 * C.eyes.size, ry = 22 * C.eyes.size;
  const look = P.look || [C.eyes.look, 0];
  const eFar = [faceX - lerp(sp * .8, sp, front), eyeY], eNear = [faceX + lerp(sp * 1.05, sp, front), eyeY];
  const browY = eyeY - ry * Math.max(1, E.eyeOpen) - 8 - E.browY;
  drawEye(ctx, eFar[0], eFar[1], rx * lerp(.94, 1, front), ry, E, look[0], look[1], -1, C);
  drawEye(ctx, eNear[0], eNear[1], rx, ry, E, look[0], look[1], 1, C);
  const bt = C.brows.thick;
  drawBrow(ctx, eFar[0] - 2, browY + E.browIn * 3, 30, -E.browIn * .55 + (E.browAsym || 0) * .4 - C.brows.tilt, bt, C.brows.color);
  drawBrow(ctx, eNear[0] + 2, browY + E.browIn * 3 - (E.browAsym || 0) * 6, 30, E.browIn * .55 + (E.browAsym || 0) * .2 + C.brows.tilt, bt, C.brows.color);
  if (C.features.glasses) { ctx.lineWidth = 4; ctx.strokeStyle = C.features.glasses; [eFar, eNear].forEach(e => { ctx.beginPath(); ctx.roundRect(e[0] - rx - 4, e[1] - ry * .7, rx * 2 + 8, ry * 1.5, 8); ctx.stroke(); }); strokeLine(ctx, [[eFar[0] + rx + 4, eyeY - 4], [eNear[0] - rx - 4, eyeY - 4]], 4, C.features.glasses); }
  drawNose(ctx, F.noseX, F.noseY, C.nose.size, C.nose.type, front, C.skin);
  drawMouth(ctx, F.mouthX, F.mouthY, E, C, front, talk);
  if (C.beard.style === 'mustache' || C.beard.style === 'full' || C.beard.style === 'short' || C.beard.style === 'goatee') {
    ctx.beginPath(); const mx = F.mouthX, my = F.mouthY; ctx.moveTo(mx - 24, my - 6); ctx.quadraticCurveTo(mx, my - 26, mx + 24, my - 6); ctx.quadraticCurveTo(mx, my - 14, mx - 24, my - 6); fillStroke(ctx, C.beard.color, 3);
  }
  if (C.features.mole) { circle(ctx, F.mouthX + 26, F.mouthY - 18, 2.6); ctx.fillStyle = shade(C.skin, -.5); ctx.fill(); }
  // tears / sweat
  if (E.tears > .05) {
    ctx.save(); ctx.globalAlpha = clamp(E.tears); const tt = (P.time || 0);
    [eFar, eNear].forEach((e, i) => {
      const x0 = e[0] + (i ? 4 : -4), y0 = e[1] + ry * .6;
      ctx.beginPath(); ctx.moveTo(x0 - 4, y0); ctx.quadraticCurveTo(x0 - 7, y0 + 30, x0 - 3 + Math.sin(tt * 4 + i) * 2, y0 + 58); ctx.lineTo(x0 + 5, y0 + 58); ctx.quadraticCurveTo(x0 + 3, y0 + 30, x0 + 4, y0); ctx.closePath(); fillStroke(ctx, '#8fd8ff', 2.5);
      const k = (tt * 1.6 + i * .5) % 1; ctx.globalAlpha = clamp(E.tears) * (1 - k); ellipse(ctx, x0 + 1, y0 + 62 + k * 50, 4, 6); fillStroke(ctx, '#8fd8ff', 2); ctx.globalAlpha = clamp(E.tears);
    });
    ctx.restore();
  }
  if (E.sweat > .05) { ctx.save(); ctx.globalAlpha = clamp(E.sweat); const sx = -w * .6, sy = -h * .45 + ((P.time || 0) * 30 % 30);
    ctx.beginPath(); ctx.moveTo(sx, sy - 14); ctx.quadraticCurveTo(sx + 10, sy, sx, sy + 8); ctx.quadraticCurveTo(sx - 10, sy, sx, sy - 14); fillStroke(ctx, '#9be0ff', 3); ctx.restore(); }
  if (E.vein > .1) { ctx.save(); ctx.globalAlpha = E.vein; const vx = -w * .45, vy = -h * .62; ctx.strokeStyle = '#d0202a'; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78; ctx.beginPath(); ctx.arc(vx + Math.cos(a) * 9, vy + Math.sin(a) * 9, 6, a + 2.1, a + 4.2); ctx.stroke(); } ctx.restore(); }
  ctx.restore();
}

// ---------- hands ----------
function drawHand(ctx, p, ang, shape, skin, glove, side) {
  const col = glove || skin, r = glove ? 16 : 13;
  ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-ang); // +y along the forearm
  const finger = (x, y, a, len, wd = 8) => { const ex = x + Math.sin(a) * len, ey = y + Math.cos(a) * len; strokeLine(ctx, [[x, y], [ex, ey]], wd + OL * 1.6, INK); strokeLine(ctx, [[x, y], [ex, ey]], wd, col); };
  if (shape === 'open' || shape === 'wave') {
    const spread = shape === 'wave' ? .32 : .16;
    for (let i = 0; i < 4; i++) finger(-7 + i * 5, 10, (i - 1.5) * spread, 21 + (i === 1 || i === 2 ? 4 : 0), 9);
    finger(-10, 6, -1.0, 12);
    ellipse(ctx, 0, 6, r * .95, r * .85); fillStroke(ctx, col, OL * .8);
    ellipse(ctx, 0, 6, r * .95 - 2.5, r * .85 - 2.5); ctx.fillStyle = col; ctx.fill();
  } else if (shape === 'point') {
    finger(2, 10, 0, 26, 8);
    circle(ctx, 0, 6, r); fillStroke(ctx, col, OL * .8);
    strokeLine(ctx, [[-6, 2], [-2, 12]], 3, rgba(INK, .6));
  } else if (shape === 'thumb') {
    circle(ctx, 0, 8, r); fillStroke(ctx, col, OL * .8);
    finger(-8, 2, -2.6, 16, 8);
  } else if (shape === 'hold') {
    circle(ctx, 0, 8, r); fillStroke(ctx, col, OL * .8);
    strokeLine(ctx, [[-r * .7, 8], [r * .7, 8]], 3, rgba(INK, .6));
  } else { // fist
    circle(ctx, 0, 8, r * 1.02); fillStroke(ctx, col, OL * .8);
    ctx.lineWidth = 2.5; ctx.strokeStyle = rgba(INK, .6); ctx.beginPath(); ctx.moveTo(-r * .6, 12); ctx.lineTo(r * .6, 12); ctx.moveTo(-r * .2, 12); ctx.lineTo(-r * .2, 18); ctx.moveTo(r * .25, 12); ctx.lineTo(r * .25, 18); ctx.stroke();
  }
  ctx.restore();
}

// ---------- body ----------
function drawBoot(ctx, ank, ang, col, stripe, outfitType, shoes) {
  ctx.save(); ctx.translate(ank[0], ank[1]); ctx.rotate(ang);
  const isShoe = outfitType !== 'kit' && outfitType !== 'keeper';
  const c = isShoe ? shoes : col;
  ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(10, -14); ctx.quadraticCurveTo(28, -10, 44, 0); ctx.quadraticCurveTo(50, 8, 44, 12); ctx.lineTo(-14, 12); ctx.quadraticCurveTo(-20, 0, -14, -14); ctx.closePath();
  fillStroke(ctx, c, OL);
  if (!isShoe) { strokeLine(ctx, [[2, -8], [16, 6]], 4, stripe); strokeLine(ctx, [[10, -9], [24, 4]], 4, stripe); ctx.fillStyle = INK; for (let i = 0; i < 3; i++) ctx.fillRect(-8 + i * 18, 12, 6, 5); }
  else { strokeLine(ctx, [[-14, 8], [44, 8]], 3, shade(c, .25)); }
  ctx.restore();
}
function legGeom(hip, legPose, L) { return limb(hip[0], hip[1], legPose[0], -legPose[1], L.thigh, L.shin); }
function drawLeg(ctx, g, C, O, isNear, ink) {
  const lw = BASE.legW * C.build.limbs, type = O.type;
  const pts = [g.o, g.e, g.h];
  const footAng = clamp(g.a * .35, -.5, .7) * -1 + (g.footRot || 0);
  if (type === 'kit' || type === 'keeper') {
    tube(ctx, pts, lw, C.skin, OL);
    const sockTop = along(g.e, g.h, .18);
    tube(ctx, [sockTop, g.h], lw + 3, O.socks, OL);
    strokeLine(ctx, [along(g.e, g.h, .2), along(g.e, g.h, .3)], lw + 3, O.sockTrim, 'butt');
    if (O.shinPads !== false) { /* socks over pads: slight bulge */ }
  } else {
    const pc = type === 'tracksuit' ? O.trousers || '#1d2333' : O.trousers;
    tube(ctx, pts, lw + 14, pc, OL);
    if (type === 'tracksuit') strokeLine(ctx, [along(g.o, g.e, .1), g.e, along(g.e, g.h, .9)], 4, O.stripe);
  }
  drawBoot(ctx, g.h, footAng, O.boots, O.bootStripe, type, O.shoes);
  if (!isNear) { ctx.save(); ctx.globalAlpha = .12; strokeLine(ctx, pts, lw + 10, '#000'); ctx.restore(); }
}
function torsoPath(ctx, cx, shY, hemY, sw, ww, front, coat) {
  const nw = sw * .42;
  ctx.beginPath();
  ctx.moveTo(cx - nw, shY - 8);
  ctx.quadraticCurveTo(cx - sw - 4, shY - 6, cx - sw, shY + 16);
  ctx.bezierCurveTo(cx - sw + 2, shY + 70, cx - ww - 2, hemY - 50, cx - ww - (coat ? 10 : 2), hemY);
  ctx.lineTo(cx + ww + (coat ? 10 : 2), hemY);
  ctx.bezierCurveTo(cx + ww + 6 * (1 - front), hemY - 50, cx + sw + 4 * (1 - front), shY + 70, cx + sw, shY + 16);
  ctx.quadraticCurveTo(cx + sw + 4, shY - 6, cx + nw, shY - 8);
  ctx.quadraticCurveTo(cx, shY + 4, cx - nw, shY - 8);
  ctx.closePath();
}
function drawTorso(ctx, C, O, P, geo) {
  const { cx, shY, hemY, sw, ww, front } = geo, type = O.type, coat = type === 'coat';
  const shirtCol = type === 'suit' || type === 'coat' ? O.jacket : type === 'casual' ? O.top : type === 'tracksuit' ? O.top : O.shirt;
  const tp = () => torsoPath(ctx, cx, shY, coat ? hemY + 120 : hemY, sw, ww, front, coat);
  tp(); ctx.fillStyle = shirtCol; ctx.fill();
  ctx.save(); tp(); ctx.clip();
  if (type === 'kit' || type === 'keeper') {
    ctx.fillStyle = O.shirt2;
    const p = O.pattern, x0 = cx - sw - 10, x1 = cx + sw + 10;
    if (p === 'stripes') for (let x = x0 + 6; x < x1; x += 30) ctx.fillRect(x, shY - 20, 14, hemY - shY + 40);
    else if (p === 'thinstripes') for (let x = x0; x < x1; x += 16) ctx.fillRect(x, shY - 20, 5, hemY - shY + 40);
    else if (p === 'hoops') for (let y = shY; y < hemY; y += 34) ctx.fillRect(x0, y, x1 - x0, 16);
    else if (p === 'halves') ctx.fillRect(cx, shY - 20, sw + 20, hemY - shY + 40);
    else if (p === 'sash') { ctx.beginPath(); ctx.moveTo(cx - sw, shY); ctx.lineTo(cx - sw + 34, shY); ctx.lineTo(cx + sw + 6, hemY - 30); ctx.lineTo(cx + sw + 6, hemY + 10); ctx.closePath(); ctx.fill(); }
    else if (p === 'band') ctx.fillRect(x0, shY + 50, x1 - x0, 30);
    else if (p === 'shoulders') { ctx.fillRect(x0, shY - 20, x1 - x0, 34); }
  } else if (type === 'suit' || type === 'coat') {
    // shirt + tie + lapels
    ctx.beginPath(); ctx.moveTo(cx - 20, shY - 6); ctx.lineTo(cx + 22, shY - 6); ctx.lineTo(cx + 4 * (1 - front), shY + 70); ctx.closePath(); ctx.fillStyle = O.shirtUnder; ctx.fill();
    if (O.tie) { ctx.beginPath(); ctx.moveTo(cx - 5, shY); ctx.lineTo(cx + 7, shY); ctx.lineTo(cx + 9, shY + 56); ctx.lineTo(cx + 1, shY + 66); ctx.lineTo(cx - 7, shY + 56); ctx.closePath(); fillStroke(ctx, O.tie, 3); }
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(cx - 22, shY - 6); ctx.lineTo(cx - 4, shY + 80); ctx.lineTo(cx - 4, hemY + (coat ? 120 : 0)); ctx.moveTo(cx + 24, shY - 6); ctx.lineTo(cx + 4, shY + 80); ctx.stroke();
    if (coat && O.scarf) { ctx.fillStyle = O.scarf; ctx.fillRect(cx - 26, shY - 8, 52, 22); ctx.fillRect(cx + 4, shY + 8, 18, 90); }
  } else if (type === 'tracksuit') {
    strokeLine(ctx, [[cx + 4, shY], [cx + 4, hemY]], 3, INK); ctx.fillStyle = O.stripe; ctx.fillRect(cx - sw, shY + 6, 10, hemY - shY);
  }
  ctx.fillStyle = 'rgba(30,10,30,.16)'; ctx.fillRect(cx - sw - 10, shY - 20, (sw + 10) * .55, hemY - shY + 200);
  ctx.restore();
  tp(); fillStroke(ctx, null, OL);
  // collar
  if (type === 'kit' || type === 'keeper' || type === 'casual') {
    ctx.beginPath(); ctx.moveTo(cx - sw * .42, shY - 8); ctx.quadraticCurveTo(cx, shY + (O.collar === 'v' ? 30 : 12), cx + sw * .42, shY - 8);
    ctx.lineWidth = 7; ctx.strokeStyle = type === 'casual' ? shade(O.top, -.2) : O.trim; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  }
  if ((type === 'kit' || type === 'keeper') && !P.back) {
    // badge (generic shield) on the near chest, number on the far chest
    const bx = cx + sw * lerp(.38, .45, front), by = shY + 42;
    if (O.badge !== false) {
      ctx.beginPath(); ctx.moveTo(bx - 9, by - 10); ctx.lineTo(bx + 9, by - 10); ctx.lineTo(bx + 9, by + 2); ctx.quadraticCurveTo(bx, by + 14, bx, by + 14); ctx.quadraticCurveTo(bx - 9, by + 6, bx - 9, by + 2); ctx.closePath();
      fillStroke(ctx, (O.badge && O.badge.fill) || '#f2c94c', 2.5);
    }
    if (O.number != null && O.showChestNumber !== false) {
      ctx.save(); ctx.translate(cx - sw * .38, by + 2); ctx.scale(P.dir, 1); text(ctx, String(O.number), 0, 0, 22, O.numberColor, INK, 0, 'Anton'); ctx.restore();
    }
  }
  if ((type === 'kit' || type === 'keeper') && P.back) {
    ctx.save(); ctx.translate(cx, shY + 100); ctx.scale(P.dir, 1);
    if (O.shirtName) text(ctx, O.shirtName.toUpperCase(), 0, -52, 22, O.numberColor, INK, 4, 'Anton');
    if (O.number != null) text(ctx, String(O.number), 0, 6, 70, O.numberColor, INK, 5, 'Anton');
    ctx.restore();
  }
  if (C.accessories.includes('medal')) { ctx.lineWidth = 4; ctx.strokeStyle = '#c8202a'; ctx.beginPath(); ctx.moveTo(cx - sw * .4, shY - 6); ctx.lineTo(cx, shY + 60); ctx.lineTo(cx + sw * .4, shY - 6); ctx.stroke(); circle(ctx, cx, shY + 70, 13); fillStroke(ctx, '#f0c43c', 3.5); }
  if (C.accessories.includes('lanyard')) { ctx.lineWidth = 3; ctx.strokeStyle = '#c8202a'; ctx.beginPath(); ctx.moveTo(cx - sw * .4, shY - 6); ctx.lineTo(cx - 6, shY + 100); ctx.lineTo(cx + sw * .4, shY - 6); ctx.stroke(); rrect(ctx, cx - 22, shY + 96, 34, 44, 4); fillStroke(ctx, '#e9eef5', 3); ctx.fillStyle = '#3f74c8'; ctx.fillRect(cx - 18, shY + 118, 26, 16); }
  if (C.accessories.includes('armband')) { /* drawn with the far arm */ }
}
function drawShorts(ctx, C, O, gN, gF, geo) {
  const type = O.type; if (type !== 'kit' && type !== 'keeper') return;
  const lw = BASE.legW * C.build.limbs + 26;
  const a = [gF.o, along(gF.o, gF.e, .42)], b = [gN.o, along(gN.o, gN.e, .42)];
  const waist = [[geo.cx - geo.ww + 6, geo.hipY - 14], [geo.cx + geo.ww - 6, geo.hipY - 14]];
  strokeLine(ctx, a, lw + OL * 2, INK, 'butt'); strokeLine(ctx, b, lw + OL * 2, INK, 'butt'); strokeLine(ctx, waist, 36 + OL * 2, INK);
  strokeLine(ctx, a, lw, O.shorts, 'butt'); strokeLine(ctx, b, lw, O.shorts, 'butt'); strokeLine(ctx, waist, 36, O.shorts);
  // hem lines (shading)
  strokeLine(ctx, [along(gF.o, gF.e, .2), along(gF.o, gF.e, .42)], lw * .4, 'rgba(0,0,0,.13)', 'butt');
}
function drawArm(ctx, g, C, O, P, isNear, hand) {
  const lw = BASE.armW * C.build.limbs, type = O.type;
  const pts = [g.o, g.e, g.h];
  const long = O.longSleeves || type === 'suit' || type === 'coat' || type === 'tracksuit' || type === 'keeper';
  const sleeveCol = type === 'suit' || type === 'coat' ? O.jacket : type === 'casual' ? O.top : type === 'tracksuit' ? O.top : O.sleeve;
  if (long) { tube(ctx, pts, lw + 10, sleeveCol, OL); }
  else {
    tube(ctx, pts, lw, C.skin, OL);
    const s1 = along(g.o, g.e, .6);
    strokeLine(ctx, [g.o, s1], lw + 14 + OL * 2, INK, 'butt'); strokeLine(ctx, [g.o, s1], lw + 14, sleeveCol, 'butt');
    if (type === 'kit') strokeLine(ctx, [along(g.o, g.e, .52), s1], lw + 14, O.trim, 'butt');
    circle(ctx, g.o[0], g.o[1], (lw + 14) / 2); ctx.fillStyle = sleeveCol; ctx.fill();
  }
  if (!isNear && C.accessories.includes('armband')) strokeLine(ctx, [along(g.o, g.e, .35), along(g.o, g.e, .5)], lw + 16, '#f2c94c', 'butt');
  const glove = type === 'keeper' ? O.gloves : null;
  drawHand(ctx, g.h, g.a, hand || 'fist', C.skin, glove, isNear ? 1 : -1);
  if (!isNear) { ctx.save(); ctx.globalAlpha = .1; strokeLine(ctx, pts, lw + 12, '#000'); ctx.restore(); }
}

// ---------- the whole character ----------
// P (pose): x,y (ground point), s (px per unit), dir (+1 faces right), front 0..1, back bool,
//   lean, bob, drop, squash, headTilt, headTurn, look [x,y], armN/armF [a,b], legN/legF [a,k], handN/handF,
//   footRotN/F, holdN/holdF (prop callbacks), alpha, time
// E (face): see expressions.js;  talk: 0..1 extra mouth opening
function draw(ctx, C, P, E, talk = 0, teams) {
  const O = C._outfit || (C._outfit = resolveOutfit(C, teams));
  const hgt = C.build.height, bw = C.build.width, L = { thigh: BASE.thigh * hgt, shin: BASE.shin * hgt, upper: BASE.upper * hgt, fore: BASE.fore * hgt };
  const front = P.back ? 1 : clamp(P.front || 0, 0, 1);
  const drop = P.drop || 0;
  const hipY = BASE.hipY * hgt + drop + (P.bob || 0), shY = BASE.shY * hgt + drop + (P.bob || 0);
  const sw = lerp(49, 57, front) * bw, ww = lerp(41, 45, front) * bw, cx = lerp(-3, 0, front);
  const hemY = hipY + 14;
  const geo = { cx, shY, hemY, sw, ww, front, hipY };
  const anchors = {};
  ctx.save();
  ctx.translate(P.x, P.y);
  if (P.alpha != null) ctx.globalAlpha = P.alpha;
  // contact shadow
  if (P.shadow !== false) { const air = clamp(-(P.air || 0) / 200, 0, .7); ellipse(ctx, 0, 0, 95 * P.s * (1 - air * .5), 16 * P.s * (1 - air * .5)); ctx.fillStyle = `rgba(20,10,20,${.22 * (1 - air)})`; ctx.fill(); }
  ctx.translate(0, (P.air || 0) * P.s);
  ctx.scale(P.s * P.dir, P.s * (P.squash || 1));
  ctx.rotate(P.rot || 0);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const hipN = [cx + lerp(10, 22, front) * bw, hipY], hipF = [cx - lerp(14, 22, front) * bw, hipY];
  const gN = legGeom(hipN, P.legN || [0, 0], L), gF = legGeom(hipF, P.legF || [0, 0], L);
  gN.footRot = P.footRotN || 0; gF.footRot = P.footRotF || 0;
  // upper body rotates around the hip by lean
  const upper = (fn) => { ctx.save(); ctx.translate(cx, hipY); ctx.rotate(P.lean || 0); ctx.translate(-cx, -hipY); fn(); ctx.restore(); };
  const shN = [cx + lerp(30, sw - 4, front), shY + 14], shF = [cx - lerp(28, sw - 4, front), shY + 14];
  const aN = limb(shN[0], shN[1], (P.armN || [.15, -.1])[0], (P.armN || [.15, -.1])[1], L.upper, L.fore);
  const aF = limb(shF[0], shF[1], (P.armF || [-.1, -.1])[0], (P.armF || [-.1, -.1])[1], L.upper, L.fore);
  const backView = !!P.back;
  // far arm (behind the body)
  upper(() => { if (P.holdF && P.holdF.behind) P.holdF.draw(ctx, aF.h, aF.a); drawArm(ctx, aF, C, O, P, backView, P.handF); if (P.holdF && !P.holdF.behind) P.holdF.draw(ctx, aF.h, aF.a); });
  // legs
  drawLeg(ctx, backView ? gN : gF, C, O, backView, true); drawLeg(ctx, backView ? gF : gN, C, O, !backView, true);
  if (O.type === 'kit' || O.type === 'keeper') drawShorts(ctx, C, O, gN, gF, geo);
  else { strokeLine(ctx, [[cx - ww + 8, hipY - 8], [cx + ww - 8, hipY - 8]], 34 + OL * 2, INK); strokeLine(ctx, [[cx - ww + 8, hipY - 8], [cx + ww - 8, hipY - 8]], 34, O.type === 'tracksuit' ? O.trousers || '#1d2333' : O.trousers); }
  upper(() => {
    // neck
    const headPivot = [cx + lerp(6, 0, front), BASE.neckY * hgt + drop + (P.bob || 0)];
    tube(ctx, [[cx, shY + 6], headPivot], 30, C.skin, OL);
    drawTorso(ctx, C, O, P, geo);
    // head
    ctx.save();
    const hs = C.build.head, hh = BASE.headH * C.head.h * hs;
    ctx.translate(headPivot[0], headPivot[1]); ctx.rotate(P.headTilt || 0); ctx.translate(0, -hh * .44 + (P.headNod || 0));
    const m = ctx.getTransform(); anchors.head = [m.e, m.f];
    drawHead(ctx, C, P, E, talk);
    if (P.hat) P.hat(ctx, BASE.headW * C.head.w * hs, hh);
    ctx.restore();
    // near arm
    if (P.holdN && P.holdN.behind) P.holdN.draw(ctx, aN.h, aN.a);
    drawArm(ctx, aN, C, O, P, !backView, P.handN);
    if (P.holdN && !P.holdN.behind) P.holdN.draw(ctx, aN.h, aN.a);
    const t = ctx.getTransform();
    const tp = (p) => [t.a * p[0] + t.c * p[1] + t.e, t.b * p[0] + t.d * p[1] + t.f];
    anchors.handN = tp(aN.h); anchors.handF = tp(aF.h);
  });
  const t = ctx.getTransform(); const tp = (p) => [t.a * p[0] + t.c * p[1] + t.e, t.b * p[0] + t.d * p[1] + t.f];
  anchors.footN = tp(gN.h); anchors.footF = tp(gF.h);
  ctx.restore();
  return anchors;
}
FCS.Character = { normalize, resolveOutfit, draw, BASE, SKIN, HAIR, headPath };
})();
