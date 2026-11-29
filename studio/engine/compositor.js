// Football Cartoon Studio — compositor: scene cache, transitions, colour grade, captions, validation.
// Page API used by tools/render.cjs:  FCS.boot(story) -> {errors}, FCS.renderFrame(sceneIndex, frame), FCS.grab(q), FCS.probe(i, t)
'use strict';
(function () {
const W = 1920, H = 1080, FPS = 30;
const canvas = document.getElementById('c'); canvas.width = W; canvas.height = H;
const out = canvas.getContext('2d');
const bufA = makeCanvas(W, H), bufB = makeCanvas(W, H), ctxA = bufA.getContext('2d'), ctxB = bufB.getContext('2d');
const cache = new Map();
let STORY = null;
const grains = []; for (let k = 0; k < 4; k++) { const g = makeCanvas(256, 256), gc = g.getContext('2d'), id = gc.createImageData(256, 256), R = rng(k + 11); for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (R() - .5) * 110; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } gc.putImageData(id, 0, 0); grains.push(g); }

function boot(story) {
  STORY = story; cache.clear();
  story.config = Object.assign({ charScale: .95, dof: 1, handheld: 4, grain: .05, vignette: .3, flares: true, captions: false, watermark: '' }, story.config || {});
  story.teams = story.teams || {};
  story._chars = {};
  Object.entries(story.characters || {}).forEach(([id, c]) => {
    const mk = (cfg, key) => { const C = FCS.Character.normalize(Object.assign({}, cfg, { id: key })); C._outfit = FCS.Character.resolveOutfit(C, story.teams); story._chars[key] = C; };
    mk(c, id);
    Object.entries(c.variants || {}).forEach(([v, over]) => mk(deepMerge(c, over), `${id}@${v}`));
  });
  return { errors: validate(story), scenes: story.scenes.length };
}
function deepMerge(a, b) { const o = Array.isArray(a) ? a.slice() : Object.assign({}, a); Object.entries(b || {}).forEach(([k, v]) => { o[k] = v && typeof v === 'object' && !Array.isArray(v) && a && typeof a[k] === 'object' && !Array.isArray(a[k]) ? deepMerge(a[k], v) : v; }); delete o.variants; return o; }
// the character an actor spec asks for: base id, optional variant ("leo@kid") and per-scene outfit override
function charFor(story, spec) {
  const cid = spec.variant ? `${spec.id}@${spec.variant}` : spec.id; let C = story._chars[cid]; if (!C || !spec.outfit) return C;
  const k = cid + '|' + JSON.stringify(spec.outfit); if (story._chars[k]) return story._chars[k];
  const raw = deepMerge(story.characters[spec.id] || {}, spec.variant ? ((story.characters[spec.id] || {}).variants || {})[spec.variant] : {});
  raw.outfit = Object.assign({}, raw.outfit, spec.outfit); const D = FCS.Character.normalize(Object.assign({}, raw, { id: k })); D._outfit = FCS.Character.resolveOutfit(D, story.teams); return (story._chars[k] = D);
}
FCS.charFor = charFor;
function prep(i) {
  if (cache.has(i)) return cache.get(i);
  const sc = STORY.scenes[i]; sc.index = i;
  const p = FCS.Director.prepare(sc, STORY);
  cache.set(i, p); if (cache.size > 3) cache.delete(cache.keys().next().value);
  return p;
}
// ---------- grade ----------
const LIGHT = {
  day: { tint: null }, indoor: { mul: ['#ffe9c8', .12] }, warm: { mul: ['#ffd9a8', .16] }, night: { mul: ['#7d86c0', .32], vig: .45 },
  sunset: { over: ['#ff8a3a', .2], vig: .35 }, dramatic: { mul: ['#6a6b85', .45], vig: .7 }, cold: { mul: ['#9cc2ff', .2] },
  golden: { over: ['#ffcf5a', .18] }, flashback: { sepia: .75, vig: .65, grain: .12 }, tense: { mul: ['#7a6f8f', .22], vig: .6 }, dream: { over: ['#ffffff', .12], vig: .4 },
};
function grade(ctx, sc, t, f) {
  const cfg = STORY.config, L = LIGHT[sc.lighting] || LIGHT.day;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (L.sepia) { ctx.globalCompositeOperation = 'color'; ctx.fillStyle = `rgba(150,110,60,${L.sepia})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  if (L.mul) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba(L.mul[0], 1); ctx.globalAlpha = L.mul[1]; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (L.over) { ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = rgba(L.over[0], L.over[1] * 2); ctx.fillRect(0, 0, W, H); }
  ctx.globalCompositeOperation = 'source-over';
  // lens flares like the reference frames (soft discs near the top)
  if (cfg.flares && (sc.flares || (sc.flares == null && ['stadium', 'pitch', 'stage', 'desk'].includes(sc.location)))) {
    for (let i = 0; i < 2; i++) { const x = (i * 613 + Math.sin(t * .2 + i) * 30 + 300) % W, y = 40 + i * 110 + Math.cos(t * .3 + i) * 8, r = 60 + i * 30; const g = ctx.createRadialGradient(x, y, r * .6, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.03)'); g.addColorStop(.85, 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  }
  const vig = (L.vig != null ? L.vig : cfg.vignette); if (vig > 0) { const g = ctx.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(8,4,16,${vig})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  const gr = L.grain != null ? L.grain : cfg.grain; if (gr > 0) { ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = gr; ctx.fillStyle = ctx.createPattern(grains[f % 4], 'repeat'); ctx.translate((f * 37) % 256, (f * 91) % 256); ctx.fillRect(-256, -256, W + 512, H + 512); }
  ctx.restore();
}
// ---------- captions (optional burn-in; YouTube gets the .srt instead) ----------
function drawCaptions(ctx, sc, t) {
  if (!STORY.config.captions || !sc.words) return;
  const ws = sc.words; let i = ws.findIndex(w => t >= w.s && t < w.e + .25); if (i < 0) return;
  const start = Math.floor(i / 6) * 6, line = ws.slice(start, start + 6).map(w => w.w).join(' ');
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const s = fitText(ctx, line, W - 360, 52, 'Poppins', 700); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.font = `700 ${s}px Poppins`; const w = ctx.measureText(line).width; rrect(ctx, W / 2 - w / 2 - 24, H - 140, w + 48, s + 34, 12); ctx.fill(); text(ctx, line, W / 2, H - 140 + (s + 34) / 2, s, '#fff', null, 0, 'Poppins', 700); ctx.restore();
}
function renderSceneTo(ctx, i, t, f) {
  const p = prep(i), sc = STORY.scenes[i];
  FCS.Director.drawWorld(ctx, p, t);
  FCS.Director.drawFX(ctx, p, t);
  grade(ctx, sc, t, f);
  FCS.Director.drawOverlays(ctx, p, t);
  drawCaptions(ctx, sc, t);
  if (STORY.config.watermark) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = .8; text(ctx, STORY.config.watermark, W - 36, H - 30, 30, '#fff', FCS.INK, 5, 'Anton', 400, 'right', 'bottom'); ctx.restore(); }
}
// ---------- transitions (all inside the incoming scene's first frames) ----------
const TR = { cut: 0, whip: .36, dissolve: .5, fade: .8, zoom: .45, wipe: .5, flash: .3, iris: .7 };
function transitionOf(sc) { const tr = typeof sc.transition === 'object' && sc.transition ? sc.transition : { type: sc.transition || 'cut' }; return { type: tr.type || 'cut', dur: tr.dur != null ? tr.dur : (TR[tr.type || 'cut'] || 0) }; }
function blurBlit(src, dx, blur, alpha = 1) { const n = blur > 2 ? 9 : 1; out.save(); out.setTransform(1, 0, 0, 1, 0, 0); for (let k = 0; k < n; k++) { const off = n > 1 ? (k / (n - 1) - .5) * blur : 0; out.globalAlpha = alpha / (n > 1 ? (k + 1) * .5 + .5 : 1); out.drawImage(src, dx + off, 0); } out.restore(); }
function renderFrame(i, f) {
  const sc = STORY.scenes[i], t = f / FPS;
  const tr = transitionOf(sc);
  if (i === 0 || tr.dur <= 0 || t >= tr.dur || tr.type === 'cut') { renderSceneTo(out, i, t, f); return; }
  const prev = STORY.scenes[i - 1], k = t / tr.dur;
  renderSceneTo(ctxA, i, t, f);
  renderSceneTo(ctxB, i - 1, prev.dur + t, f);
  out.save(); out.setTransform(1, 0, 0, 1, 0, 0); out.fillStyle = '#000'; out.fillRect(0, 0, W, H);
  if (tr.type === 'whip') { const e = EASE.inOut(k); blurBlit(bufB, -e * W, 300 * Math.sin(k * Math.PI)); blurBlit(bufA, (1 - e) * W, 300 * Math.sin(k * Math.PI)); }
  else if (tr.type === 'dissolve') { out.drawImage(bufB, 0, 0); out.globalAlpha = smooth(k); out.drawImage(bufA, 0, 0); }
  else if (tr.type === 'fade') { if (k < .5) { out.drawImage(bufB, 0, 0); out.fillStyle = `rgba(0,0,0,${smooth(k * 2)})`; out.fillRect(0, 0, W, H); } else { out.drawImage(bufA, 0, 0); out.fillStyle = `rgba(0,0,0,${1 - smooth((k - .5) * 2)})`; out.fillRect(0, 0, W, H); } }
  else if (tr.type === 'zoom') { const e = EASE.in(k); out.save(); out.translate(W / 2, H / 2); out.scale(1 + e * .8, 1 + e * .8); out.globalAlpha = 1 - smooth(k); out.drawImage(bufB, -W / 2, -H / 2); out.restore(); out.save(); out.translate(W / 2, H / 2); const s2 = .82 + .18 * EASE.out(k); out.scale(s2, s2); out.globalAlpha = smooth(k); out.drawImage(bufA, -W / 2, -H / 2); out.restore(); }
  else if (tr.type === 'wipe') { out.drawImage(bufB, 0, 0); const x = EASE.inOut(k) * (W + 600) - 300; out.save(); out.beginPath(); out.moveTo(-10, 0); out.lineTo(x + 300, 0); out.lineTo(x - 300, H); out.lineTo(-10, H); out.closePath(); out.clip(); out.drawImage(bufA, 0, 0); out.restore(); strokeLine(out, [[x + 300, 0], [x - 300, H]], 26, '#ffffff'); strokeLine(out, [[x + 300 + 22, 0], [x - 300 + 22, H]], 10, FCS.INK); }
  else if (tr.type === 'flash') { out.drawImage(k < .5 ? bufB : bufA, 0, 0); out.fillStyle = `rgba(255,255,255,${1 - Math.abs(k - .5) * 2})`; out.fillRect(0, 0, W, H); }
  else if (tr.type === 'iris') { if (k < .5) { out.drawImage(bufB, 0, 0); const r = (1 - k * 2) * 1200; out.fillStyle = '#000'; out.beginPath(); out.rect(0, 0, W, H); out.arc(W / 2, H / 2, Math.max(1, r), 0, TAU, true); out.fill(); } else { out.drawImage(bufA, 0, 0); const r = (k - .5) * 2 * 1200; out.fillStyle = '#000'; out.beginPath(); out.rect(0, 0, W, H); out.arc(W / 2, H / 2, Math.max(1, r), 0, TAU, true); out.fill(); } }
  else out.drawImage(bufA, 0, 0);
  out.restore();
}
// ---------- validation: everything a scene names must exist ----------
function validate(story) {
  const errs = []; const chars = story._chars || {};
  const A = FCS.Actions.A, P = FCS.Props.P, ENV = FCS.ENV;
  (story.scenes || []).forEach((sc, i) => {
    const id = sc.id || `#${i}`; const e = (m) => errs.push(`${id}: ${m}`);
    if (!(sc.dur > 0)) e(`duration must be > 0 (got ${sc.dur})`);
    if (!ENV[sc.location]) e(`unknown location "${sc.location}" (known: ${Object.keys(ENV).join(', ')})`);
    if (sc.lighting && !LIGHT[sc.lighting]) e(`unknown lighting "${sc.lighting}" (known: ${Object.keys(LIGHT).join(', ')})`);
    const keys = new Set();
    (sc.actors || []).forEach(a => {
      if (!charFor(story, a)) e(`actor "${a.id}"${a.variant ? ' variant "' + a.variant + '"' : ''} is not in the character library`); keys.add(a.as || a.id);
      const acts = [a.action && (typeof a.action === 'object' ? a.action.do : a.action)].concat((a.actions || []).map(x => x.do)).filter(Boolean);
      acts.forEach(n => { if (!A[n]) e(`actor "${a.id}": unknown action "${n}"`); });
      [a.expr].concat((a.exprs || []).map(x => x.expr)).filter(Boolean).forEach(n => { if (typeof n === 'string' && !FCS.Expr.has(n)) e(`actor "${a.id}": unknown expression "${n}"`); });
      const h = a.hold ? (typeof a.hold === 'string' ? [a.hold] : Object.values(a.hold)) : []; h.forEach(x => { const t = typeof x === 'string' ? x : x.type; if (!P[t]) e(`actor "${a.id}": unknown held prop "${t}"`); });
    });
    (sc.props || []).forEach(p => { if (!P[p.type]) e(`unknown prop "${p.type}"`); (p.picture && p.picture.actors || []).forEach(a => { if (!charFor(story, a)) e(`picture actor "${a.id}" is not in the character library`); }); });
    (sc.fx || []).forEach(f => { if (!FCS.FX[f.type]) e(`unknown fx "${f.type}"`); if (f.target && !keys.has(f.target)) e(`fx "${f.type}" targets "${f.target}", who is not in the scene`); });
    (sc.overlays || []).forEach(o => { if (!FCS.OV[o.type]) e(`unknown overlay "${o.type}"`); });
    const cam = sc.camera || {}; (cam.keys || [cam]).forEach(k => { if (k.shot && !FCS.Camera.SHOTS[k.shot]) e(`unknown camera shot "${k.shot}"`); if (k.move && !FCS.Camera.MOVES[k.move]) e(`unknown camera move "${k.move}"`); const f = k.focus ? [].concat(k.focus) : []; f.forEach(x => { if (!keys.has(x)) e(`camera focus "${x}" is not in the scene`); }); });
    const tr = transitionOf(sc); if (!(tr.type in TR)) e(`unknown transition "${tr.type}"`);
  });
  return errs;
}
FCS.boot = boot; FCS.renderFrame = renderFrame; FCS.validate = validate; FCS.LIGHT = LIGHT; FCS.TRANSITIONS = TR;
FCS.grab = (q = .92) => canvas.toDataURL('image/jpeg', q);
FCS.probe = (i, t) => { renderFrame(i, Math.round(t * FPS)); return FCS.Director.probe(prep(i), t); };
FCS.catalog = () => ({ locations: Object.keys(FCS.ENV), actions: FCS.Actions.names, expressions: FCS.Expr.names, props: FCS.Props.names, fx: FCS.FXNames, overlays: FCS.OVNames, shots: FCS.Camera.names, moves: FCS.Camera.moves, lighting: Object.keys(LIGHT), transitions: Object.keys(TR) });
window.FCS_READY = true;
})();
