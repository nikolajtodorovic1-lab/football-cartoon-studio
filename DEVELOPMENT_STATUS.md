# Football Cartoon Studio — development status

Last updated: 2026-11-29. Machine: Windows 11 Pro, RTX 4070 (12 GB), 24 threads, Node 24, Python 3.14, ffmpeg 8.0.1.

## Done and tested
| Phase | What | How it was tested |
|---|---|---|
| 1 Analysis | Repo analysed; stick-figure canvas engine + voice tools chosen as base; HyperFrames quick skills and three.js engine left untouched. See `docs/football-studio/ARCHITECTURE.md`. | — |
| 2 Visual foundation | Character rig (3/4, front, back views; 15 hair styles; beards; 6 outfit types; kits from team JSON; hands; held props), 25 blendable expressions, 18 locations with parallax + pre-rendered depth of field, 11 lightings, camera shots/moves. | Expression sheet + character lineup (`studio/dev/charsheet.html`), 2-player test scene `stories/test_two_players`. |
| 3 Animation | ~65 actions with blending: walk/run/dribble gaits tied to distance, kick/save/header, celebrations (5 styles), reactions, sit, lie, injured, lift_trophy...; lip flaps from word timings; blinks; talking gestures. | Walk filmstrip, kick/knee-slide/keeper-dive stills in the pilot. |
| 4 Story + audio | `autoboard` (script → storyboard), word-synced time refs, Kokoro TTS + Parakeet alignment (per-line cache), SAPI fallback, 45 synthetic SFX, procedural music in 7 moods with crossfades, ducking, 2-pass loudnorm, SRT export. | 75-line and 73-line stories voiced; Parakeet matched 95-100 % of words. |
| 5 Long-form render | Parallel scene renderer (8 workers, NVENC), per-scene cache, failure files, concat + mux, QC with contact sheets. | Pilot `pilot_rico` 44.9 s: built in 88 s, QC 0 failures. Scene cache verified (unchanged scenes skipped). |
| 6 Full production | Two different 5-7 min stories built end to end. | `kid_from_sao_miguel` 5.67 min, 50 scenes (autoboard + hand-directed hook and ending), QC 0 failures / 2 warnings. `wall_of_grunwald` 5.31 min, 44 scenes (pure autoboard), QC 0 failures / 1 warning. Incremental re-render verified: 17 of 50 scenes in 60 s, 1 of 50 in 15 s. QC caught real defects along the way (keeper dives leaving a medium shot, camera not tracking a knee slide), all fixed. |
| 7 Skill + docs | `skills/football-story/SKILL.md`, `fcs.cmd`, `setup.ps1` (+ skill junction), docs. | `setup.ps1` + `fcs doctor` run clean on this machine. |

Rendering speed measured here: 59-80 frames/s (8 workers, NVENC) → ~2.5 min of rendering per 6 min of video.

## Story direction (added after the first full videos)
The first autoboard picked places and cast from single keywords ("landed in the mud" → airport; 11 identical keeper shots). Fixed the way `/stick-figure` works - every shot is chosen from what its line means:
- **Shot lines** in `script.txt`: `@ location [night|crowd|goal|kid…] | cast | intent` above each scene. Autoboard obeys them for location, era and cast; keywords only fill the details. Scenes without one are listed as "guessed".
- **`fcs lint`**: flags locations the lines don't support, repeated setups, kid/adult mix-ups, scenes where nobody reacts, hooks without action, speakers not on screen. Runs first in `fcs build`; errors stop the build.
- **`fcs review`**: stills of the hook, key actions, climax, new chapters and ending on one sheet, to look at before rendering.
- Keyword fallback tightened to phrases (`flew to`, `landed in` but not `landed in the mud`); a keeper scene needs an explicit save/dive/fumble.
Tested on a 4-scene shot-list script (lint clean, review sheet correct). On the existing stories, lint flags the airport scene and the 11× keeper shot in `wall_of_grunwald`. The two long stories have **not** been re-boarded or re-rendered with shot lines yet.

## Shorts series (`fcs shorts`; the skill is its own repo: https://github.com/nikolajtodorovic1-lab/football-shorts)
Cuts a finished video into 9:16 parts labelled "PART N", with the video centred over a blurred copy of itself. For our stories, every part ends at a scene end (chapter ends preferred). For any other MP4, every part ends at a voice pause, found in the speech band relative to the video's own speech level, with sentence-length pauses preferred.
Tested on `lamine_yamal` (339 s -> 7 parts of 36-59 s, 50 s to render with NVENC): no spoken word crosses a cut, and parts 2-7 open on their own scene. Parts that start on a transition hold the first clean frame. Also tested on a renamed copy without scene data: 7 parts, every cut at a sentence end.

## Known issues / limits (honest)
- **Autoboard is heuristic.** It produces a complete, valid storyboard, but story-telling quality depends on refining the key scenes (hook, goals, climax, ending) by hand or by Claude through the skill. Seen in `wall_of_grunwald` (unrefined on purpose): the keeper rule fires on every stadium sentence mentioning goals/penalties, so ~12 scenes reuse the same wide striker-vs-keeper setup; "landed in the mud" sent two childhood scenes to the airport; the bus parade became a street. Compare `kid_from_sao_miguel`, whose hook and ending were directed by hand.
- SAPI fallback voice tested (word timings from the engine); Kokoro is the tested default.
- **Characters are vector caricatures from one rig**: very consistent, but every pose is generated from joint angles; complex interactions (hugs, tackles between two bodies, lifting a person) are approximations.
- The knee-slide pose reads as kneeling slightly above the ground; the "wave" hand is small at wide shots.
- Crowds are coloured dots (like the references' blurred stands), not individual animated people.
- Kokoro voices are English; other languages need a Kokoro voice for that language (`voice.lang`) or SAPI voices.
- Music is procedural (royalty-free by construction); for a signature theme use `"music": {"file": ...}`.
- Not tested: macOS/Linux with these new tools (they are cross-platform Python/Node, but `fcs.cmd`/`setup.ps1` are Windows-only — call `python studio/tools/studio.py` directly elsewhere).

## Next steps
1. More hand-authored scene templates (goal sequence, penalty shootout, transfer announcement, press clash) that autoboard can drop in whole.
2. Two-character interaction actions (hug, handshake pair, tackle pair) with shared timing.
3. More hair/face presets for caricatures; a character-builder preview page.
4. Optional burned-in captions styles; thumbnail generator from the best still.

## Commands to continue
```powershell
.\fcs.cmd doctor
.\fcs.cmd build pilot_rico
.\fcs.cmd autoboard stories\<new>\script.txt <new>; .\fcs.cmd timeline <new> --silent; .\fcs.cmd stills <new> all
.\fcs.cmd build <new>
.\fcs.cmd render <new> --only s012; .\fcs.cmd final <new>; .\fcs.cmd qc <new>
```
