// Football Cartoon Studio — virtual camera: shot framing, moves, handheld, shake, parallax transforms.
'use strict';
(function () {
const W = 1920, H = 1080;
// character metrics in units (see character.js): head centre ~478 above the feet, head top ~570, hips ~252
const M = { headC: 478, headTop: 572, hip: 252 };
const SHOTS = {
  wide: { zoom: 1 }, establishing: { zoom: .94 },
  full: { h: 720, cy: 300 }, medium: { h: 470, cy: 385 }, medium_close: { h: 360, cy: 420 },
  closeup: { h: 270, cy: 470 }, ecu: { h: 150, cy: 482 },
  two_shot: { h: 520, cy: 370, multi: true }, group: { h: 760, cy: 300, multi: true },
  low_angle: { h: 560, cy: 330, rot: -.025, dy: 70 }, high_angle: { h: 620, cy: 300, rot: .02, dy: -60 },
  over_shoulder: { h: 470, cy: 390, ots: true },
};
// focus: [{x, g (ground y), s (px per unit), dir}]
function frame(shot, focus, opts = {}) {
  const S = SHOTS[shot] || SHOTS.wide;
  if (S.zoom != null || !focus.length) { const cx = focus.length && opts.followX !== false ? clamp(focus.reduce((a, f) => a + f.x, 0) / focus.length, W / 2 - 380, W / 2 + 380) : W / 2; return { x: S.zoom === 1 ? lerp(W / 2, cx, .35) : cx, y: H / 2, zoom: S.zoom || 1, rot: 0 }; }
  const xs = focus.map(f => f.x), s = Math.max(...focus.map(f => f.s));
  const g = focus.reduce((a, f) => a + f.g, 0) / focus.length;
  let zoom = H / (S.h * s);
  const spread = Math.max(...xs) - Math.min(...xs);
  if (focus.length > 1) zoom = Math.min(zoom, W / (spread + 420 * s));
  zoom = clamp(zoom * (opts.zoomMul || 1), .85, 6);
  const lead = focus.length === 1 ? focus[0].dir * (S.h < 400 ? 18 : 55) * s * (S.ots ? -1.6 : 1) : 0;
  let cx = (Math.max(...xs) + Math.min(...xs)) / 2 + lead;
  let cy = g - S.cy * s + (S.dy || 0) / zoom;
  return { x: cx, y: cy, zoom, rot: S.rot || 0 };
}
const MOVES = {
  static: () => ({}),
  drift: (p, base) => ({ zoom: base.zoom * (1 + .035 * p), x: base.x + 18 * p / base.zoom }),
  push_in: (p, base, amt = .16) => ({ zoom: base.zoom * (1 + amt * EASE.sine(p)) }),
  slow_push: (p, base) => ({ zoom: base.zoom * (1 + .07 * p) }),
  pull_out: (p, base, amt = .16) => ({ zoom: base.zoom * (1 + amt * (1 - EASE.sine(p))) }),
  pan_left: (p, base, amt = 160) => ({ x: base.x + amt * (1 - 2 * EASE.sine(p)) / base.zoom }),
  pan_right: (p, base, amt = 160) => ({ x: base.x - amt * (1 - 2 * EASE.sine(p)) / base.zoom }),
  tilt_up: (p, base, amt = 110) => ({ y: base.y + amt * (1 - 2 * EASE.sine(p)) / base.zoom }),
  tilt_down: (p, base, amt = 110) => ({ y: base.y - amt * (1 - 2 * EASE.sine(p)) / base.zoom }),
  crane_up: (p, base) => ({ y: base.y + 140 * (1 - 2 * EASE.sine(p)) / base.zoom, zoom: base.zoom * (1 + .06 * p) }),
  orbit: (p, base) => ({ x: base.x + Math.sin(p * Math.PI) * 60 / base.zoom, rot: Math.sin(p * Math.PI * 2) * .012, zoom: base.zoom * (1 + .05 * p) }),
  dolly_zoom: (p, base) => ({ zoom: base.zoom * (1 + .35 * EASE.inOut(p)) }),
  shake: (p, base) => ({}),
  track: (p, base) => ({}),
};
function handheld(t, amp, seed = 1) { return { x: noise1(t * .55, seed) * amp, y: noise1(t * .45, seed + 4) * amp * .7, rot: noise1(t * .3, seed + 8) * amp * .0007 }; }
// parallax transform: depth 1 = actor plane, 0 = infinitely far
function apply(ctx, cam, depth = 1) {
  const d = depth, zl = 1 + (cam.zoom - 1) * d;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(W / 2, H / 2); ctx.rotate((cam.rot || 0) * Math.min(1, d)); ctx.scale(zl, zl);
  ctx.translate(-(W / 2 + (cam.x - W / 2) * d), -(H / 2 + (cam.y - H / 2) * d));
}
function visibleRect(cam, depth, margin = 80) {
  const zl = 1 + (cam.zoom - 1) * depth, cx = W / 2 + (cam.x - W / 2) * depth, cy = H / 2 + (cam.y - H / 2) * depth;
  const hw = W / 2 / zl + margin, hh = H / 2 / zl + margin;
  return [cx - hw, cy - hh, cx + hw, cy + hh, zl];
}
FCS.Camera = { SHOTS, MOVES, frame, handheld, apply, visibleRect, M, names: Object.keys(SHOTS), moves: Object.keys(MOVES) };
})();
