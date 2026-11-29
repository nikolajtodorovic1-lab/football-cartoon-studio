---
name: football-story
description: Makes a 5 to 7 minute animated 2D football cartoon story for YouTube (16:9, 1920x1080, 30 fps, MP4 + AAC + .srt) from a story idea - bold-outline cartoon players with big white eyes, illustrated stadiums, locker rooms, press rooms and homes, synced narration and dialogue, sound effects and music, all rendered locally on Windows. Use when the user runs /football-story or asks for an animated / cartoon football (soccer) story, player biography, rivalry, comeback or match story video.
---

# /football-story

```
 idea ─► script.txt + "@" shot lines ─► story.json ─► lint ─► review stills ─► voice ─► timeline ─► render ─► mix ─► MP4 ─► QC
           you write (direct every scene)   fcs autoboard  fcs lint  fcs review     fcs voice  fcs timeline fcs render fcs mix  fcs final  fcs qc
```
The engine lives in `studio/` at the repo root (this skill's folder is `skills/football-story`, so the repo root is two levels up).
Everything runs through `fcs.cmd` on Windows (PowerShell): `.\fcs.cmd <command> <story>`; a story is a folder in `stories/`.
First use on a machine: `powershell -ExecutionPolicy Bypass -File setup.ps1`, then `.\fcs.cmd doctor` must say "all good".

## Steps
1. **Understand the request.** Subject, angle (rise, rivalry, comeback, transfer saga, one match), target length (default 6 min), tone. Real players are fine as subjects: build them as *caricatures* (step 4), never copy club crests, sponsor logos or broadcaster graphics - use the generic kits/badges the engine draws.
2. **Facts.** For real events, check names, dates, scores and quotes; hedge anything uncertain ("reportedly"). Never invent quotes and present them as real - dialogue in a cartoon is dramatised, so keep it plausible and in character.
3. **Script** → `stories/<name>/script.txt` (format below). 850-1000 words of narration + dialogue gives 5.5-7 min with the default pacing (Kokoro speaks ~165 wpm; scenes add ~0.7 s of air each). Structure: `# Hook` (0-15 s: the most dramatic moment, a question) → `# Introduction` → `# Background` → `# Development` → `# Conflict` → `# Turning point` → `# Climax` → `# Conclusion`. One idea per sentence, concrete visual verbs (scored, signed, cried, ran, lifted, shook hands) - the storyboarder turns verbs into animation. Show the script to the user before rendering when they are around.
4. **Cast.** Reuse `studio/library/characters/*.json` (17 original characters with kid/casual/suit/coach variants). New or real people: add `stories/<name>/characters/<id>.json` - same schema (see `docs/football-studio/CHARACTERS.md`): skin, head shape, hair style/colour/highlight, beard, brows, nose, eyes, build, outfit (`kit` with a team from `library/teams.json`, `suit`, `casual`, `tracksuit`, `coat`, `keeper`), number, shirtName, voice, variants. One file per person = the same face in every scene.
5. **Direct every scene with a shot line** (the method of `/stick-figure`: each shot is chosen from the *meaning* of its line, never from keywords). In `script.txt`, put one `@` line above the sentences of each scene:
   `@ <location> [night|day|sunset] [crowd|goal|tunnel] [kid] | <cast> | <intent: what we SEE, one sentence>`
   e.g. `@ park sunset kid | hero:kid | little Ivan dives in the mud and laughs` above "Then he dived for his first save, landed in the mud, and laughed."
   - **Location** = where the words say this moment happens. A place changes only when the story moves there. Keep one world per chapter.
   - **Cast** = roles (hero, rival, coach, dad, mum, agent, reporter, president, keeper, fan, teammate, referee, captain) or character ids, `role:variant` for a variant (`hero:kid`, `hero:suit`). Speakers must be in it.
   - **Intent** in visual verbs (shoots, dives, saves, signs, cries, lifts the trophy, shakes hands) - autoboard turns them into actions, so write the action you want to see.
   - **A new idea gets a new setup**: change place, angle, cast or action from the previous scene. The hook starts in action on frame 1.
   Then `.\fcs.cmd autoboard stories/<name>/script.txt <name>` → `story.json`. It obeys every `@` line for location, era and cast, and fills in timing, camera variety, effects and sounds. Scenes without an `@` line are *guessed* from keywords and listed in its output - add lines for them. Hand-edit `story.json` for anything special (see the format below and `stories/pilot_rico/story.json`, fully hand-directed).
6. **Check before spending render time.**
   - `.\fcs.cmd lint <name>`: flags places the lines don't support, the same setup 3× in a row (or 5× overall), a kid/adult mix-up, scenes where nobody reacts, a hook without action, speakers not on screen. Fix every WARN or decide it is intended.
   - `.\fcs.cmd review <name>` (makes a silent timeline if needed): stills of the hook, every key action, the climax, each new chapter and the ending → `previews/review_sheet.jpg`. **Look at it** - faces visible, nobody cut off, the action readable, the right place and age - and fix what is wrong before going on. `.\fcs.cmd stills <name> s012@30%` for any other moment.
7. **Voice.** `.\fcs.cmd voice <name>` (Kokoro, local, per-line cache; `--engine sapi` uses the built-in Windows voices). Then `.\fcs.cmd timeline <name>` puts every scene on the real voice clock and resolves word times.
8. **Render + mix + final.** `.\fcs.cmd render <name>` (parallel, cached per scene, NVENC when present), `.\fcs.cmd mix <name>`, `.\fcs.cmd final <name>` → `output/<name>.mp4` + `.srt`. Or all at once: `.\fcs.cmd build <name>`.
9. **QC.** `.\fcs.cmd qc <name>` → `build/qc_report.md` + `build/contact_sheet.jpg`. Read both. Fix failures, then `.\fcs.cmd render <name> --only s014,s022` and `.\fcs.cmd final <name>` (only the changed scenes re-render). Never hand over a video with QC failures without saying so.
10. **Deliver** `output/<name>.mp4` (+ `.srt` for YouTube captions) with its length and the QC summary.

## script.txt
```
TITLE: The Kid From Sao Miguel
CAST: hero=rico_mendoza, rival=marco_silva, coach=coach_romano, dad=dad_carlos, mum=mum_elena, agent=agent_mendes, reporter=journalist_amy
MUSIC: epic            (epic | upbeat | tense | sad | triumph | mystery | calm)
VOICE: am_michael      (narrator voice)
# Hook
@ stadium night | hero, rival | Rico stands over the ball, the crowd roaring behind him
Narration sentence. Another sentence.
@ home night kid | hero:kid, dad | dad comes home tired and asks Rico about practice
His father worked two jobs.
DAD: Dialogue is ROLE: text - spoken in that character's own voice, with lip sync.
```
Every scene starts at an `@` line and runs until the next `@` line or `# Section`.
Roles: hero, rival, coach, dad, mum, agent, reporter, president, keeper, fan, teammate, referee, captain.

## story.json scene format (all times can be seconds or word-synced)
```json
{ "id": "s012", "act": "climax", "location": "stadium", "env": {"time": "night", "view": "goal", "crowd": ["#d8262c","#fff"]},
  "lighting": "night", "transition": "whip", "hold": 0.6,
  "lines": [ {"narration": "He struck it first time."}, {"speaker": "coach_romano", "text": "Yes!"} ],
  "actors": [ { "id": "rico_mendoza", "variant": "kid", "x": 0.3, "z": 0.1, "dir": "right", "expr": "determined",
               "action": "idle", "look": "ivan_keeper", "hold": {"N": "trophy"},
               "actions": [ {"at": "w:struck-0.45", "do": "kick", "dur": 1.2}, {"at": "seg:1", "do": "celebrate", "style": "knee_slide", "to": {"x": 0.6}} ],
               "exprs": [ {"at": "w:first", "expr": "excited"} ] } ],
  "props": [ {"type": "ball", "x": 0.37, "z": 0.08, "anim": {"type": "shot", "at": "w:struck", "dur": 0.6, "to": {"x": 0.7, "z": 0.7}, "height": 300}} ],
  "camera": { "keys": [ {"at": 0, "shot": "wide", "move": "push_in"}, {"at": "w:first", "shot": "closeup", "focus": "rico_mendoza", "move": "slow_push"} ] },
  "fx": [ {"at": "w:struck", "type": "punch"}, {"at": "w:struck+0.5", "type": "speedlines"} ],
  "overlays": [ {"type": "scoreboard", "at": 0, "teams": [{"name":"AUR","color":"#d8262c"},{"name":"POR","color":"#1d2a6b"}], "score": [1,0], "clock": "90:00", "goalAt": "w:struck+0.6"} ],
  "sfx": [ {"at": "w:struck+0.55", "name": "net"} ] }
```
- **Time references**: `1.5` (seconds into the scene), `"w:goal"` (first spoken "goal"), `"w:goal#2"`, `"w:goal+0.3"`, `"w:goal.end"`, `"seg:1"` / `"seg:1.end"` (a line), `"end-0.5"`, `"40%"`. Use word times for anything the narration names - that is what keeps picture and voice in sync.
- **Positions**: `x` 0..1 across the base frame (negative or >1 = off screen, for entrances), `z` 0 (front) .. 1 (far back). `dir`: right | left | camera | back. Moving: any action with `"to": {"x", "z"}` (walk/run/dribble/jog/limp/celebrate) - speed, gait and facing are automatic, the camera tracks a moving focus.
- `.\fcs.cmd catalog` prints every valid name. Current library:
  - **locations** stadium (views: pitch, crowd, goal, tunnel; time day/night), training, park, street, home, locker_room, press_room, office, airport, hotel, restaurant, hospital, stage (awards / trophy), tv_studio, bus (parade), desk (object close-ups, calendar), sky (flights), flat (sunburst title backdrop)
  - **actions** idle talk walk run jog dribble kick shoot pass header save slide_tackle juggle train celebrate(style: fist_pump | arms_up | airplane | knee_slide | jump_spin) cheer jump react shocked scared look_around turn_head look_back face_camera point wave thumbs_up clap shrug hands_on_head facepalm think sad cry angry laugh nod shake_head sit sit_talk stand_up kneel lie injured limp lift_trophy hold hold_up phone write shake_hands hug bow dance stretch pray hands_on_hips arms_crossed
  - **expressions** neutral talking happy smile proud smug laughing excited sad crying angry furious determined surprised shocked confused scared nervous worried thinking sleepy embarrassed disgusted focused shouting
  - **props** ball goal cone corner_flag boots whistle card trophy golden_ball golden_boot medal podium tv_camera photo_camera microphone mic_cluster tv newspaper contract pen phone laptop suitcase scarf coffee envelope money crutches table chair bench sofa seat_row bed monitor plant bus car plane flag banner calendar (with a `picture` of characters inside, like a flashback page)
  - **prop anims** kick shot pass roll throw bounce juggle dribble pop drop spin slide float
  - **shots** wide establishing full medium medium_close closeup ecu two_shot group low_angle high_angle over_shoulder; **moves** static drift push_in slow_push pull_out pan_left pan_right tilt_up tilt_down crane_up orbit dolly_zoom track
  - **fx** punch shake zoom flash dip confetti speedlines burst exclaim question hearts stars sweat_drops anger zzz spotlight rain snow fireworks smoke vignette_pulse
  - **overlays** title (bottom banner with flags) date (typewriter place/year) lower_third (name tag) scoreboard stat (counting number) chapter newspaper quote caption travel (plane from A to B) speech logo
  - **lighting** day indoor warm night sunset dramatic cold golden flashback tense dream; **transitions** cut whip dissolve fade zoom wipe flash iris
  - **sfx** (auto-added for whips, kicks, punches, crowds, flashes, chapters...) whoosh whip swish kick ball_bounce net whistle final_whistle crowd_ambience crowd_roar crowd_cheer crowd_gasp crowd_boo applause camera_shutter camera_flashes pop boing ding sparkle impact sting riser heartbeat footsteps door phone_ring scribble plane engine cash record_scratch tick clock drumroll fanfare punch thud glass bell slide. Drop a WAV/MP3 with the same name into `studio/assets/audio/sfx/` to replace one.
- **Music**: `"music": {"mood": "epic"}` or per scene `"sections": [{"scene": "s010", "mood": "tense"}]`, or your own track `{"file": "audio/theme.mp3"}`; ducked under the voice automatically. Without sections the mood follows each scene's `act`.
- **New things**: a story may add `customJs: ["custom.js"]` registering `FCS.ENV.myplace`, `FCS.Props.P.myprop`, `FCS.Actions.A.mymove` (see `docs/football-studio/EXTENDING.md`).

## Style rules (the look of the reference frames)
- Thick black outlines on everything; flat colours with one soft shade side; big white eyes with small pupils, a hooked nose, cheek line; heads large, bodies slim. Characters come only from the character system - never draw a one-off person in custom code.
- Backgrounds stay illustrated and get softer (depth of field) in closer shots; stadiums are crowds of colour with ad boards (generic text only, `boardText`), lens flares on stadium/stage scenes.
- Every scene moves: a camera move, idle breathing/blinks, reactions on key words. Change setup every 4-8 s; a scene longer than ~10 s needs a second camera key. Hook and climax get punches, speed lines, crowd roars; sad beats get `dramatic` lighting and slow pushes.
- Text on screen is short and bold (Anton): dates, scores, numbers, headlines, chapter cards. No real logos, crests or watermarks.
- Audio: narration is the spine; dialogue in character voices; SFX under the voice; music ducked; final at -14 LUFS.
