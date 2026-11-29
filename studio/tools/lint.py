"""Football Cartoon Studio — story sense check for story.json (runs in a second, before any voice or render).

Catches what the renderer's validation cannot: pictures that do not match the words.
  ERROR  a speaker who is not on screen (no lip sync), a character missing from the library
  WARN   a location the scene's lines/intent never support (the "airport nobody mentioned" problem)
         the same setup (place + angle + cast + action) repeated 3+ times in a row, or 5+ times overall
         a kid variant in an adult part of the story, or the grown-up hero in a scene about him as a kid
         two or more people in a scene and nobody reacts (no expression change or action)
         a hook that does not start in action; long scenes with a single static camera
  NOTE   scenes without an "intent" line (they were guessed by keywords, not directed)
    lint.py <story_dir>      exit 1 if there are errors
"""
import json, os, re, sys
from collections import Counter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common, timeline

ALIAS = {'pitch': 'stadium', 'training_ground': 'training', 'locker': 'locker_room', 'dressing_room': 'locker_room', 'press': 'press_room', 'press_conference': 'press_room',
         'living_room': 'home', 'house': 'home', 'city': 'street', 'cafe': 'restaurant', 'hotel_room': 'hotel', 'awards': 'stage', 'ceremony': 'stage', 'studio': 'tv_studio',
         'backyard': 'park', 'youth': 'park'}
# words that justify a place (any one is enough); places that need no justification are listed as None
SUPPORT = {
    'stadium': r'stadium|shootout|tunnel|stands|match|game|final|goal|scor|fans?|crowd|pitch|kick|penalt|minute|whistle|league|cup|derby|debut|half|shot|struck|save|keeper|striker|defender|opponent|team|play(ed|ing|s)?\b|champion|trophy|ball',
    'training': r'train|practi|drill|session|academy|trial|run|sprint|exercise|coach|cones?|gym|fit|extra hours|work(ed)? hard|sweat',
    'park': r'kid|boy|child|young|little|dirt|field|park|street football|years old|grew up|school|barefoot',
    'street': r'street|town|city|road|outside|walk|neighbou?rhood|barrio|home|door|rain|night',
    'home': r'home|house|family|father|dad|mother|mum|mom|kitchen|sofa|room|tv|television|dinner|night|bed|parents|wife|brother|sister',
    'locker_room': r'dressing|locker|changing|half-?time|team talk|before the (match|game|final)|teammates|captain|squad|coach',
    'press_room': r'critic|press|journalist|reporter|media|interview|conference|microphone|asked|question|camera|headline',
    'office': r'contract|sign|offer|deal|agent|president|chairman|owner|director|club|negotiat|money|million|transfer|meeting|fee',
    'airport': r'airport|flight|flew|plane|landed (in|at) (?!the mud|the grass)|travel|abroad|moved to|left for|arrived in|departure|suitcase',
    'hotel': r'hotel|room|night|could not sleep|laptop|alone|bed',
    'hospital': r'hospital|doctor|injur|surgery|operation|knee|ligament|pain|recover|medical|scan|crutches',
    'restaurant': r'restaurant|dinner|lunch|meal|ate|food|celebrat',
    'stage': r'award|gala|ceremony|stage|trophy|ballon|best (young )?player|crowd|speech|front row|audience|champion|medal|lifted',
    'tv_studio': r'tv|television|pundit|studio|news|replay|broadcast|show',
    'bus': r'bus|parade|streets|celebrat|open.?top|tour',
    'sky': r'fl(y|ew|ight)|plane|sky|travel|abroad',
    'desk': None, 'flat': None,
}
ACTION_WORDS = {'kick', 'shoot', 'save', 'celebrate', 'run', 'dribble', 'jump', 'react', 'shocked', 'lift_trophy', 'header', 'slide_tackle', 'cheer', 'walk', 'injured', 'hands_on_head', 'point', 'wave', 'angry', 'cry', 'laugh', 'clap'}


def text_of(sc):
    segs = timeline.segments_of(sc)
    return ' '.join(s['text'] for s in segs) + ' ' + (sc.get('intent') or '')


def main_action(sc):
    acts = []
    for a in (sc.get('actors') or [])[:1]:
        b = a.get('action'); acts.append(b.get('do') if isinstance(b, dict) else (b or 'idle'))
        acts += [x.get('do') for x in a.get('actions', []) if x.get('do')]
    return '+'.join(sorted(set(acts))) or 'idle'


def shot_of(sc):
    cam = sc.get('camera') or {}
    return (cam.get('keys') or [cam])[0].get('shot', 'wide')


def run(story_dir):
    story = json.load(open(os.path.join(story_dir, 'story.json'), encoding='utf8'))
    lib = common.load_library(story_dir)['characters']
    scenes = story['scenes']
    out = []
    def add(level, sid, msg): out.append((level, sid, msg))
    counts = Counter(a['id'] for sc in scenes for a in sc.get('actors', []))
    hero = counts.most_common(1)[0][0] if counts else None
    prev_loc, run_sig, run_len = None, None, 0
    sig_count = Counter()
    for i, sc in enumerate(scenes):
        sid = sc.get('id', f's{i + 1:03d}'); txt = text_of(sc); low = txt.lower()
        loc = ALIAS.get(sc.get('location'), sc.get('location'))
        actors = sc.get('actors', []); keys = {a.get('as') or a['id'] for a in actors}
        # errors
        for a in actors:
            if a['id'] not in lib: add('ERROR', sid, f'character "{a["id"]}" is not in the library')
        for seg in timeline.segments_of(sc):
            if seg['kind'] == 'dialogue' and seg['speaker'] not in keys:
                add('ERROR', sid, f'"{seg["speaker"]}" speaks but is not in the scene (no lip sync, no face on screen)')
        # location support (a scene may continue the previous place without repeating why)
        sup = SUPPORT.get(loc, r'.')
        if sup and loc != prev_loc and not re.search(sup, low):
            add('WARN', sid, f'location "{sc.get("location")}" is not supported by its lines or intent ("{txt.strip()[:60]}...") - pick the place the words describe')
        # repetition
        sig = (loc, (sc.get('env') or {}).get('view'), shot_of(sc), tuple(sorted(a['id'] for a in actors)), main_action(sc))
        sig_count[sig] += 1
        run_len = run_len + 1 if sig == run_sig else 1; run_sig = sig
        if run_len == 3: add('WARN', sid, f'same setup 3 scenes in a row ({loc}, {sig[2]}, {", ".join(sig[3])}, {sig[4]}) - change angle, cast or action')
        # era
        for a in actors:
            if a['id'] == hero and a.get('variant') == 'kid' and sc.get('act') not in ('hook', 'intro', 'introduction', 'background') and not re.search(r'kid|boy|child|young|little|dream|remember|flashback|years ago', low):
                add('WARN', sid, f'{hero} appears as a kid in the "{sc.get("act")}" part without the lines saying so')
            if a['id'] == hero and a.get('variant') != 'kid' and re.search(r'\b(\w+) years old\b|\bat (four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen)\b|\bas a (kid|boy|child)\b', low) \
                    and 'kid' in (lib.get(hero, {}).get('variants') or {}):
                add('WARN', sid, f'the lines describe {hero} as a child but the grown-up version is on screen (use "variant": "kid")')
        # reactions
        speaks = any(seg['kind'] == 'dialogue' for seg in timeline.segments_of(sc))
        if len(actors) >= 2 and not speaks and not any(a.get('exprs') or a.get('actions') or (a.get('action') not in (None, 'idle', 'stand')) for a in actors):
            add('WARN', sid, f'{len(actors)} people and nobody reacts - give someone an expression change or action on a key word')
        # camera
        cam = sc.get('camera') or {}
        nwords = len(txt.split())
        if nwords > 34 and not cam.get('keys') and cam.get('move', 'drift') in ('static', 'drift'):
            add('WARN', sid, f'long scene (~{nwords} words) with one quiet camera - add a camera key or split it')
        if not sc.get('intent'): add('NOTE', sid, 'no intent line (location/cast were guessed, not directed)')
        prev_loc = loc
    # hook in action
    if scenes:
        h = scenes[0]
        cam0 = h.get('camera') or {}
        if not (h.get('fx') or h.get('sfx') or len(cam0.get('keys') or []) > 1 or any(a.get('actions') or (a.get('action') or 'idle') in ACTION_WORDS for a in h.get('actors', []))):
            add('WARN', scenes[0].get('id', 's001'), 'the hook does not start in action (no action or effect in the first scene)')
    for sig, n in sig_count.items():
        if n >= 5: add('WARN', '-', f'the same setup is used {n} times ({sig[0]}, {sig[2]}, {", ".join(sig[3])}, {sig[4]})')
    # report
    order = {'ERROR': 0, 'WARN': 1, 'NOTE': 2}
    notes = [o for o in out if o[0] == 'NOTE']
    for lvl, sid, msg in sorted([o for o in out if o[0] != 'NOTE'], key=lambda o: (order[o[0]], o[1])):
        print(f'{lvl:5} {sid}: {msg}')
    if notes: print(f'NOTE  {len(notes)} of {len(scenes)} scenes have no intent line: {", ".join(n[1] for n in notes[:15])}{" ..." if len(notes) > 15 else ""}')
    ne, nw = sum(o[0] == 'ERROR' for o in out), sum(o[0] == 'WARN' for o in out)
    print(f'lint: {len(scenes)} scenes, {ne} errors, {nw} warnings, {len(notes)} undirected')
    return ne, nw


if __name__ == '__main__':
    ne, _ = run(sys.argv[1])
    sys.exit(1 if ne else 0)
