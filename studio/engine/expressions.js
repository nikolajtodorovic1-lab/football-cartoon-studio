// Football Cartoon Studio — facial expressions.
// Every expression is a set of numbers, so any two can be blended smoothly (no popping between faces).
'use strict';
(function () {
const NEUTRAL = { browY: 0, browIn: 0, browAsym: 0, eyeOpen: 1, lid: 0, lidTilt: 0, squint: 0, pupil: 1, open: 0, smile: .12, round: 0, teeth: .9, skew: 0, tears: 0, sweat: 0, blush: 0, vein: 0, blink: 0 };
const X = (o) => Object.assign({}, NEUTRAL, o);
const PRESETS = {
  neutral: X({}),
  talking: X({ smile: .2, browY: 1 }),
  happy: X({ browY: 3, browIn: -.15, open: .32, smile: .9 }),
  smile: X({ browY: 2, smile: .85, lid: .08 }),
  proud: X({ browY: 2, lid: .3, smile: .8, browIn: -.05 }),
  smug: X({ browAsym: .5, lid: .35, smile: .6, skew: .45 }),
  laughing: X({ browY: 5, browIn: -.2, squint: 1, open: .85, smile: 1, blush: .5 }),
  excited: X({ browY: 9, eyeOpen: 1.18, pupil: .9, open: .75, smile: .95 }),
  sad: X({ browY: 4, browIn: -.6, eyeOpen: .85, lid: .3, lidTilt: -.25, open: 0, smile: -.65 }),
  crying: X({ browY: 5, browIn: -.7, squint: .7, open: .55, smile: -.85, tears: 1, teeth: 0 }),
  angry: X({ browY: -5, browIn: .7, eyeOpen: .9, lid: .2, lidTilt: .3, open: .28, smile: -.65, teeth: 1 }),
  furious: X({ browY: -6, browIn: .85, eyeOpen: 1.05, pupil: .7, open: .8, smile: -.7, teeth: 1, vein: 1 }),
  determined: X({ browY: -3, browIn: .45, eyeOpen: .95, lid: .15, open: 0, smile: -.15 }),
  surprised: X({ browY: 12, browIn: -.15, eyeOpen: 1.25, pupil: .8, open: .55, smile: 0, round: .8, teeth: .2 }),
  shocked: X({ browY: 16, browIn: -.25, eyeOpen: 1.38, pupil: .55, open: .95, smile: -.25, round: .45, sweat: .7, teeth: .4 }),
  confused: X({ browAsym: .9, browIn: .15, eyeOpen: 1, open: .07, smile: -.25, skew: .6, pupil: .9 }),
  scared: X({ browY: 9, browIn: -.55, eyeOpen: 1.22, pupil: .5, open: .38, smile: -.7, teeth: 1, sweat: 1 }),
  nervous: X({ browY: 4, browIn: -.4, eyeOpen: 1.05, open: .1, smile: -.3, skew: .3, sweat: .9 }),
  worried: X({ browY: 5, browIn: -.5, eyeOpen: 1, open: .05, smile: -.45 }),
  thinking: X({ browAsym: .6, lid: .2, smile: -.1, skew: .5 }),
  sleepy: X({ lid: .55, open: 0, smile: 0 }),
  embarrassed: X({ browIn: -.3, browY: 3, smile: .3, skew: .3, blush: 1, sweat: .5 }),
  disgusted: X({ browIn: .5, lid: .3, smile: -.5, skew: .7, open: .15, teeth: 1 }),
  focused: X({ browIn: .3, lid: .22, smile: -.05 }),
  shouting: X({ browY: 4, browIn: .4, eyeOpen: 1.1, open: 1, smile: .1, round: .2, teeth: 1 }),
};
const ALIASES = { joy: 'happy', joyful: 'happy', mad: 'angry', upset: 'sad', shock: 'shocked', surprise: 'surprised', confusion: 'confused', fear: 'scared', afraid: 'scared', laugh: 'laughing', cry: 'crying', talk: 'talking', celebrate: 'excited', celebrating: 'excited', calm: 'neutral', serious: 'focused', hopeful: 'smile', relieved: 'smile', disappointed: 'sad', heartbroken: 'crying', amazed: 'surprised', stunned: 'shocked', frustrated: 'angry' };
function get(name) { if (!name) return PRESETS.neutral; if (typeof name === 'object') return X(name); const k = ALIASES[name] || name; return PRESETS[k] || PRESETS.neutral; }
function blend(a, b, t) { const o = {}; for (const k in NEUTRAL) o[k] = lerp(a[k], b[k], t); return o; }
function has(name) { return !!(PRESETS[name] || ALIASES[name]); }
// timeline: [{t, expr, blend}] sorted -> face at time t
function at(track, t) {
  if (!track || !track.length) return PRESETS.neutral;
  let cur = get(track[0].expr);
  for (let i = 1; i < track.length; i++) {
    const k = track[i]; if (t < k.t) break;
    const bl = k.blend == null ? .22 : k.blend;
    cur = blend(cur, get(k.expr), smooth(inv(k.t, k.t + bl, t)));
  }
  return Object.assign({}, cur);
}
// natural blinks: every ~3-5 s, seeded per character
function blinkAt(t, seed) {
  const R = rng(seed + 77); let tt = R() * 2;
  while (tt < t + .5) { if (t >= tt && t < tt + .16) { const k = (t - tt) / .16; return Math.sin(k * Math.PI); } tt += 2.6 + R() * 2.8; }
  return 0;
}
FCS.Expr = { PRESETS, NEUTRAL, get, blend, at, has, blinkAt, names: Object.keys(PRESETS) };
})();
