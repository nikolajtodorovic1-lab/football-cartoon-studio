# Extending the library

Everything is a registry on the global `FCS` object, so a story (or a new library file) can add to it without touching the engine.

**Per story**: list files in `story.json` → `"customJs": ["custom.js"]` (paths relative to the story folder). They load after the engine, before the story boots, and are part of each scene's cache hash.

```js
// stories/my_story/custom.js
// a new location: static parallax layers (pre-rendered + blurred per scene) and optional live animation
FCS.ENV.beach = {
  ground: { y0: 1030, y1: 760, s0: 1, s1: .55 }, dof: .8,
  layers(o) { return [
    { depth: .2, blur: 6, draw(ctx) { FCS.EnvPaint.sky(ctx, '#5ab0f0', '#ffe9b0', 700); } },
    { depth: 1, blur: 0, draw(ctx) { ctx.fillStyle = '#f2d59a'; ctx.fillRect(-960, 700, 3840, 800); } },
  ]; },
  live(ctx, t, o, cam, applyCam) { applyCam(.5); /* waves, gulls ... */ },
};
// a new prop (draw at origin = bottom centre, character units: a player is ~590 tall)
FCS.Props.P.surfboard = (ctx, o, t) => { ctx.beginPath(); ctx.ellipse(0, -160, 40, 160, 0, 0, Math.PI * 2); fillStroke(ctx, o.color || '#e0262f', 5); };
// a new action: (lt = seconds since start, d = duration, o = options + {t, seed, dist, talk}) -> partial pose
FCS.Actions.A.salute = (lt, d, o) => ({ armN: [2.4, 2.3], handN: 'open', headTilt: -.05 });
// a new expression (numbers blend with every other expression)
FCS.Expr.PRESETS.cheeky = Object.assign({}, FCS.Expr.NEUTRAL, { smile: .7, skew: .6, lid: .25, browAsym: .6 });
```
Pose fields: `lean bob drop air squash rot headTilt headTurn headNod front look[x,y] armN/armF [shoulder, elbow] legN/legF [hip, knee] handN/handF (fist open wave point thumb hold) footRotN/F`. Angles are radians; arms 0 = hanging, π/2 = forward, π = straight up.

**Permanently**: add to the matching file in `studio/engine/` (and to the catalog in `skills/football-story/SKILL.md`). Characters and teams are JSON in `studio/library/`. Sound effects: add a function to `tools/sfx.py` or drop `<name>.wav` in `studio/assets/audio/sfx/`. Music moods: add a row to `MOODS` in `tools/music.py`.

Check new work with `fcs stills <story> <scene>@50%` and `node studio/dev/snap.cjs studio/dev/charsheet.html out.png expr` (character/expression sheet).
