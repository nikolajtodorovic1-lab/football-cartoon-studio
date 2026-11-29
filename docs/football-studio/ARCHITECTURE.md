# Football Cartoon Studio — architecture and decisions

## 1. What the original repository gave us (analysis)

| Part | What it is | Verdict for long-form 2D |
|---|---|---|
| `skills/stick-figure/engine` | Canvas-2D engine: a page exposes a deterministic `renderFrame(f)`; Playwright drives headless Chromium, grabs JPEGs and pipes them into ffmpeg; shots rendered in parallel segments; Kokoro TTS + Parakeet word alignment; music/SFX synthesised in numpy. 9:16, shots hand-coded in JS. | **Best base.** Deterministic frame rendering, parallel segment rendering, the voice/alignment tools and code-made audio are exactly what long-form needs. |
| `skills/zach-d-films/engine` | three.js 3D people/props, Playwright PNG capture. | 3D look is the wrong style; its local-server render loop and GL flags informed `render.cjs`. |
| `kit/` | `anim.py` (HyperFrames build, contact sheets), `words.py` (Parakeet timings), `setup.sh` (bash), fonts. | `words.py` alignment logic reused (`tools/tts.py`); fonts reused; setup rewritten for Windows. |
| HyperFrames quick skills | spec.json → template.html → HyperFrames → mp4, 4-10 s 9:16 clips. | Not suitable for 5-7 min multi-scene stories (one template, one composition, no per-scene caching). Left untouched. |

Limitations we had to remove: hand-coded shots (not reusable), stick rig (wrong style), 9:16 hard-coded sizes and Instagram safe areas, a single global shot list (no scene caching), bash-only setup (macOS/Linux), audio script hand-edited per reel.

## 2. Decisions

1. **Canvas 2D in headless Chromium, one deterministic frame function** (inherited). Any frame of any scene can be drawn at any time, which gives free parallelism, exact re-renders and transitions that can look into the previous scene.
2. **Data-driven scenes instead of code**: a scene is JSON (`story.json`), interpreted by `engine/director.js`. Code is only for extending the library (`customJs`). This is what makes 40-60 scenes per video practical and editable.
3. **A real character rig** (`engine/character.js`): separate head/face/eyes/brows/nose/mouth/hair/beard/ears/neck/torso/arms/hands/legs/socks/boots and outfits, 3/4-front-back views, all driven by a pose (joint angles) + a numeric face state. Characters are JSON configs (`studio/library/characters`), so a person looks identical in every scene; variants (kid, casual, suit...) share the face.
4. **Numeric expressions and poses**: every expression and action is numbers, so they blend (no popping) and can be layered (talking gestures over idle, mouth flaps over any face).
5. **Word-synced time references**: scene times can name words (`"w:goal+0.3"`). `tools/timeline.py` resolves them against the real voice clock, which keeps narration, acting and sound in sync whatever the voice speed.
6. **Per-line voice, per-scene picture, everything cached**: voice clips are hashed by text+voice+speed; scene videos by a hash of the scene JSON, the characters it uses, the engine code and the encoder. Editing one scene re-renders one scene.
7. **Transitions inside the incoming scene**: the first frames of scene N also draw scene N-1 (extrapolated), so scenes stay independent MP4s and simple `ffmpeg concat -c copy` joins them losslessly.
8. **Depth of field by pre-rendering**: each environment is parallax layers; for every scene the layers are painted once at the needed resolution for the camera's whole path and blurred once (the reference frames' soft backgrounds) — per-frame cost is a few `drawImage`s.
9. **Landscape natively**: 1920×1080 world, shot framing computed from character metrics (wide/full/medium/closeup/ecu...), not crops of a vertical frame.
10. **Audio entirely local**: Kokoro (voices), Parakeet (word timings), Windows SAPI fallback, numpy SFX library, procedural music per mood with crossfades, voice-driven ducking, 2-pass loudnorm to -14 LUFS. No paid API anywhere.
11. **Windows-native**: no bash. `setup.ps1`, `fcs.cmd`, Python tools, Node renderer. The Python env + models live in `%USERPROFILE%\.football-studio` because onnxruntime's DLLs fail to load from deep paths (MAX_PATH) — found and fixed during development. NVENC is used when ffmpeg exposes it, libx264 otherwise. WSL is not needed for anything.

## 3. Module map

```
studio/
  config.json            all tunables (render, style, voice, timing, audio, qc, paths)
  engine/                runs in Chromium
    core.js              math, easing, keyframes, outline/tube primitives
    character.js         the rig + head/face/hair/beard/outfits/hands
    expressions.js       25 blendable expressions, blinks
    actions.js           ~65 body animations, blending, gaits
    props.js             ~45 props (+ held-prop drawer)
    environments.js      18 locations (+ aliases), views, time of day
    camera.js            shot framing, 14 moves, handheld, parallax
    overlays.js          fx (22) and broadcast graphics (13)
    director.js          scene JSON -> drawable scene (actors, moves, speech, props, camera, pre-render)
    compositor.js        boot, scene cache, transitions (8), grade (11 lightings), validation, catalog
  library/               characters/*.json, teams.json (original designs)
  tools/
    studio.py            the `fcs` CLI (doctor, new, autoboard, voice, timeline, stills, render, mix, final, qc, build)
    autoboard.py         script.txt -> storyboard
    timeline.py          story + voice -> timeline (scene clock, word times)
    tts.py / sapi_tts.ps1  voices (Kokoro / Windows SAPI) + alignment (Parakeet)
    render.cjs           parallel scene renderer with cache, failure reports, stills, validation
    sfx.py, music.py, mix.py   sound
    qc.py, sheet.cjs     quality control + contact sheets
stories/<name>/          script.txt, story.json, characters/, audio/, build/, previews/
output/                  finished MP4 + SRT
skills/football-story/   the Claude Code skill
```

## 4. Data flow
`script.txt` → **autoboard** → `story.json` → **voice** (`audio/clips`, `manifest.json`) → **timeline** (`build/timeline.json`: scene start/duration, words, resolved times, characters, teams, audio placements) → **render** (`build/scenes/sNNN.mp4` + `.probe.json`, `.hash`, `.error.txt`) → **mix** (`build/mix.wav`, `subtitles.srt`) → **final** (`output/<name>.mp4`) → **qc** (`build/qc_report.md`, `contact_sheet.jpg`, `previews/`).
