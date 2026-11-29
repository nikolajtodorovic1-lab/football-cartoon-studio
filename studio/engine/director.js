// Football Cartoon Studio — the director: turns one scene spec (JSON) into a drawable, time-addressable scene.
// prepare() resolves actors, movement, facing, speech, props, camera keys and pre-renders the background layers;
// drawWorld() paints the scene at any time t (deterministic: the same t always gives the same frame).
'use strict';
(function () {
const W = 1920, H = 1080;
const Cam = FCS.Camera, A = FCS.Actions;
const num = (v, d = 0) => (typeof v === 'number' && isFinite(v) ? v : d);

function timeOf(v, scene, d = 0) { // numbers are seconds; tolerate a few string forms if the timeline step was skipped
  if (typeof v === 'number') return v; if (v == null) return d; const s = String(v).trim();
  if (s.endsWith('%')) return scene.dur * parseFloat(s) / 100;
  if (s.startsWith('end')) return scene.dur + (parseFloat(s.slice(3)) || 0);
  const w = s.match(/^w(?:ord)?:([^#+\-]+)(?:#(\d+))?([+-][\d.]+)?$/);
  if (w && scene.words) { const tgt = w[1].toLowerCase().replace(/[^a-z0-9]/g, ''); let n = +(w[2] || 1); const hit = scene.words.find(x => x.w.toLowerCase().replace(/[^a-z0-9]/g, '') === tgt && --n === 0); if (hit) return hit.s + (parseFloat(w[3]) || 0); }
  const f = parseFloat(s); return isFinite(f) ? f : d;
}
function syllables(w) { const m = w.toLowerCase().replace(/[^a-z]/g, '').match(/[aeiouy]+/g); return Math.max(1, m ? m.length : 1); }

function prepare(scene, story) {
  const cfg = story.config || {};
  const env = FCS.ENV[scene.location] || FCS.ENV.flat;
  const envOpts = Object.assign({}, scene.env || {}); if (scene.time && !envOpts.time) envOpts.time = scene.time;
  const ground = Object.assign({}, env.ground, scene.ground || {});
  const charScale = num(cfg.charScale, .95) * num(scene.charScale, 1);
  const prep = { scene, env, envOpts, ground, charScale, actors: [], props: [], fx: [], overlays: [], dur: scene.dur, story };
  const gy = z => lerp(ground.y0, ground.y1, z), gs = z => lerp(ground.s0, ground.s1, z) * charScale;
  prep.gy = gy; prep.gs = gs;
  // ---- actors ----
  const n = (scene.actors || []).length;
  (scene.actors || []).forEach((a, i) => {
    const C = FCS.charFor(story, a); if (!C) return;
    const key = a.as || a.id;
    const act = { key, id: a.id, C, spec: a, _seed: (hashStr(key) % 997) + 1 };
    let x = a.x != null ? a.x * W : W * (n === 1 ? .5 : lerp(.28, .72, i / Math.max(1, n - 1)));
    let z = num(a.z, 0);
    let dir = a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : (x > W / 2 ? -1 : 1);
    act.baseFront = a.dir === 'camera' || a.dir === 'front' ? 1 : num(a.front, 0);
    act.back = a.dir === 'back';
    const list = [];
    const base = typeof a.action === 'object' && a.action ? a.action : { do: a.action || 'idle' };
    list.push(Object.assign({}, base, { t: 0, do: base.do || 'idle', dur: base.dur }));
    (a.actions || []).forEach(s => { const o = Object.assign({}, s); o.t = timeOf(s.at, scene, 0); o.do = s.do || (s.to ? 'walk' : 'idle'); delete o.at; list.push(o); });
    list.sort((p, q) => p.t - q.t);
    // movement + facing
    const moves = [], dirs = [{ t: 0, dir }];
    let cx = x, cz = z;
    list.forEach(o => {
      if (o.to) {
        const tx = o.to.x != null ? o.to.x * W : cx, tz = o.to.z != null ? o.to.z : cz;
        const speed = (o.do === 'run' || o.do === 'dribble' || (o.do === 'celebrate' && o.style === 'airplane') ? 520 : o.do === 'jog' ? 330 : o.do === 'limp' ? 110 : 190) * gs(cz);
        const dist = Math.hypot(tx - cx, (tz - cz) * 400);
        const d = o.dur != null ? o.dur : Math.max(.4, dist / Math.max(60, speed));
        o.dur = d; moves.push({ t0: o.t, t1: o.t + d, px0: cx, px1: tx, py0: cz, py1: tz, ease: o.ease ? EASE[o.ease] : (p => p) });
        o._dist0 = 0;
        if (Math.abs(tx - cx) > 4 && !o.face) dirs.push({ t: o.t, dir: Math.sign(tx - cx) });
        cx = tx; cz = tz;
      }
      if (o.face) dirs.push({ t: o.t, dir: o.face === 'left' ? -1 : o.face === 'right' ? 1 : null, front: o.face === 'camera' ? 1 : null, back: o.face === 'back' });
    });
    act._acts = list; act._moves = moves; act._dirs = dirs; act.x0 = x; act.z0 = z;
    // expressions
    const ex = [{ t: 0, expr: a.expr || 'neutral' }];
    (a.exprs || []).forEach(e => ex.push({ t: timeOf(e.at, scene, 0), expr: e.expr, blend: e.blend }));
    ex.sort((p, q) => p.t - q.t); act._expr = ex;
    // speech (dialogue lines by this actor, or narration when the scene says this actor narrates)
    const words = (scene.words || []).filter(w => { const sg = (scene.segments || [])[w.seg]; return sg && (sg.speaker === key || (sg.kind === 'narration' && scene.narrator === key)); });
    act._words = words;
    act._speechSpans = (scene.segments || []).filter(sg => sg.speaker === key || (sg.kind === 'narration' && scene.narrator === key)).map(sg => [sg.s, sg.e]);
    act._talkAt = (t) => {
      let k = 0; for (const sp of act._speechSpans) k = Math.max(k, Math.min(clamp((t - sp[0] + .15) / .2), clamp((sp[1] + .15 - t) / .25)));
      return k;
    };
    act._mouthAt = (t) => {
      const w = words.find(w => t >= w.s && t < w.e + .03); if (!w) return 0;
      const syl = syllables(w.w), ph = clamp((t - w.s) / Math.max(.08, w.e - w.s)) * syl;
      const R = rng(hashStr(w.w + w.s)); return (.25 + R() * .35) * Math.abs(Math.sin(Math.PI * ph)) + .06;
    };
    if (a.hold) { const h = typeof a.hold === 'string' ? { N: a.hold } : a.hold; act.hold = {}; for (const k of ['N', 'F']) if (h[k]) act.hold[k] = FCS.Props.heldDrawer(h[k]); }
    act.holdFrom = a.holdAt != null ? timeOf(a.holdAt, scene, 0) : 0;
    act.holdUntil = a.holdUntil != null ? timeOf(a.holdUntil, scene, 1e9) : 1e9;
    act.enter = a.enter; act.alphaIn = a.fadeIn;
    prep.actors.push(act);
  });
  // ---- props ----
  (scene.props || []).forEach((p, i) => {
    const o = Object.assign({}, p); o.at = timeOf(p.at, scene, 0); o.until = p.until != null ? timeOf(p.until, scene, 1e9) : 1e9;
    if (o.anim) { o.anim = Object.assign({}, o.anim); o.anim.at = timeOf(o.anim.at, scene, o.at); }
    o.x = p.x != null ? p.x * W : W / 2; o.z = num(p.z, 0); o.idx = i; prep.props.push(o);
  });
  (scene.fx || []).forEach(f => { const o = Object.assign({}, f); o.at = timeOf(f.at, scene, 0); o.dur = num(f.dur, ({ flash: .35, punch: .35, shake: .6, burst: .9, exclaim: 1.1, question: 1.6, confetti: 4, speedlines: .8, dip: .6, hearts: 2, stars: 2, sweat_drops: 1.5, anger: 1.5, spotlight: scene.dur, rain: scene.dur, snow: scene.dur, fireworks: scene.dur, smoke: scene.dur, zzz: 2, vignette_pulse: 1 })[f.type] || 1); prep.fx.push(o); });
  (scene.overlays || []).forEach(v => { const o = Object.assign({}, v); o.at = timeOf(v.at, scene, 0); if (v.until != null) o.until = timeOf(v.until, scene, scene.dur); else if (v.dur != null) o.until = o.at + v.dur; if (v.goalAt != null) o.goalAt = timeOf(v.goalAt, scene, 0); prep.overlays.push(o); });
  // ---- camera ----
  const camSpec = scene.camera || {};
  const keys = (camSpec.keys && camSpec.keys.length ? camSpec.keys : [camSpec]).map((k, i) => Object.assign({}, i === 0 ? camSpec : {}, k, { at: timeOf(k.at, scene, 0) }));
  keys.sort((p, q) => p.at - q.at); keys[0].at = 0;
  prep.camKeys = keys;
  prep.handheld = num(camSpec.handheld, num(cfg.handheld, 4));
  // ---- pre-render background layers for the camera's whole path ----
  prerender(prep);
  return prep;
}

// ---------- actor state ----------
function posAt(act, t) {
  let x = act.x0, z = act.z0;
  for (const m of act._moves) { if (t <= m.t0) break; const k = m.ease(inv(m.t0, m.t1, t)); x = lerp(m.px0, m.px1, k); z = lerp(m.py0, m.py1, k); }
  return [x, z];
}
function dirAt(act, t) { let d = act._dirs[0].dir, front = act.baseFront, back = act.back; for (const k of act._dirs) { if (k.t > t) break; if (k.dir != null) d = k.dir; if (k.front != null) front = k.front; if (k.back) back = true; else if (k.dir != null || k.front != null) back = act.back && !k.dir; } return { dir: d, front, back }; }
function actorState(prep, act, t) {
  const [x, z] = posAt(act, t); const D = dirAt(act, t);
  // distance for the gait
  let dist = 0; for (const m of act._moves) { if (t <= m.t0) break; const k = m.ease(inv(m.t0, m.t1, t)); dist += Math.hypot(m.px1 - m.px0, (m.py1 - m.py0) * 400) * k / prep.gs(z) * prep.charScale; }
  act._distNow = dist;
  const talk = act._talkAt(t);
  let pose;
  { // evaluate the action track; idle while speaking becomes talk
    const saved = act._acts; const tmp = { _acts: saved, _seed: act._seed, _moves: [], _talkAt: act._talkAt };
    pose = A.evalActor(Object.assign(tmp, { _acts: saved.map(o => Object.assign({}, o, { _dist0: undefined })) }), t);
    const cur = [...saved].reverse().find(o => o.t <= t) || saved[0];
    const moving = act._moves.some(m => t > m.t0 && t < m.t1);
    if (moving) { const g = (A.A[cur.do] || A.A.walk)(t - cur.t, cur.dur, { seed: act._seed, t, dist, style: cur.style }); pose = A.blendPose(pose, Object.assign({}, A.BASE_POSE, g), 1); }
    const idleLike = !moving && (cur.do === 'idle' || cur.do === 'stand' || (cur.dur != null && t > cur.t + cur.dur && !cur.hold && !cur.then));
    if (talk > 0 && idleLike) { const tp = Object.assign({}, A.BASE_POSE, A.A.talk(t, Infinity, { seed: act._seed, t, talk: 1 })); pose = A.blendPose(pose, tp, talk); }
  }
  const s = prep.gs(z);
  const P = Object.assign({}, pose, { x, y: prep.gy(z), s, dir: D.dir, time: t });
  P.front = clamp((pose.front || 0) + D.front); P.back = D.back;
  // look at another actor / the camera
  const lk = act.spec.look;
  if (lk === 'camera') { P.look = [0, 0]; P.front = Math.max(P.front, .35); }
  else if (lk && typeof lk === 'string') { const o = prep.actors.find(q => q.key === lk); if (o) { const ox = posAt(o, t)[0]; P.look = [clamp((ox - x) * D.dir / 300, -1, 1) * .8, 0]; } }
  else if (Array.isArray(lk)) P.look = lk;
  const E = FCS.Expr.at(act._expr, t);
  E.blink = Math.max(E.blink, FCS.Expr.blinkAt(t, act._seed));
  const mouth = act._mouthAt(t) * (1 - E.squint * .3);
  if (act.hold && t >= act.holdFrom && t < act.holdUntil) { if (act.hold.N) P.holdN = act.hold.N; if (act.hold.F) P.holdF = act.hold.F; }
  // entrance: slide in from off-screen or fade
  if (act.alphaIn) P.alpha = clamp(t / act.alphaIn);
  return { P, E, mouth, z, x };
}

// ---------- props ----------
function propState(prep, o, t) {
  if (t < o.at || t > o.until) return null;
  let x = o.x, z = o.z, air = num(o.y, 0), spin = 0, sc = 1, rot = o.rot || 0;
  const a = o.anim;
  if (a) {
    const lt = t - a.at, d = num(a.dur, 1);
    const pt = (v, dz) => (v == null ? [x, z] : typeof v === 'string' ? (() => { const ac = prep.actors.find(q => q.key === v); if (!ac) return [x, z]; const [ax, az] = posAt(ac, Math.min(t, a.at)); return [ax + dirAt(ac, a.at).dir * 70 * prep.gs(az), az]; })() : [v.x != null ? v.x * W : x, v.z != null ? v.z : dz]);
    if (a.type === 'kick' || a.type === 'roll' || a.type === 'pass' || a.type === 'shot' || a.type === 'throw') {
      const [x0, z0] = pt(a.from, z), [x1, z1] = pt(a.to, z), k = clamp(lt / d);
      if (lt < 0) { x = x0; z = z0; } else { const e = a.type === 'roll' ? EASE.out(k) : k; x = lerp(x0, x1, e); z = lerp(z0, z1, e); air = (a.type === 'roll' ? 0 : 4 * k * (1 - k) * num(a.height, 160)) + (k >= 1 && a.type !== 'roll' ? 0 : 0); spin = (x1 - x0) / 26 * e * .5; }
    } else if (a.type === 'bounce') { const hgt = num(a.height, 140); air = Math.abs(Math.sin(lt * 5.5)) * hgt * Math.exp(-Math.max(0, lt) * .6); }
    else if (a.type === 'juggle' || a.type === 'dribble') {
      const ac = prep.actors.find(q => q.key === a.actor); if (ac) { const [ax, az] = posAt(ac, t), dd = dirAt(ac, t).dir; z = az - .01; if (a.type === 'juggle') { x = ax + dd * 60 * prep.gs(az); air = Math.abs(Math.sin(t * 7)) * 150 + 20; } else { x = ax + dd * (70 + Math.abs(Math.sin(t * 6)) * 40) * prep.gs(az); spin = t * 8 * dd; } }
    } else if (a.type === 'pop') sc = EASE.back(clamp(lt / .4));
    else if (a.type === 'drop') { air = Math.max(0, (1 - EASE.bounce(clamp(lt / .9))) * 900); }
    else if (a.type === 'spin') rot = lt * num(a.speed, 2);
    else if (a.type === 'slide') { const from = a.from === 'left' ? -500 : W + 500; x = lerp(from, o.x, EASE.out(clamp(lt / d))); }
    else if (a.type === 'float') air = Math.sin(t * 2) * 12 + num(o.y, 0);
  }
  return { x, z, air, spin, sc, rot };
}

// ---------- camera ----------
function focusOf(prep, key, t, keyT) {
  let ids = key.focus; if (!ids) { ids = prep.actors.map(a => a.key); const sh = key.shot || 'wide'; if (!['wide', 'establishing', 'group', 'full', 'two_shot'].includes(sh) && ids.length) { const sp = prep.actors.find(a => a._talkAt(keyT) > 0); ids = [sp ? sp.key : ids[0]]; } }
  if (!Array.isArray(ids)) ids = [ids];
  const kEnd = (() => { const ks = prep.camKeys, i = ks.indexOf(key); return i >= 0 && ks[i + 1] ? ks[i + 1].at : prep.dur; })();
  return ids.map(id => prep.actors.find(a => a.key === id)).filter(Boolean).map(a => { const moving = a._moves.some(m => m.t1 > key.at && m.t0 < kEnd); const tt = key.move === 'track' || (moving && key.track !== false) ? t : keyT; const [x, z] = posAt(a, tt); return { x, g: prep.gy(z), s: prep.gs(z), dir: dirAt(a, tt).dir }; });
}
function camAt(prep, t, depthOnly) {
  const keys = prep.camKeys; let i = 0; for (let k = 0; k < keys.length; k++) if (keys[k].at <= t) i = k;
  const one = (idx) => {
    const key = keys[idx], next = keys[idx + 1], end = next ? next.at : prep.dur;
    const base = Cam.frame(key.shot || 'wide', focusOf(prep, key, t, key.at), { zoomMul: key.zoom, followX: key.followX });
    if (key.x != null) base.x = key.x * W; if (key.y != null) base.y = key.y * H;
    const p = clamp((t - key.at) / Math.max(.1, end - key.at));
    const mv = (Cam.MOVES[key.move || 'drift'] || Cam.MOVES.drift)(p, base, key.amount);
    return Object.assign({}, base, mv);
  };
  let cam = one(i);
  const key = keys[i];
  if (i > 0 && key.cut === false) { const bl = num(key.blend, .8); const k = smooth(clamp((t - key.at) / bl)); if (k < 1) { const prev = one(i - 1); cam = { x: lerp(prev.x, cam.x, k), y: lerp(prev.y, cam.y, k), zoom: lerp(prev.zoom, cam.zoom, k), rot: lerp(prev.rot || 0, cam.rot || 0, k) }; } }
  if (depthOnly) return cam;
  // handheld + fx (punch / shake)
  const hh = Cam.handheld(t + prep.scene.index * 13.7, (key.handheld != null ? key.handheld : prep.handheld) / Math.sqrt(cam.zoom), prep.scene.index + 1);
  cam.x += hh.x; cam.y += hh.y; cam.rot = (cam.rot || 0) + hh.rot;
  for (const f of prep.fx) {
    const lt = t - f.at; if (lt < 0 || lt > f.dur) continue; const k = lt / f.dur;
    if (f.type === 'punch') { cam.zoom *= 1 + num(f.amount, .14) * Math.sin(Math.min(1, k * 2.2) * Math.PI) * (1 - k * .3); }
    if (f.type === 'shake' || f.type === 'punch' || f.type === 'burst') { const amp = num(f.amount, f.type === 'shake' ? 22 : 10) * (1 - k); const s = shake(t, amp, 2, 3); cam.x += s[0] / cam.zoom; cam.y += s[1] / cam.zoom; }
    if (f.type === 'zoom') { cam.zoom *= 1 + num(f.amount, .3) * EASE.out(clamp(k * 3)); }
  }
  // keep the frame inside the painted world
  const X0 = FCS.EnvPaint.X0, X1 = FCS.EnvPaint.X1, hw = W / 2 / cam.zoom;
  cam.x = clamp(cam.x, X0 + hw + 20, X1 - hw - 20);
  cam.y = clamp(cam.y, -300 + H / 2 / cam.zoom, 1440 - H / 2 / cam.zoom);
  return cam;
}

// ---------- background pre-render ----------
function prerender(prep) {
  const layers = prep.env.layers(prep.envOpts) || [];
  const cfg = prep.story.config || {};
  const samples = []; for (let i = 0; i <= 24; i++) samples.push(camAt(prep, prep.dur * i / 24, true));
  const maxZoom = Math.max(...samples.map(c => c.zoom));
  const dof = num(prep.scene.dof, num(prep.env.dof, 1) * num(cfg.dof, 1)) * clamp(.55 + (maxZoom - 1) * .45, .55, 1.8);
  prep.layers = layers.map(L => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, zl = 1;
    samples.forEach(c => { const r = Cam.visibleRect(Object.assign({}, c, { zoom: c.zoom * 1.25 }), L.depth, 120); x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[2]); y1 = Math.max(y1, r[3]); zl = Math.max(zl, Cam.visibleRect(c, L.depth)[4]); });
    const k = clamp(Math.min(zl, 2.2), .6, 2.2) * (L.depth < .5 ? .7 : 1);
    let cw = (x1 - x0) * k, ch = (y1 - y0) * k; const cap = 14e6 / (cw * ch); const kk = cap < 1 ? k * Math.sqrt(cap) : k; cw = (x1 - x0) * kk; ch = (y1 - y0) * kk;
    const c = makeCanvas(cw, ch), cx = c.getContext('2d');
    cx.scale(kk, kk); cx.translate(-x0, -y0); cx.lineJoin = 'round'; cx.lineCap = 'round';
    L.draw(cx, prep.envOpts);
    const blur = (L.blur || 0) * dof;
    let out = c;
    if (blur > .3) { out = makeCanvas(cw, ch); const oc = out.getContext('2d'); oc.filter = `blur(${(blur * kk).toFixed(1)}px)`; oc.drawImage(c, 0, 0); }
    return { depth: L.depth, canvas: out, rect: [x0, y0, x1 - x0, y1 - y0] };
  });
}

// ---------- drawing ----------
function drawWorld(ctx, prep, t) {
  const cam = camAt(prep, t); prep._cam = cam;
  const applyCam = (d) => Cam.apply(ctx, cam, d);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  for (const L of prep.layers) { applyCam(L.depth); ctx.drawImage(L.canvas, L.rect[0], L.rect[1], L.rect[2], L.rect[3]); }
  if (prep.env.live) { ctx.save(); prep.env.live(ctx, t, prep.envOpts, cam, applyCam); ctx.restore(); }
  applyCam(1);
  // actors + props sorted far -> near
  const items = [];
  const anchors = {};
  prep.actors.forEach(a => { const st = actorState(prep, a, t); items.push({ z: st.z, kind: 'a', a, st }); });
  prep.props.forEach(o => { const st = propState(prep, o, t); if (st) items.push({ z: st.z - (o.front ? 10 : 0) + (o.behind ? 10 : 0), kind: 'p', o, st }); });
  items.sort((p, q) => q.z - p.z || (p.kind === 'p' ? 1 : -1));
  for (const it of items) {
    applyCam(1);
    if (it.kind === 'a') {
      const an = FCS.Character.draw(ctx, it.a.C, it.st.P, it.st.E, it.st.mouth, prep.story.teams);
      anchors[it.a.key] = { head: an.head, scale: it.st.P.s * cam.zoom, handN: an.handN, feet: an.footN };
    } else {
      const o = it.o, st = it.st, s = num(o.s, 1) * prep.gs(st.z) * st.sc;
      const y = prep.gy(st.z) - st.air * prep.gs(st.z);
      if (o.shadow !== false && ['ball', 'trophy', 'cone', 'golden_ball', 'suitcase'].includes(o.type)) { const k = clamp(1 - st.air / 400, .3, 1); ellipse(ctx, st.x, prep.gy(st.z), 34 * s * k, 7 * s * k); ctx.fillStyle = `rgba(20,10,20,${.2 * k})`; ctx.fill(); }
      FCS.Props.draw(ctx, Object.assign({}, o, { x: st.x, y, s, rot: st.rot, spin: st.spin }), t);
      if (o.picture && (o.type === 'calendar' || o.type === 'tv')) drawPicture(ctx, prep, o, st.x, y, s, t);
    }
  }
  if (prep.env.front) { applyCam(prep.env.frontDepth || 1.05); prep.env.front(ctx, t, prep.envOpts); }
  ctx.restore();
  prep._anchors = anchors;
  return cam;
}
// a picture inside a calendar page or TV screen: characters on a flat colour
function drawPicture(ctx, prep, o, x, y, s, t) {
  const pic = o.picture; const r = o.type === 'calendar' ? [-350, -390, 730, 340] : [-212, -284, 424, 248];
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.rect(r[0], r[1], r[2], r[3]); ctx.clip();
  ctx.fillStyle = pic.bg || '#d2262c'; ctx.fillRect(r[0], r[1], r[2], r[3]);
  (pic.actors || []).forEach((a, i) => { const C = FCS.charFor(prep.story, a); if (!C) return; const pa = Object.assign({}, A.BASE_POSE, (A.A[a.action || 'idle'] || A.A.idle)(t, Infinity, { seed: i + 3, t }));
    const P = Object.assign(pa, { x: r[0] + r[2] * num(a.x, .5), y: r[1] + r[3] * 1.55, s: r[3] / 430 * num(a.s, 1), dir: a.dir === 'left' ? -1 : 1, time: t, front: num(a.front, 0) });
    FCS.Character.draw(ctx, C, P, FCS.Expr.get(a.expr || 'happy'), 0, prep.story.teams); });
  ctx.restore();
}
function drawFX(ctx, prep, t) {
  const env = { anchor: (id) => (prep._anchors || {})[id] };
  for (const f of prep.fx) { const lt = t - f.at; if (lt < 0 || lt > f.dur) continue; const fn = FCS.FX[f.type]; if (fn) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); fn(ctx, f, lt / f.dur, t, env); ctx.restore(); } }
}
function drawOverlays(ctx, prep, t) {
  const env = { anchor: (id) => (prep._anchors || {})[id] };
  for (const o of prep.overlays) { if (t < o.at - .01) continue; const fn = FCS.OV[o.type]; if (fn) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); fn(ctx, o, t, env); ctx.restore(); } }
}
function probe(prep, t) {
  const out = []; const cam = prep._cam;
  prep.actors.forEach(a => { const an = (prep._anchors || {})[a.key]; if (!an) return; out.push({ key: a.key, head: an.head, scale: an.scale, onScreen: an.head[0] > -50 && an.head[0] < W + 50 && an.head[1] > -50 && an.head[1] < H + 50 }); });
  return { actors: out, cam };
}
FCS.Director = { prepare, drawWorld, drawFX, drawOverlays, probe, camAt, actorState, timeOf };
})();
