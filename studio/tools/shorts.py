"""Football Cartoon Studio — cut a long-form video into a vertical YouTube Shorts series (Part 1, Part 2, ...).

  fcs shorts <story | video.mp4> [--max 60] [--min 25] [--title "text"] [--parts 5] [--dry]

* Cut points: for a story built here, every part ends where a scene ends (the narration of that scene is
  finished and its hold has played), preferring the end of a chapter. For any other MP4, parts end in a pause
  in the voice (speech band, relative to the video's own speech level), so no part stops mid-sentence.
  The standalone skill version of this tool: https://github.com/nikolajtodorovic1-lab/football-shorts
* Layout (1080x1920): the long-form video is centred at full width over a blurred, darkened copy of itself,
  with a big "PART N" label above it (and an optional title above that).
* Output: output/shorts/<name>/<name>_part01.mp4 ... + parts.txt (times and the first line of each part).
"""
import json, os, re, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common

W, H = 1080, 1920
SHORTS_LIMIT = 180.0       # YouTube Shorts maximum length (seconds)
FONT = os.path.join(common.STUDIO, 'engine', 'fonts', 'Anton-Regular.ttf')


def ffprobe_size(path):
    o = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path],
                       capture_output=True, text=True).stdout.strip().split(',')
    return int(o[0]), int(o[1])


def has_nvenc():
    return subprocess.run(['ffmpeg', '-hide_banner', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=256x256:r=30:d=0.2',
                           '-c:v', 'h264_nvenc', '-f', 'null', '-'], capture_output=True).returncode == 0


# ---------------------------------------------------------------- where a part may end
def boundaries_from_story(story_dir):
    """scene ends on the final video's clock: [(time, is_chapter_end, first words of the next scene)]"""
    tl = json.load(open(os.path.join(story_dir, 'build', 'timeline.json'), encoding='utf8'))
    sc = tl['scenes']; out = []
    for i, s in enumerate(sc):
        end = s['start'] + s['dur']
        nxt = sc[i + 1] if i + 1 < len(sc) else None
        chapter = nxt is not None and nxt.get('act') != s.get('act')
        out.append((round(end, 3), chapter))
    texts = [(s['start'], ' '.join(seg.get('text', '') for seg in s.get('segments', []))) for s in sc]
    # transitions are rendered inside the incoming scene, so its first frames still show the previous scene
    TR = {'cut': 0, 'whip': .36, 'dissolve': .5, 'fade': .8, 'zoom': .45, 'wipe': .5, 'flash': .3, 'iris': .7}
    def tr_dur(s):
        t = s.get('transition'); t = t if isinstance(t, dict) else {'type': t or 'cut'}
        return float(t.get('dur', TR.get(t.get('type') or 'cut', 0)))
    trans = {round(s['start'], 3): tr_dur(s) for s in sc}
    return out, texts, trans


def boundaries_from_silence(video, total):
    """pauses in the voice: music and crowd noise never go fully silent, so silence is measured in the speech band
    and relative to this video's own speech level. Returns the middle of every pause of 0.3 s or more."""
    import numpy as np
    sr, hop = 16000, 0.02
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vn', '-ac', '1', '-ar', str(sr), '-af', 'highpass=f=300,lowpass=f=3400',
                          '-f', 's16le', '-'], capture_output=True).stdout
    x = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
    n = int(sr * hop); frames = len(x) // n
    db = 10 * np.log10(np.mean(x[:frames * n].reshape(frames, n) ** 2, axis=1) + 1e-10)
    db = np.convolve(db, np.ones(5) / 5, mode='same')                 # 100 ms smoothing: gaps inside words do not count
    speech = np.percentile(db, 75)
    quiet = db < speech - 12
    out, i = [], 0
    while i < frames:
        if quiet[i]:
            j = i
            while j < frames and quiet[j]: j += 1
            if (j - i) * hop >= 0.3: out.append((round((i + j) / 2 * hop, 3), min(1.0, ((j - i) * hop - 0.3) / 0.5)))   # longer pause = sentence/chapter end
            i = j
        else: i += 1
    out.append((round(total, 3), False))
    return out


def plan_parts(bounds, total, mx, mn, parts=None, bonus=0.35):
    """greedy: from each start, end at the best boundary between min and max (chapter ends, long pauses and longer parts win)"""
    if parts: mx = max(mn + 1, min(SHORTS_LIMIT, total / parts * 1.25)); mn = max(10, total / parts * 0.7)
    cuts, start = [], 0.0
    while total - start > 0.5:
        if total - start <= mx: cuts.append((start, total)); break
        cand = [(t, ch) for t, ch in bounds if mn <= t - start <= mx]
        if not cand:   # no clean cut in range: take the first boundary after the minimum, never a mid-sentence cut
            later = [(t, ch) for t, ch in bounds if t - start > mn]
            t = later[0][0] if later else total
        else:
            t = max(cand, key=lambda c: (c[0] - start) / mx + bonus * float(c[1]))[0]   # weight: 1 = chapter end / long pause
        cuts.append((start, t)); start = t
    # a tiny last part joins the previous one when that still fits a Short
    if len(cuts) > 1 and cuts[-1][1] - cuts[-1][0] < mn and cuts[-1][1] - cuts[-2][0] <= SHORTS_LIMIT:
        cuts[-2:] = [(cuts[-2][0], cuts[-1][1])]
    return cuts


# ---------------------------------------------------------------- render one part
def esc_text(s):
    return s.replace('\\', '\\\\').replace("'", "’").replace('%', '\\%').replace(':', '\\:')


def render_part(video, a, b, n, out, title, tmp, nvenc, src_w, src_h, skip=0.0):
    fg_h = int(round(W * src_h / src_w / 2) * 2)
    top = (H - fg_h) // 2
    label_y = max(60, top - 230)
    with open(os.path.join(tmp, f'label{n}.txt'), 'w', encoding='utf8') as f: f.write(f'PART {n}')
    draw = [f"drawtext=fontfile=Anton-Regular.ttf:textfile=label{n}.txt:fontsize=170:fontcolor=white:borderw=12:bordercolor=0x11131c"
            f":shadowx=8:shadowy=10:shadowcolor=black@0.6:x=(w-text_w)/2:y={label_y}"]
    if title:
        with open(os.path.join(tmp, f'title{n}.txt'), 'w', encoding='utf8') as f: f.write(title.upper())
        draw.append(f"drawtext=fontfile=Anton-Regular.ttf:textfile=title{n}.txt:fontsize=64:fontcolor=0xffd23a:borderw=7:bordercolor=0x11131c"
                    f":x=(w-text_w)/2:y={label_y - 110}")
    dur = b - a
    # skip > 0: the part starts on a transition from a scene that is not in this part - hold the first clean frame instead
    vin = f"[1:v]tpad=start_duration={skip:.3f}:start_mode=clone[v0];[v0]" if skip else "[0:v]"
    fc = (f"{vin}split=2[a][b];"
          f"[a]scale={W // 4}:{H // 4}:force_original_aspect_ratio=increase,crop={W // 4}:{H // 4},boxblur=7:2,scale={W}:{H},eq=brightness=-0.18:saturation=1.15[bg];"
          f"[b]scale={W}:{fg_h}:flags=lanczos[fg];"
          f"[bg][fg]overlay=0:{top},{','.join(draw)},format=yuv420p[v];"
          f"[0:a]afade=t=in:d=0.08,afade=t=out:st={max(0, dur - 0.4):.3f}:d=0.4[aout]")
    enc = ['-c:v', 'h264_nvenc', '-preset', 'p5', '-rc', 'vbr', '-cq', '21', '-b:v', '0'] if nvenc else ['-c:v', 'libx264', '-preset', 'medium', '-crf', '19']
    extra = ['-ss', f'{a + skip:.3f}', '-i', os.path.abspath(video)] if skip else []
    cmd = ['ffmpeg', '-hide_banner', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-i', os.path.abspath(video), *extra, '-t', f'{dur:.3f}',
           '-filter_complex', fc, '-map', '[v]', '-map', '[aout]', *enc, '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', os.path.abspath(out)]
    r = subprocess.run(cmd, cwd=tmp, capture_output=True, text=True)
    if r.returncode: raise SystemExit(f'ffmpeg failed on part {n}:\n{r.stderr[-1500:]}')


# ---------------------------------------------------------------- main
def resolve(arg):
    """story name / story folder / output mp4 -> (video, story_dir or None, name)"""
    if arg.lower().endswith('.mp4') and os.path.exists(arg):
        video = os.path.abspath(arg); name = os.path.splitext(os.path.basename(video))[0]
        for d in os.listdir(os.path.join(common.REPO, 'stories')):   # one of ours? then we know its scenes
            slug = re.sub(r'[^a-z0-9]+', '-', d.lower()).strip('-')
            if slug == name and os.path.exists(os.path.join(common.REPO, 'stories', d, 'build', 'timeline.json')):
                return video, os.path.join(common.REPO, 'stories', d), name
        return video, None, name
    sd = arg if os.path.isdir(arg) else os.path.join(common.REPO, 'stories', arg)
    if not os.path.isdir(sd): raise SystemExit(f'not a story or an .mp4 file: {arg}')
    name = re.sub(r'[^a-z0-9]+', '-', os.path.basename(os.path.abspath(sd)).lower()).strip('-')
    video = os.path.join(common.REPO, 'output', name + '.mp4')
    if not os.path.exists(video): raise SystemExit(f'{video} does not exist yet - run fcs build {arg} first')
    return video, sd, name


def run(arg, mx=60.0, mn=25.0, title=None, parts=None, dry=False):
    video, sd, name = resolve(arg)
    total = common.ffprobe_duration(video)
    texts, trans = [], {}
    if sd:
        bounds, texts, trans = boundaries_from_story(sd); how = 'scene ends'
    else:
        bounds = boundaries_from_silence(video, total); how = 'pauses in the soundtrack'
    cuts = plan_parts(bounds, total, mx, mn, parts, 0.35 if sd else 0.9)   # without scenes, a long pause matters more than length
    print(f'{os.path.basename(video)}: {total:.1f} s -> {len(cuts)} parts, cut at {how}')
    out_dir = os.path.join(common.REPO, 'output', 'shorts', name)
    lines = []
    for i, (a, b) in enumerate(cuts, 1):
        first = next((t for s, t in texts if s >= a - 0.01), '') if texts else ''
        lines.append(f'Part {i}: {a:7.2f} - {b:7.2f}  ({b - a:5.1f} s)  {first[:70]}')
        print('  ' + lines[-1])
    if dry: return cuts
    os.makedirs(out_dir, exist_ok=True)
    tmp = os.path.join(out_dir, '_tmp'); os.makedirs(tmp, exist_ok=True)
    shutil.copy(FONT, os.path.join(tmp, 'Anton-Regular.ttf'))
    nv = has_nvenc(); sw, sh = ffprobe_size(video)
    for i, (a, b) in enumerate(cuts, 1):
        out = os.path.join(out_dir, f'{name}_part{i:02d}.mp4')
        skip = next((d for t, d in trans.items() if abs(t - a) < 0.02), 0) if i > 1 else 0
        render_part(video, a, b, i, out, title, tmp, nv, sw, sh, skip)
        print(f'  wrote {out}  ({common.ffprobe_duration(out):.1f} s)')
    shutil.rmtree(tmp, ignore_errors=True)
    open(os.path.join(out_dir, 'parts.txt'), 'w', encoding='utf8').write('\n'.join(lines) + '\n')
    print(f'{len(cuts)} shorts -> {out_dir}')
    return cuts


if __name__ == '__main__':
    a = sys.argv[1:]
    def flag(k, d=None):
        return a[a.index(k) + 1] if k in a else d
    run(a[0], float(flag('--max', 60)), float(flag('--min', 25)), flag('--title'), int(flag('--parts')) if flag('--parts') else None, '--dry' in a)
