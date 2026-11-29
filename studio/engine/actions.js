// Football Cartoon Studio — reusable body animations.
// An action is f(lt, d, o) -> partial pose. lt = seconds since it started, d = its duration, o = options + context
// ({seed, t (scene time), dist (distance walked, for the gait), talk}). The actor track blends between actions.
'use strict';
(function () {
const PI = Math.PI;
const n = (t, s, k = 1) => noise1(t * k, s);
const BASE_POSE = { lean: 0, bob: 0, drop: 0, air: 0, squash: 1, rot: 0, headTilt: 0, headTurn: 0, headNod: 0, front: 0,
  look: null, armN: [.12, .18], armF: [-.08, .2], legN: [.05, .04], legF: [-.05, .04], handN: 'fist', handF: 'fist', footRotN: 0, footRotF: 0 };
const ANGLE_KEYS = ['lean', 'bob', 'drop', 'air', 'squash', 'rot', 'headTilt', 'headTurn', 'headNod', 'front', 'footRotN', 'footRotF'];
const PAIR_KEYS = ['armN', 'armF', 'legN', 'legF'];
function breath(t, seed) { return { bob: Math.sin(t * 2.1 + seed) * 2.2, headTilt: n(t * .25, seed) * .05, armN: [.12 + Math.sin(t * 2.1 + seed) * .025, .2], armF: [-.08 - Math.sin(t * 2.1 + seed) * .02, .22] }; }
function gait(dist, speed, run) {
  const stride = run ? 300 : 210; const ph = dist / stride * PI;
  if (!run) return {
    legN: [Math.sin(ph) * .42, .08 + Math.max(0, Math.sin(ph + 1.3)) * .7], legF: [-Math.sin(ph) * .42, .08 + Math.max(0, -Math.sin(ph + 1.3)) * .7],
    armN: [-Math.sin(ph) * .42, .28], armF: [Math.sin(ph) * .42, .28], bob: -Math.abs(Math.cos(ph)) * 7 + 4, lean: .04, headTilt: Math.sin(ph) * .02 };
  return {
    legN: [Math.sin(ph) * .85 + .15, .25 + Math.max(0, Math.sin(ph + 1.1)) * 1.45], legF: [-Math.sin(ph) * .85 + .15, .25 + Math.max(0, -Math.sin(ph + 1.1)) * 1.45],
    armN: [-Math.sin(ph) * .9 + .2, 1.45], armF: [Math.sin(ph) * .9 + .2, 1.45], bob: -Math.abs(Math.cos(ph)) * 4, air: -Math.abs(Math.sin(ph)) * 14, lean: .2, headTilt: .05 };
}
const A = {};
A.idle = (lt, d, o) => { const b = breath(o.t, o.seed); return Object.assign(b, { look: [o.lookX != null ? o.lookX : .45 + n(o.t * .3, o.seed + 3) * .25, n(o.t * .2, o.seed + 5) * .2] }); };
A.stand = A.idle;
A.hands_on_hips = (lt, d, o) => Object.assign(breath(o.t, o.seed), { armN: [.55, -1.9], armF: [-.55, -1.9] });
A.arms_crossed = (lt, d, o) => Object.assign(breath(o.t, o.seed), { armN: [.62, -2.25], armF: [.5, 1.2], handN: 'fist', handF: 'fist', lean: -.03 });
A.talk = (lt, d, o) => {
  const b = breath(o.t, o.seed), g = o.talk || 0, s = o.seed;
  const k = Math.sin(o.t * 2.3 + s) * .5 + .5, k2 = Math.sin(o.t * 1.7 + s * 2) * .5 + .5;
  return Object.assign(b, { armN: [.35 + k * .55 * (.4 + g), .9 + k2 * .6], handN: 'open', armF: [-.05 + k2 * .3, .5 + k * .4], handF: g > .3 ? 'open' : 'fist',
    headNod: Math.sin(o.t * 6 + s) * 2.5 * g, headTilt: n(o.t * .6, s) * .07, lean: .02 + k * .03 });
};
A.explain = A.talk;
A.walk = (lt, d, o) => Object.assign(gait(o.dist || lt * 160, 160, false), { look: [.6, 0] });
A.run = (lt, d, o) => Object.assign(gait(o.dist || lt * 420, 420, true), { look: [.7, 0] });
A.jog = (lt, d, o) => { const g = gait(o.dist || lt * 260, 260, true); g.lean = .12; g.air *= .5; return g; };
A.look_around = (lt, d, o) => { const s = Math.sin(lt * 1.6); return Object.assign(breath(o.t, o.seed), { headTurn: s * .9, look: [s, -.1], headTilt: Math.cos(lt * 1.6) * .05 }); };
A.turn_head = (lt, d, o) => Object.assign(breath(o.t, o.seed), { headTurn: kf(lt, [[0, 0], [.35, o.amount || .9, 'back']]), look: [kf(lt, [[0, .45], [.3, o.amount < 0 ? -1 : 1]]), 0] });
A.look_back = (lt, d, o) => Object.assign(breath(o.t, o.seed), { front: kf(lt, [[0, 0], [.4, .8]]), headTurn: kf(lt, [[0, 0], [.4, -1]]), look: [-1, 0] });
A.face_camera = (lt, d, o) => Object.assign(breath(o.t, o.seed), { front: kf(lt, [[0, 0], [.4, 1]]), look: [0, 0] });
A.point = (lt, d, o) => { const up = o.up ? .55 : 0; const r = kf(lt, [[0, 0], [.3, 1, 'back']]); return Object.assign(breath(o.t, o.seed), { armN: [lerp(.12, 1.55 + up, r), lerp(.2, -.05, r)], handN: 'point', lean: r * .05, look: [1, -up] }); };
A.wave = (lt, d, o) => { const r = kf(lt, [[0, 0], [.3, 1, 'back']]); return Object.assign(breath(o.t, o.seed), { armN: [lerp(.12, 2.55, r), lerp(.2, .5 + Math.sin(lt * 11) * .38, r)], handN: 'wave', headTilt: .06 }); };
A.thumbs_up = (lt, d, o) => { const r = kf(lt, [[0, 0], [.3, 1, 'back']]); return Object.assign(breath(o.t, o.seed), { armN: [lerp(.12, 1.15, r), lerp(.2, 1.4, r)], handN: 'thumb' }); };
A.clap = (lt, d, o) => { const c = Math.abs(Math.sin(lt * 9)); return Object.assign(breath(o.t, o.seed), { armN: [1.05, 1.0 + c * .35], armF: [1.2, .9 + c * .4], handN: 'open', handF: 'open', bob: -c * 3 }); };
A.shrug = (lt, d, o) => { const r = kf(lt, [[0, 0], [.25, 1, 'back'], [Math.max(.6, (d || 1.2) - .3), 1], [Math.max(.9, d || 1.2), 0]]); return Object.assign(breath(o.t, o.seed), { armN: [lerp(.12, .7, r), lerp(.2, 1.9, r)], armF: [lerp(-.08, -.5, r), lerp(.2, 2.1, r)], handN: 'open', handF: 'open', headTilt: r * .14, bob: -r * 8 }); };
A.hands_on_head = (lt, d, o) => { const r = kf(lt, [[0, 0], [.3, 1, 'back']]); return Object.assign(breath(o.t, o.seed), { armN: [lerp(.12, 2.75, r), lerp(.2, 2.25, r)], armF: [lerp(-.08, 2.85, r), lerp(.2, 2.2, r)], handN: 'open', handF: 'open', lean: -r * .06, headTilt: Math.sin(lt * 3) * .05 }); };
A.facepalm = (lt, d, o) => { const r = kf(lt, [[0, 0], [.3, 1, 'back']]); return Object.assign(breath(o.t, o.seed), { armN: [lerp(.12, 1.0, r), lerp(.2, 2.45, r)], handN: 'open', headTilt: r * .22, headNod: r * 6, lean: r * .08 }); };
A.think = (lt, d, o) => Object.assign(breath(o.t, o.seed), { armN: [.6, 2.45], handN: 'fist', armF: [.35, 1.9], headTilt: -.08, look: [.3, -.8] });
A.sad = (lt, d, o) => Object.assign(breath(o.t * .6, o.seed), { lean: .12, headTilt: .2, headNod: 8, armN: [.05, .05], armF: [-.02, .05], look: [.3, .9], bob: 4 });
A.cry = (lt, d, o) => Object.assign(A.sad(lt, d, o), { armN: [.85, 2.3], handN: 'open', bob: 4 + Math.sin(lt * 9) * 2.5 });
A.angry = (lt, d, o) => { const s = Math.sin(lt * 7); return Object.assign(breath(o.t, o.seed), { armN: [.3 + s * .08, .6], armF: [-.1, .7], lean: .08, headNod: 3, bob: Math.abs(s) * -3, legN: [.05 + (lt % 1 < .2 ? .25 : 0), .1] }); };
A.react = (lt, d, o) => { // a quick recoil of surprise, then settles
  const r = kf(lt, [[0, 0], [.12, 1, 'out'], [.6, .55], [1.1, .35]]);
  return Object.assign(breath(o.t, o.seed), { lean: -.16 * r, air: -kf(lt, [[0, 0], [.12, 26, 'out'], [.3, 0, 'bounce']]), armN: [.5 * r + .1, 1.2 * r], armF: [.3 * r, 1.1 * r], handN: 'open', handF: 'open', headTilt: -.1 * r, squash: 1 + .04 * r });
};
A.shocked = (lt, d, o) => Object.assign(A.react(lt, d, o), lt > .3 ? A.hands_on_head(lt - .3, d, o) : {});
A.scared = (lt, d, o) => Object.assign(breath(o.t, o.seed), { lean: -.1, armN: [1.1, 1.6], armF: [1.2, 1.5], handN: 'open', handF: 'open', bob: Math.sin(lt * 30) * 1.6, drop: 10 });
A.nod = (lt, d, o) => Object.assign(breath(o.t, o.seed), { headNod: Math.max(0, Math.sin(lt * 7)) * 7, headTilt: .03 });
A.shake_head = (lt, d, o) => Object.assign(breath(o.t, o.seed), { headTurn: Math.sin(lt * 9) * .5 * Math.max(0, 1 - lt / 1.6) });
A.laugh = (lt, d, o) => { const s = Math.abs(Math.sin(lt * 12)); return Object.assign(breath(o.t, o.seed), { lean: -.08 + s * .02, headTilt: -.12, bob: -s * 4, armN: [.6, 1.6], handN: 'open', armF: [.4, 1.6] }); };
A.celebrate = (lt, d, o) => {
  const v = o.style || 'fist_pump';
  if (v === 'arms_up') { const b = Math.abs(Math.sin(lt * 7)); return { armN: [2.85 + Math.sin(lt * 7) * .1, .2], armF: [2.9 - Math.sin(lt * 7) * .1, .15], handN: 'open', handF: 'open', air: -b * 34, squash: 1 + b * .03, headTilt: -.15, look: [.2, -.6] }; }
  if (v === 'airplane') { const g = gait(o.dist || lt * 380, 380, true); return Object.assign(g, { armN: [1.45 + Math.sin(lt * 3) * .1, 0], armF: [1.2 - Math.sin(lt * 3) * .1, 0], handN: 'open', handF: 'open', rot: Math.sin(lt * 3) * .08, lean: .14 }); }
  if (v === 'knee_slide') { const s = kf(lt, [[0, 0], [.35, 1, 'out']]); return { drop: s * 120, legN: [lerp(.05, 1.5, s), lerp(.04, 2.6, s)], legF: [lerp(-.05, -.25, s), lerp(.04, 2.4, s)], armN: [2.7, .2], armF: [2.6, .2], handN: 'fist', handF: 'fist', lean: -.25 * s, headTilt: -.2 * s, look: [.2, -1] }; }
  if (v === 'jump_spin') { const j = kf(lt, [[0, 0], [.2, -1, 'in'], [.55, 1, 'out'], [.9, 0, 'in']]); return { air: -Math.max(0, j) * 120, drop: Math.max(0, -j) * 40, front: Math.abs(Math.sin(kf(lt, [[.2, 0], [.8, PI]]))), armN: [lt > .7 ? .9 : .4, lt > .7 ? -1.2 : .6], armF: [lt > .7 ? -.9 : .3, lt > .7 ? -1.2 : .5], legN: [.1, .2], legF: [-.1, .2], squash: lt > .85 && lt < 1 ? .92 : 1 }; }
  // fist pump
  const p = Math.max(0, Math.sin(lt * 8)); const hop = Math.abs(Math.sin(lt * 4));
  return { armN: [1.9 + p * .4, 1.0 + p * .3], handN: 'fist', armF: [.4, 1.4], legN: [.1, .15 + hop * .3], legF: [-.1, .15], air: -hop * 22, lean: -.05, headTilt: -.1, look: [.4, -.4] };
};
A.cheer = (lt, d, o) => A.celebrate(lt, d, Object.assign({}, o, { style: 'arms_up' }));
A.jump = (lt, d, o) => { const j = kf(lt, [[0, 0], [.18, -1, 'out'], [.5, 1, 'out'], [.85, 0, 'in'], [1.0, -.4, 'out'], [1.2, 0]]); return { air: -Math.max(0, j) * (o.height || 110), drop: Math.max(0, -j) * 40, squash: 1 - Math.max(0, -j) * .06 + Math.max(0, j) * .03, armN: [Math.max(0, j) * 2.2 + .2, .3], armF: [Math.max(0, j) * 2 + .1, .3], legN: [.1 + Math.max(0, -j) * .5, .1 + Math.max(0, -j) * 1.0], legF: [-.1 + Math.max(0, -j) * .5, .1 + Math.max(0, -j) * 1.0], handN: 'open', handF: 'open' }; };
A.sit = (lt, d, o) => { const s = o.instant ? 1 : kf(lt, [[0, 0], [.5, 1]]); const b = breath(o.t, o.seed); return Object.assign(b, { drop: s * 128, legN: [s * 1.5, s * 1.55], legF: [s * 1.45, s * 1.5], armN: [s * .7 + .1, s * .7 + .1], armF: [s * .6, s * .8], lean: -s * .04 }); };
A.sit_talk = (lt, d, o) => Object.assign(A.sit(1, d, Object.assign({}, o, { instant: true })), (() => { const t = A.talk(lt, d, o); return { armN: [t.armN[0] + .4, t.armN[1]], handN: 'open', headNod: t.headNod, headTilt: t.headTilt }; })());
A.stand_up = (lt, d, o) => { const r = 1 - kf(lt, [[0, 0], [.6, 1]]); return Object.assign(breath(o.t, o.seed), { drop: r * 128, legN: [r * 1.5, r * 1.55], legF: [r * 1.45, r * 1.5], lean: (1 - r) * r * .5 }); };
A.kneel = (lt, d, o) => Object.assign(breath(o.t, o.seed), { drop: 120, legN: [1.5, 1.55], legF: [-.2, 2.5], lean: .06, headTilt: .12 });
A.lie = (lt, d, o) => ({ rot: -PI / 2 * .98, air: -24, armN: [.6, .5], armF: [-.3, .2], legN: [.2, .4], legF: [-.1, .1], headTilt: -.05 });
A.injured = (lt, d, o) => Object.assign(A.lie(lt, d, o), { legN: [.9 + Math.sin(lt * 5) * .15, 1.6], armN: [1.0, 2.0], handN: 'open', rot: -PI / 2 * .95 });
A.limp = (lt, d, o) => { const g = gait(o.dist || lt * 100, 100, false); g.legN[1] *= .3; g.lean = .1; g.bob += Math.max(0, Math.sin((o.dist || lt * 100) / 210 * PI)) * 10; return g; };
A.kick = (lt, d, o) => { // wind-up then strike at o.hit (s)
  const h = o.hit || .45;
  const leg = kf(lt, [[0, [0, .05]], [h - .25, [-.7, 1.5], 'out'], [h, [.4, .5], 'in'], [h + .12, [1.45, .05], 'out'], [h + .55, [.1, .1]]]);
  const arm = kf(lt, [[0, 0], [h - .2, 1], [h + .3, 1], [h + .7, 0]]);
  return { legN: leg, legF: [-.12, .25], armN: [-.4 * arm + .1, .4], armF: [1.3 * arm, .2], handN: 'open', handF: 'open', lean: kf(lt, [[0, 0], [h - .15, -.06], [h + .1, .1], [h + .6, 0]]), look: [.7, .6] };
};
A.shoot = A.kick;
A.pass = (lt, d, o) => { const h = o.hit || .3; const leg = kf(lt, [[0, [0, .05]], [h - .15, [-.45, .9]], [h, [.35, .2], 'in'], [h + .1, [.75, .1]], [h + .4, [.05, .05]]]); return { legN: leg, legF: [-.1, .2], armN: [.2, .4], armF: [.5, .3], look: [.6, .5], lean: .03 }; };
A.dribble = (lt, d, o) => { const g = gait(o.dist || lt * 300, 300, true); g.lean = .15; g.air *= .4; g.look = [.6, .8]; return g; };
A.header = (lt, d, o) => { const j = A.jump(lt, d, Object.assign({}, o, { height: 90 })); const k = kf(lt, [[.3, 0], [.45, 1, 'out'], [.7, 0]]); j.headNod = k * 10; j.lean = k * .2; j.armN = [1.2, .5]; j.armF = [1.0, .6]; return j; };
A.save = (lt, d, o) => { const r = kf(lt, [[0, 0], [.35, 1, 'out'], [.9, 1], [1.2, .9]]); return { rot: -r * 1.2, air: -Math.sin(Math.min(1, lt / .9) * PI) * 120, armN: [r * 2.9, 0], armF: [r * 2.7, .1], handN: 'open', handF: 'open', legN: [-.2 * r, .3], legF: [.3 * r, .4], lean: 0 }; };
A.slide_tackle = (lt, d, o) => { const r = kf(lt, [[0, 0], [.3, 1, 'out']]); return { rot: -r * .9, drop: r * 60, legN: [r * 1.4, 0], legF: [r * .2, r * 1.2], armN: [r * 2.2, .2], armF: [-r * .5, .2], handN: 'open', handF: 'open' }; };
A.lift_trophy = (lt, d, o) => { const r = kf(lt, [[0, 0], [.45, 1, 'back']]); const b = Math.abs(Math.sin(lt * 5)) * r; return { armN: [lerp(.6, 2.95, r), lerp(1.4, .05, r)], armF: [lerp(.7, 2.85, r), lerp(1.3, .15, r)], handN: 'hold', handF: 'hold', air: -b * 12, headTilt: -.2 * r, look: [.2, -1], front: o.front != null ? o.front : .55 }; };
A.hold = (lt, d, o) => Object.assign(breath(o.t, o.seed), { armN: [.85, 1.05], handN: 'hold', armF: [.7, 1.2], handF: 'hold' });
A.hold_up = (lt, d, o) => { const r = kf(lt, [[0, 0], [.4, 1, 'back']]); return Object.assign(breath(o.t, o.seed), { armN: [lerp(.85, 1.75, r), lerp(1.05, .5, r)], handN: 'hold', look: [.8, -.5] }); };
A.phone = (lt, d, o) => Object.assign(A.talk(lt, d, o), { armN: [.55, 2.75], handN: 'hold', headTilt: .1 });
A.write = (lt, d, o) => Object.assign(breath(o.t, o.seed), { armN: [1.0 + Math.sin(lt * 12) * .04, .55], handN: 'hold', lean: .14, headNod: 6, look: [.6, 1] });
A.shake_hands = (lt, d, o) => Object.assign(breath(o.t, o.seed), { armN: [1.05, .45 + Math.sin(lt * 8) * .08 * Math.max(0, 1 - lt / 1.5)], handN: 'open', lean: .04 });
A.hug = (lt, d, o) => Object.assign(breath(o.t, o.seed), { armN: [1.55, 1.4], armF: [1.5, 1.6], handN: 'open', handF: 'open', lean: .1, headTilt: .1 });
A.bow = (lt, d, o) => ({ lean: kf(lt, [[0, 0], [.4, .5], [1.0, .5], [1.4, 0]]), armN: [.1, .1], armF: [0, .1] });
A.dance = (lt, d, o) => { const s = Math.sin(lt * 8); return { bob: -Math.abs(s) * 10, lean: s * .08, armN: [1.4 + s * .5, 1.2], armF: [1.2 - s * .5, 1.3], legN: [s * .2, .3 + Math.max(0, s) * .4], legF: [-s * .2, .3 + Math.max(0, -s) * .4], headTilt: s * .1, handN: 'point', handF: 'fist' }; };
A.stretch = (lt, d, o) => { const s = (Math.sin(lt * 2) + 1) / 2; return { armN: [2.9, .1], armF: [2.8, .1], handN: 'open', handF: 'open', lean: -.05 * s, rot: s * .08 }; };
A.train = (lt, d, o) => { const s = Math.abs(Math.sin(lt * 5)); return { legN: [.6 * s, 1.4 * s + .1], legF: [-.05, .1], armN: [-.3 + s * .8, 1.5], armF: [.5 - s * .6, 1.5], air: -s * 10, lean: .05 }; };
A.juggle = (lt, d, o) => { const s = Math.max(0, Math.sin(lt * 7)); return Object.assign(breath(o.t, o.seed), { legN: [.2 + s * .7, .9 - s * .6], legF: [-.05, .1], armN: [.5, .4], armF: [.6, .4], look: [.5, .9] }); };
A.pray = (lt, d, o) => Object.assign(breath(o.t, o.seed), { armN: [.9, 1.55], armF: [.95, 1.5], handN: 'open', handF: 'open', headNod: 5, look: [.2, -1] });
A.sign_autograph = A.write;

// ---------- actor track evaluation ----------
// actions: [{t, do, dur, ...opts}] (t already resolved to scene seconds); returns the blended pose at time t
function evalActor(actor, t) {
  const acts = actor._acts; const seed = actor._seed || 1;
  let i = -1; for (let k = 0; k < acts.length; k++) if (acts[k].t <= t) i = k;
  const ctxFor = (a, tt) => ({ ...a, seed, t: tt, dist: a._dist0 != null ? distAt(actor, tt) : undefined, talk: actor._talkAt ? actor._talkAt(tt) : 0 });
  const poseOf = (a, tt) => {
    if (!a) return A.idle(tt, Infinity, ctxFor({}, tt));
    const end = a.dur != null ? a.t + a.dur : Infinity;
    if (tt > end && !a.hold) { const next = a.then || (actor._talkAt && actor._talkAt(tt) > 0 ? 'talk' : 'idle'); return (A[next] || A.idle)(tt - end, Infinity, ctxFor({ ...a, do: next }, tt)); }
    const f = A[a.do] || A.idle; return f(tt - a.t, a.dur, ctxFor(a, tt));
  };
  const cur = acts[i], prev = i > 0 ? acts[i - 1] : null;
  let p = Object.assign({}, BASE_POSE, poseOf(cur, t));
  // blend in from the previous action
  if (cur) {
    const bl = cur.blend != null ? cur.blend : .28;
    const k = inv(cur.t, cur.t + bl, t);
    if (k < 1) { const q = Object.assign({}, BASE_POSE, poseOf(prev, t)); p = blendPose(q, p, smooth(k)); }
    // blending back to idle after a timed action
    if (cur.dur != null && !cur.hold) { const end = cur.t + cur.dur; if (t > end && t < end + bl) { const q = Object.assign({}, BASE_POSE, (A[cur.do] || A.idle)(cur.dur, cur.dur, ctxFor(cur, end))); p = blendPose(q, p, smooth(inv(end, end + bl, t))); } }
  }
  return p;
}
function blendPose(a, b, k) {
  const o = Object.assign({}, b);
  ANGLE_KEYS.forEach(key => { o[key] = lerp(a[key] || 0, b[key] || 0, k); });
  o.squash = lerp(a.squash || 1, b.squash || 1, k);
  PAIR_KEYS.forEach(key => { o[key] = [lerp(a[key][0], b[key][0], k), lerp(a[key][1], b[key][1], k)]; });
  if (a.look && b.look) o.look = [lerp(a.look[0], b.look[0], k), lerp(a.look[1], b.look[1], k)];
  if (k < .5) { o.handN = a.handN; o.handF = a.handF; }
  return o;
}
// movement: actor._moves = [{t0, t1, x0, x1, z0, z1, ease}] in stage px
function distAt(actor, t) {
  let d = 0; for (const m of actor._moves) { if (t <= m.t0) break; const k = m.ease ? m.ease(inv(m.t0, m.t1, t)) : inv(m.t0, m.t1, t); d += Math.abs(m.px1 - m.px0) * k + Math.abs(m.py1 - m.py0) * k * .6; }
  return d + t * 0.001;
}
FCS.Actions = { A, evalActor, blendPose, BASE_POSE, names: Object.keys(A) };
})();
