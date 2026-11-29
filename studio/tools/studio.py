"""Football Cartoon Studio — command line (`fcs` on Windows, see fcs.cmd).

  fcs doctor                          check every dependency and say how to fix what is missing
  fcs new <story>                     start stories/<story>/story.json from the template
  fcs autoboard <script.txt> <story>  turn a plain script into a storyboard (story.json) automatically
  fcs catalog                         list locations, actions, expressions, props, fx, overlays, shots, moves
  fcs voice <story> [--engine sapi]   voice every line (cached per line) + word timings
  fcs timeline <story> [--silent]     lay out scenes on the voice clock (silent = estimate, no audio needed)
  fcs lint <story>                    story sense: places the words support, repeated setups, eras, reactions
  fcs validate <story>                check every name a scene uses exists
  fcs review <story>                  stills of the key moments (hook, actions, climax, ending) on one sheet
  fcs stills <story> [s001@50%,...]   render still frames to stories/<story>/previews/
  fcs render <story> [--only s003,s007] [--force] [--workers 6] [--encoder nvenc|x264]
  fcs mix <story>                     voice + sound effects + music -> build/mix.wav (+ subtitles.srt)
  fcs final <story>                   join the scenes, add the mix, normalise loudness -> output/<story>.mp4
  fcs qc <story>                      quality report + contact sheet
  fcs build <story> [--preview]       all of the above in order (preview = silent animatic, no voice)
  fcs shorts <story|video.mp4> [--max 60] [--min 25] [--parts N] [--title ".."] [--dry]
                                      cut a finished video into a 9:16 Shorts series (Part 1, Part 2, ...)
A <story> is a folder name under stories/ or a path.
"""
import json, os, sys, subprocess, shutil, re, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common
STUDIO, REPO = common.STUDIO, common.REPO
TOOLS = os.path.join(STUDIO, 'tools')


def story_path(s):
    if os.path.isdir(s): return os.path.abspath(s)
    p = os.path.join(REPO, 'stories', s)
    if os.path.isdir(p) or not os.path.sep in s: return p
    return os.path.abspath(s)


def node(*args, check=True):
    r = subprocess.run([common.node(), *map(str, args)])
    if check and r.returncode not in (0,): raise SystemExit(r.returncode)
    return r.returncode


def flag(args, name, default=None):
    if f'--{name}' in args:
        i = args.index(f'--{name}')
        return args[i + 1] if i + 1 < len(args) and not args[i + 1].startswith('--') else True
    return default


def doctor():
    ok = True
    def chk(name, good, fix):
        nonlocal ok
        print(f"  [{'ok' if good else '!!'}] {name}" + ('' if good else f'\n       fix: {fix}')); ok = ok and good
    print('Football Cartoon Studio - doctor')
    chk('ffmpeg', bool(shutil.which('ffmpeg')), 'winget install Gyan.FFmpeg   (then open a new terminal)')
    chk('ffprobe', bool(shutil.which('ffprobe')), 'comes with ffmpeg')
    nv = subprocess.run(['ffmpeg', '-hide_banner', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=256x256:r=30:d=0.2', '-c:v', 'h264_nvenc', '-f', 'null', '-'], capture_output=True).returncode == 0 if shutil.which('ffmpeg') else False
    print(f"  [{'ok' if nv else '--'}] NVIDIA NVENC encoder {'available (GPU encoding)' if nv else 'not available: libx264 (CPU) will be used'}")
    nd = shutil.which('node'); ver = subprocess.run(['node', '--version'], capture_output=True, text=True).stdout.strip() if nd else ''
    chk(f'Node.js {ver}', bool(nd) and int(ver.lstrip('v').split('.')[0] or 0) >= 18, 'winget install OpenJS.NodeJS.LTS')
    pw = os.path.isdir(os.path.join(REPO, 'kit', 'node_modules', 'playwright'))
    chk('Playwright (kit/node_modules)', pw, 'run setup.ps1  (or: cd kit; npm install)')
    chrome = any(os.path.isdir(os.path.join(os.environ.get('LOCALAPPDATA', ''), 'ms-playwright', d)) for d in (os.listdir(os.path.join(os.environ.get('LOCALAPPDATA', ''), 'ms-playwright')) if os.path.isdir(os.path.join(os.environ.get('LOCALAPPDATA', ''), 'ms-playwright')) else []) if d.startswith('chromium'))
    chk('Playwright Chromium', chrome, 'cd kit; npx playwright install chromium')
    venv = os.path.join(common.home(), 'venv', 'Scripts', 'python.exe')
    chk(f'Python venv ({venv})', os.path.exists(venv), 'run setup.ps1')
    try:
        import numpy, scipy, soundfile  # noqa
        chk('numpy / scipy / soundfile', True, '')
    except ImportError:
        chk('numpy / scipy / soundfile (run fcs through fcs.cmd so the venv is used)', False, 'run setup.ps1')
    m = common.models_dir()
    chk('Kokoro voice model', os.path.exists(os.path.join(m, 'kokoro-v1.0.onnx')) and os.path.exists(os.path.join(m, 'voices-v1.0.bin')), 'run setup.ps1 (downloads ~350 MB once)  - or use --engine sapi (Windows voices, no download)')
    import glob
    chk('Parakeet word-timing model', bool(glob.glob(os.path.join(m, 'sherpa-onnx-nemo-parakeet*'))), 'run setup.ps1 (downloads ~650 MB once) - without it word timings are estimated')
    try:
        import kokoro_onnx, sherpa_onnx  # noqa
        chk('kokoro-onnx + sherpa-onnx import', True, '')
    except Exception as e:
        chk(f'kokoro-onnx + sherpa-onnx import ({str(e)[:80]})', False, 'run setup.ps1; keep FCS_HOME on a short path (Windows MAX_PATH)')
    for f in ('Anton-Regular.ttf', 'Poppins-Bold.ttf'):
        chk(f'font {f}', os.path.exists(os.path.join(STUDIO, 'engine', 'fonts', f)), 'git checkout studio/engine/fonts')
    nvs = shutil.which('nvidia-smi')
    if nvs:
        g = subprocess.run(['nvidia-smi', '--query-gpu=name,memory.total', '--format=csv,noheader'], capture_output=True, text=True).stdout.strip()
        print(f'  [--] GPU: {g}')
    print('all good' if ok else 'some checks failed (see fixes above)')
    return ok


TEMPLATE = {
    "title": "My football story",
    "voice": {"narrator": "am_michael", "speed": 1.0},
    "music": {"mood": "epic"},
    "cast": [],
    "scenes": [
        {"id": "s001", "act": "hook", "location": "stadium", "env": {"time": "night"}, "lighting": "night",
         "narration": "One kick changed everything.",
         "actors": [{"id": "leo_vargas", "x": .45, "z": .1, "dir": "right", "expr": "determined", "actions": [{"at": "w:kick", "do": "kick", "dur": 1.2}]}],
         "props": [{"type": "ball", "x": .52, "z": .08, "anim": {"type": "kick", "at": "w:kick+0.45", "dur": .8, "to": {"x": 1.3, "z": .5}, "height": 300}}],
         "camera": {"shot": "full", "focus": "leo_vargas", "move": "push_in"},
         "fx": [{"at": "w:kick+0.45", "type": "punch"}]}
    ]
}


def concat_and_mux(sd):
    tl = json.load(open(os.path.join(sd, 'build', 'timeline.json'), encoding='utf8'))
    scenes = os.path.join(sd, 'build', 'scenes')
    missing = [s['id'] for s in tl['scenes'] if not os.path.exists(os.path.join(scenes, s['id'] + '.mp4'))]
    if missing: raise SystemExit(f'scenes not rendered yet: {", ".join(missing)}  ->  fcs render {os.path.basename(sd)}')
    lst = os.path.join(sd, 'build', 'concat.txt')
    with open(lst, 'w', encoding='utf8') as f:
        for s in tl['scenes']: f.write("file '" + os.path.join(scenes, s['id'] + '.mp4').replace('\\', '/').replace("'", "'\\''") + "'\n")
    video = os.path.join(sd, 'build', 'video.mp4')
    common.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-movflags', '+faststart', video])
    mix = os.path.join(sd, 'build', 'mix.wav')
    if not os.path.exists(mix): raise SystemExit('no mix yet: fcs mix ' + os.path.basename(sd))
    A = common.config()['audio']
    p1 = subprocess.run(['ffmpeg', '-hide_banner', '-i', mix, '-af', f"loudnorm=I={A['lufs']}:TP={A['true_peak']}:LRA=11:print_format=json", '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = json.loads(p1[p1.rindex('{'):p1.rindex('}') + 1])
    ln = (f"loudnorm=I={A['lufs']}:TP={A['true_peak']}:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=48000")
    os.makedirs(os.path.join(REPO, 'output'), exist_ok=True)
    slug = re.sub(r'[^a-z0-9]+', '-', os.path.basename(sd).lower()).strip('-')
    out = os.path.join(REPO, 'output', slug + '.mp4')
    common.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', ln, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-t', f"{tl['duration']:.3f}", '-movflags', '+faststart', out + '.part.mp4'])
    os.replace(out + '.part.mp4', out)
    srt = os.path.join(sd, 'build', 'subtitles.srt')
    if os.path.exists(srt): shutil.copy(srt, os.path.join(REPO, 'output', slug + '.srt'))
    d = common.ffprobe_duration(out)
    print(f'final video: {out}  ({d:.2f} s = {d / 60:.2f} min)')
    return out


KEY_ACTIONS = {'kick', 'shoot', 'save', 'celebrate', 'lift_trophy', 'header', 'slide_tackle', 'injured', 'react', 'shocked', 'cry', 'shake_hands', 'hug'}


def review(sd, tl):
    """the original skill's rule: look at stills of the busiest moments before the full render"""
    import glob
    if not os.path.exists(tl):
        import timeline; timeline.build(sd, silent=not os.path.exists(os.path.join(sd, 'audio', 'manifest.json')))
    T = json.load(open(tl, encoding='utf8')); sc = T['scenes']
    pick = []
    def want(i, k, why):
        if 0 <= i < len(sc) and sc[i]['id'] not in [p[0] for p in pick]: pick.append((sc[i]['id'], k, why))
    want(0, .3, 'hook'); want(1, .5, 'hook')
    for i, s in enumerate(sc):
        acts = [x for a in s.get('actors', []) for x in a.get('actions', []) if x.get('do') in KEY_ACTIONS]
        base = [a.get('action') for a in s.get('actors', [])]
        if acts:
            t = min(float(acts[0].get('at', 0) or 0) + .5, s['dur'] - .1); want(i, t / s['dur'], acts[0]['do'])
        elif any((b.get('do') if isinstance(b, dict) else b) in KEY_ACTIONS for b in base): want(i, .5, 'action')
        elif s.get('act') == 'climax': want(i, .5, 'climax')
        elif (i == 0 or s.get('act') != sc[i - 1].get('act')): want(i, .6, 'new chapter')
    want(len(sc) - 1, .7, 'ending')
    pick = pick[:24]
    lst = ','.join(f'{p[0]}@{p[1] * 100:.0f}%' for p in pick)
    out = os.path.join(sd, 'previews')
    node(os.path.join(TOOLS, 'render.cjs'), 'stills', tl, out, lst)
    items = []
    for sid, k, why in pick:
        f = sorted(glob.glob(os.path.join(out, sid + '_*.jpg')), key=os.path.getmtime)
        s = next(x for x in sc if x['id'] == sid)
        if f: items.append({'img': f[-1], 'label': sid, 'sub': f"{why} | {s.get('location')} | {(s.get('intent') or '')[:40]}", 'status': 'ok'})
    ij = os.path.join(out, 'review_items.json'); json.dump(items, open(ij, 'w', encoding='utf8'))
    sheet = os.path.join(out, 'review_sheet.jpg')
    node(os.path.join(TOOLS, 'sheet.cjs'), ij, sheet, '4')
    print(f'review: {len(items)} key moments -> {sheet}  (look at it before the full render)')


def main(argv):
    if not argv or argv[0] in ('-h', '--help', 'help'): print(__doc__); return
    cmd, args = argv[0], argv[1:]
    venv_py = sys.executable
    if cmd == 'doctor': sys.exit(0 if doctor() else 1)
    if cmd == 'catalog':
        node(os.path.join(TOOLS, 'render.cjs'), 'catalog', '-'); return
    if cmd == 'new':
        sd = story_path(args[0]); os.makedirs(sd, exist_ok=True); p = os.path.join(sd, 'story.json')
        if os.path.exists(p): raise SystemExit(f'{p} already exists')
        json.dump(TEMPLATE, open(p, 'w', encoding='utf8'), indent=1); print('created', p); return
    if cmd == 'shorts':
        import shorts
        if not args: raise SystemExit('usage: fcs shorts <story | video.mp4> [--max 60] [--min 25] [--parts N] [--title "..."] [--dry]')
        n = flag(args, 'parts')
        shorts.run(args[0], float(flag(args, 'max', 60)), float(flag(args, 'min', 25)), flag(args, 'title'), int(n) if n else None, bool(flag(args, 'dry'))); return
    if cmd == 'autoboard':
        import autoboard
        sd = story_path(args[1]); os.makedirs(sd, exist_ok=True)
        autoboard.run(args[0], sd, cast=flag(args, 'cast')); return
    sd = story_path(args[0]) if args else None
    if sd and not os.path.exists(os.path.join(sd, 'story.json')): raise SystemExit(f'no story.json in {sd}')
    tl = os.path.join(sd, 'build', 'timeline.json') if sd else None
    if cmd == 'voice':
        import tts; tts.run(sd, flag(args, 'engine'), bool(flag(args, 'force'))); return
    if cmd == 'timeline':
        import timeline
        t, p = timeline.build(sd, bool(flag(args, 'silent'))); print(f"{len(t['scenes'])} scenes, {t['duration']:.1f} s ({t['duration'] / 60:.2f} min) -> {p}"); return
    if cmd == 'validate': node(os.path.join(TOOLS, 'render.cjs'), 'validate', tl); return
    if cmd == 'lint':
        import lint
        ne, _ = lint.run(sd); sys.exit(1 if ne else 0)
    if cmd == 'review':
        review(sd, tl); return
    if cmd == 'stills':
        node(os.path.join(TOOLS, 'render.cjs'), 'stills', tl, os.path.join(sd, 'previews'), args[1] if len(args) > 1 and not args[1].startswith('--') else 'all'); return
    if cmd == 'render':
        extra = []
        for k in ('only', 'workers', 'encoder'):
            v = flag(args, k)
            if v: extra += [f'--{k}', str(v)]
        if flag(args, 'force'): extra.append('--force')
        rc = node(os.path.join(TOOLS, 'render.cjs'), 'scenes', tl, os.path.join(sd, 'build', 'scenes'), *extra, check=False)
        if rc: raise SystemExit(f'some scenes failed: see {os.path.join(sd, "build", "scenes")}\\*.error.txt, fix, then  fcs render {os.path.basename(sd)} --only <ids>')
        return
    if cmd == 'mix':
        import mix; mix.run(sd); return
    if cmd == 'final': concat_and_mux(sd); return
    if cmd == 'qc':
        import qc
        slug = re.sub(r'[^a-z0-9]+', '-', os.path.basename(sd).lower()).strip('-')
        rep = qc.run(sd, os.path.join(REPO, 'output', slug + '.mp4')); sys.exit(1 if rep['failures'] else 0)
    if cmd == 'build':
        t0 = time.time(); preview = bool(flag(args, 'preview'))
        steps = [['lint']] + ([] if preview else [['voice']]) + [['timeline'] + (['--silent'] if preview else []), ['validate'], ['render'] + [a for a in args[1:] if a != '--preview'], ['mix'], ['final'], ['qc']]
        for st in steps:
            print(f'\n=== {st[0]} ===', flush=True)
            r = subprocess.run([venv_py, os.path.abspath(__file__), st[0], sd] + st[1:])
            if r.returncode and st[0] != 'qc': raise SystemExit(f'step "{st[0]}" failed (exit {r.returncode}); fix and re-run: fcs build {os.path.basename(sd)}  (finished steps are cached)')
        print(f'\nbuild finished in {(time.time() - t0) / 60:.1f} min'); return
    print(__doc__); sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1:])
