"""Football Cartoon Studio — timeline builder.

story.json (what Claude writes) + audio/manifest.json (what tts.py made) -> build/timeline.json (what the renderer
and the mixer read). It
  * lays every scene's voice lines end to end and derives each scene's start and duration from the real audio,
  * gives every word a scene-relative time, so actions can be pinned to words ("at": "w:goal"),
  * resolves every time reference ("w:goal", "w:goal#2+0.2", "seg:1", "seg:1.end", "end-0.5", "40%") to seconds,
  * pulls the characters and teams the story uses out of the library (story-local characters override them).
Without audio (--silent, or before the voice exists) durations are estimated from the text, so the
storyboard can be previewed before any voice is generated.
"""
import json, os, re, sys, copy, hashlib
STUDIO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common

WPS = 2.55          # words per second, estimate for silent previews (Kokoro at speed 1.0 is ~2.5-2.7)
TIME_KEYS = {'at', 'until', 'goalAt', 'holdAt', 'holdUntil'}


def norm(w):
    return re.sub(r'[^a-z0-9]', '', w.lower())


def segments_of(scene):
    """the spoken lines of a scene, in order: [{'kind','speaker','text'}]"""
    if scene.get('lines'):
        out = []
        for L in scene['lines']:
            if isinstance(L, str):
                out.append({'kind': 'narration', 'speaker': None, 'text': L})
            elif 'narration' in L:
                out.append({'kind': 'narration', 'speaker': None, 'text': L['narration'], 'voice': L.get('voice')})
            else:
                out.append({'kind': 'dialogue', 'speaker': L.get('speaker'), 'text': L.get('text', ''), 'voice': L.get('voice')})
        return [s for s in out if s['text'].strip()]
    out = []
    if scene.get('narration'):
        out.append({'kind': 'narration', 'speaker': None, 'text': scene['narration']})
    for d in scene.get('dialogue', []) or []:
        out.append({'kind': 'dialogue', 'speaker': d.get('speaker'), 'text': d.get('text', ''), 'voice': d.get('voice')})
    return [s for s in out if s['text'].strip()]


def voice_for(seg, story, chars):
    cfg = common.config()
    if seg.get('voice'):
        return seg['voice']
    if seg['kind'] == 'narration':
        return (story.get('voice') or {}).get('narrator') or cfg['voice']['narrator']
    c = chars.get(seg['speaker']) or {}
    return c.get('voice') or cfg['voice']['dialogue_default']


def clip_key(text, voice, speed, engine):
    return hashlib.sha1(f'{engine}|{voice}|{speed}|{text.strip()}'.encode('utf8')).hexdigest()[:16]


def estimate_words(text, dur=None):
    ws = text.split()
    if not ws:
        return [], 0.0
    weights = [max(1, len(re.findall(r'[aeiouy]+', w.lower()))) + (0.6 if re.search(r'[.,;:!?]$', w) else 0) for w in ws]
    total = dur if dur else sum(weights) / (WPS * 1.45)
    k = total / sum(weights)
    out, t = [], 0.0
    for w, wt in zip(ws, weights):
        d = wt * k
        out.append({'w': w, 's': round(t, 3), 'e': round(t + d * .92, 3)})
        t += d
    return out, total


def resolve_time(v, scene):
    if isinstance(v, (int, float)) or v is None:
        return v
    s = str(v).strip()
    dur = scene['dur']
    m = re.match(r'^(.*?)([+-]\d+(?:\.\d+)?)$', s)
    off = 0.0
    if m and not s.startswith('end') and m.group(1) and not re.match(r'^-?\d', s):
        s, off = m.group(1), float(m.group(2))
    if s.endswith('%'):
        return round(dur * float(s[:-1]) / 100 + off, 3)
    if s.startswith('end'):
        return round(dur + (float(s[3:]) if s[3:] else 0) + off, 3)
    mw = re.match(r'^w(?:ord)?:([^#]+?)(?:#(\d+))?(\.end)?$', s)
    if mw:
        tgt, n, end = norm(mw.group(1)), int(mw.group(2) or 1), bool(mw.group(3))
        if tgt.isdigit() and mw.group(1).strip().isdigit() and s.startswith('word:'):
            i = int(tgt)
            if 0 <= i < len(scene['words']):
                w = scene['words'][i]
                return round((w['e'] if end else w['s']) + off, 3)
        for w in scene['words']:
            if norm(w['w']) == tgt:
                n -= 1
                if n == 0:
                    return round((w['e'] if end else w['s']) + off, 3)
        # prefix match as a fallback ("w:champion" finds "champions")
        for w in scene['words']:
            if norm(w['w']).startswith(tgt):
                return round((w['e'] if end else w['s']) + off, 3)
        raise ValueError(f"scene {scene['id']}: word '{mw.group(1)}' is not in its lines")
    ms = re.match(r'^seg:(\d+)(\.end)?$', s)
    if ms:
        i = int(ms.group(1))
        if i >= len(scene['segments']):
            raise ValueError(f"scene {scene['id']}: seg:{i} does not exist")
        sg = scene['segments'][i]
        return round((sg['e'] if ms.group(2) else sg['s']) + off, 3)
    try:
        return round(float(s) + off, 3)
    except ValueError:
        raise ValueError(f"scene {scene['id']}: cannot read the time '{v}'")


def resolve_all(obj, scene):
    if isinstance(obj, dict):
        for k, v in list(obj.items()):
            if k in TIME_KEYS and isinstance(v, str):
                obj[k] = resolve_time(v, scene)
            else:
                resolve_all(v, scene)
    elif isinstance(obj, list):
        for v in obj:
            resolve_all(v, scene)


def used_characters(story):
    ids = set(story.get('cast', []))
    for sc in story['scenes']:
        for a in sc.get('actors', []):
            ids.add(a['id'])
        for p in sc.get('props', []):
            for a in (p.get('picture') or {}).get('actors', []):
                ids.add(a['id'])
        for L in sc.get('lines', []) or []:
            if isinstance(L, dict) and L.get('speaker'):
                ids.add(L['speaker'])
        for d in sc.get('dialogue', []) or []:
            if d.get('speaker'):
                ids.add(d['speaker'])
    return ids


def build(story_dir, silent=False, out=None):
    story_path = os.path.join(story_dir, 'story.json')
    story = json.load(open(story_path, encoding='utf8'))
    cfg = common.config()
    lib = common.load_library(story_dir)
    chars = {}
    missing = []
    for cid in sorted(used_characters(story)):
        if cid in lib['characters']:
            chars[cid] = lib['characters'][cid]
        else:
            missing.append(cid)
    if missing:
        raise SystemExit(f"characters not in the library: {', '.join(missing)}\n"
                         f"add them to library/characters/ or {story_dir}/characters/ (see docs/football-studio/CHARACTERS.md)")
    manifest_path = os.path.join(story_dir, 'audio', 'manifest.json')
    manifest = {} if silent or not os.path.exists(manifest_path) else json.load(open(manifest_path, encoding='utf8'))
    vcfg = dict(cfg['voice']); vcfg.update(story.get('voice') or {})
    engine, speed = vcfg.get('engine', 'kokoro'), vcfg.get('speed', 1.0)
    T = cfg['timing']
    scenes, voice_track, t_abs, estimated = [], [], 0.0, 0
    for i, sc0 in enumerate(story['scenes']):
        sc = copy.deepcopy(sc0)
        sc['id'] = sc.get('id') or f's{i + 1:03d}'
        segs = segments_of(sc)
        t = float(sc.get('padIn', T['pad_in'] if i else T['first_pad_in']))
        words, segments = [], []
        prev_kind = None
        for si, sg in enumerate(segs):
            voice = voice_for(sg, story, chars)
            key = clip_key(sg['text'], voice, speed, engine)
            clip = manifest.get(key)
            if si:
                t += T['gap_speaker_change'] if (sg['kind'] != prev_kind or sg.get('speaker') != segs[si - 1].get('speaker')) else T['gap_same_speaker']
            if clip:
                dur, ws = clip['dur'], clip['words']
                voice_track.append({'file': clip['file'], 'start': round(t_abs + t, 3), 'dur': dur, 'kind': sg['kind'], 'scene': sc['id']})
            else:
                ws, dur = estimate_words(sg['text'])
                estimated += 1
            segments.append({'kind': sg['kind'], 'speaker': sg.get('speaker'), 'text': sg['text'], 'voice': voice, 'key': key, 's': round(t, 3), 'e': round(t + dur, 3)})
            for w in ws:
                words.append({'w': w['w'], 's': round(t + w['s'], 3), 'e': round(t + w['e'], 3), 'seg': si})
            t += dur
            prev_kind = sg['kind']
        hold = float(sc.get('hold', T['hold']))
        dur = max(float(sc.get('min', T['min_scene'])), t + hold)
        if sc.get('dur') and not segs:
            dur = float(sc['dur'])
        dur = round(round(dur * 30) / 30, 4)          # whole frames
        sc.update({'start': round(t_abs, 4), 'dur': dur, 'words': words, 'segments': segments})
        resolve_all(sc, sc)
        for k in ('narration', 'dialogue', 'lines'):
            sc.pop(k, None)
        scenes.append(sc)
        t_abs = round(t_abs + dur, 4)
    # sfx placements (absolute)
    sfx = []
    for sc in scenes:
        for s in sc.get('sfx', []) or []:
            sfx.append({'name': s['name'], 'at': round(sc['start'] + float(s.get('at', 0) or 0), 3), 'gain': s.get('gain', 1.0), 'dur': s.get('dur'), 'scene': sc['id']})
    timeline = {
        'title': story.get('title', os.path.basename(story_dir)),
        'config': dict(cfg['style'], **(story.get('config') or {})),
        'teams': lib['teams'],
        'characters': chars,
        'customJs': [os.path.relpath(os.path.join(story_dir, f), os.path.join(story_dir, 'build')) for f in story.get('customJs', [])],
        'scenes': scenes,
        'duration': t_abs,
        'audio': {'voice': voice_track, 'sfx': sfx, 'music': story.get('music', {}), 'estimated_lines': estimated},
    }
    out = out or os.path.join(story_dir, 'build', 'timeline.json')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump(timeline, open(out, 'w', encoding='utf8'), indent=1)
    return timeline, out


if __name__ == '__main__':
    import argparse
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('story_dir')
    ap.add_argument('--silent', action='store_true', help='estimate timings from the text (no audio needed)')
    a = ap.parse_args()
    tl, path = build(a.story_dir, a.silent)
    print(f"{len(tl['scenes'])} scenes, {tl['duration']:.1f} s ({tl['duration'] / 60:.2f} min), {tl['audio']['estimated_lines']} lines estimated -> {path}")
