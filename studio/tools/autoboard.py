"""Football Cartoon Studio — automatic storyboard: a plain narration script -> story.json.

Script format (plain text):
    TITLE: The Boy Who Never Gave Up
    CAST: hero=rico_mendoza, rival=marco_silva, coach=coach_romano, dad=dad_carlos, mum=mum_elena, agent=agent_mendes, reporter=journalist_amy
    MUSIC: epic
    # HOOK
    Narration sentences ...
    COACH: A line of dialogue spoken by the coach.
    # INTRODUCTION
    ...
Section headers become acts (hook, introduction, background, development, conflict, turning_point, climax, conclusion);
sentences are grouped into scenes of ~1-2 sentences; each scene gets a location, cast, actions, expressions, props,
camera, effects, overlays and transitions picked from what the words say, with camera and location variety enforced.
The result is a complete, renderable storyboard that Claude (or you) then refines by hand.
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common

DEFAULT_CAST = {'hero': 'leo_vargas', 'rival': 'marco_silva', 'coach': 'coach_romano', 'dad': 'dad_carlos', 'mum': 'mum_elena', 'agent': 'agent_mendes',
                'reporter': 'journalist_amy', 'president': 'president_ford', 'keeper': 'ivan_keeper', 'fan': 'fan_bob', 'teammate': 'dani_ruiz', 'referee': 'referee_klein', 'captain': 'jack_hartley'}
ROLE_WORDS = {'coach': r'\b(coach|manager|boss|gaffer)\b', 'rival': r'\b(rival|opponent|defender|enemy)\b', 'dad': r'\b(father|dad|papa)\b', 'mum': r'\b(mother|mum|mom|mama)\b',
              'agent': r'\b(agent|representative)\b', 'reporter': r'\b(journalist|reporter|press|media|interview)\b', 'president': r'\b(president|chairman|owner|director)\b',
              'keeper': r'\b(goalkeeper|keeper|goalie)\b', 'fan': r'\b(fan|supporter)\b', 'teammate': r'\b(teammate|friend|team-mate)\b', 'referee': r'\b(referee|ref)\b', 'captain': r'\b(captain)\b'}
LOCATIONS = [  # (regex, location, env)
    (r'press conference|journalists|reporters|microphones|the media|interview', 'press_room', {}),
    (r'dressing room|locker room|half-?time|team talk', 'locker_room', {}),
    (r'hospital|surgery|doctor|ligament|operation|injur', 'hospital', {}),
    (r'airport|\bflights?\b|\bflew (to|home|back|out|in|over)\b|\b(boarded|caught) (a|the) (plane|flight)|\bplane\b|landed (in|at) (?!the mud|the grass|on)', 'airport', {}),
    (r'contract|signed|signature|negotiat|transfer fee|offer|deal', 'office', {}),
    (r'ballon|award|gala|ceremony|golden ball|best player in the world', 'stage', {}),
    (r'pundit|tv studio|on television|news anchor|debate', 'tv_studio', {}),
    (r'parade|team bus|open-top', 'bus', {}),
    (r'restaurant|dinner|lunch|meal', 'restaurant', {}),
    (r'hotel', 'hotel', {}),
    (r'train(ed|ing)|practi[cs]e|drills|academy|extra hours', 'training', {}),
    (r'\bstreets?\b|neighbou?rhood|barrio|\balley\b|walked home|outside the', 'street', {}),
    (r'\b(kid|boy|child|little)\b|age of|years old|backyard|\bpark\b|field of dirt|dirt field|dusty field', 'park', {}),
    (r'home|house|family|kitchen|bedroom|sofa|living room|watched on tv', 'home', {}),
    (r'final|stadium|match|game|scored|goal|fans|crowd|kick-?off|whistle|minute|pitch|derby|league|cup|debut|penalt', 'stadium', {}),
]
ACT_ALIASES = {'hook': 'hook', 'opening': 'hook', 'intro': 'intro', 'introduction': 'intro', 'background': 'background', 'context': 'background', 'childhood': 'background',
               'development': 'development', 'rise': 'development', 'main': 'development', 'conflict': 'conflict', 'problem': 'conflict', 'setback': 'conflict',
               'turning point': 'turning_point', 'turning_point': 'turning_point', 'twist': 'turning_point', 'climax': 'climax', 'final': 'climax', 'conclusion': 'conclusion', 'ending': 'conclusion', 'outro': 'conclusion'}
SHOTS = [('wide', 'pan_right'), ('medium', 'push_in'), ('closeup', 'slow_push'), ('full', 'drift'), ('two_shot', 'pull_out'), ('medium_close', 'push_in'), ('low_angle', 'crane_up'), ('establishing', 'pan_left'), ('medium', 'orbit')]


def sentences(text):
    parts = re.split(r'(?<=[.!?])\s+(?=[A-Z0-9"“])', text.strip())
    return [p.strip() for p in parts if p.strip()]


def parse(script):
    meta, acts, cur = {}, [], None
    for raw in script.splitlines():
        line = raw.strip()
        if not line: continue
        m = re.match(r'^(TITLE|CAST|MUSIC|VOICE)\s*:\s*(.+)$', line, re.I)
        if m: meta[m.group(1).upper()] = m.group(2).strip(); continue
        if line.startswith('#'):
            name = line.strip('# ').lower(); cur = {'act': ACT_ALIASES.get(name, re.sub(r'\W+', '_', name)), 'title': line.strip('# '), 'items': []}; acts.append(cur); continue
        if cur is None: cur = {'act': 'hook', 'title': 'Hook', 'items': []}; acts.append(cur)
        if line.startswith('@'):   # shot-list line: starts a scene that Claude/the author directed
            cur['items'].append(('shot', None, parse_shot(line[1:]))); continue
        d = re.match(r'^([A-Z][A-Za-z_ ]{1,20}):\s*["“]?(.+?)["”]?$', line)
        if d and d.group(1).lower().replace(' ', '_') in set(DEFAULT_CAST) | set(meta.get('CAST', '').lower().replace(' ', '').replace('=', ',').split(',')):
            cur['items'].append(('dialogue', d.group(1).lower().replace(' ', '_'), d.group(2)))
        else:
            for s in sentences(line): cur['items'].append(('narration', None, s))
    return meta, acts


def has(rx, text): return re.search(rx, text, re.I) is not None


LOCATION_NAMES = {'stadium', 'training', 'park', 'locker_room', 'press_room', 'home', 'street', 'restaurant', 'airport', 'hotel', 'office', 'stage', 'hospital', 'tv_studio', 'sky', 'flat', 'desk', 'bus',
                  'pitch', 'training_ground', 'locker', 'dressing_room', 'press', 'press_conference', 'living_room', 'house', 'city', 'cafe', 'hotel_room', 'awards', 'ceremony', 'studio', 'backyard', 'youth'}
MODIFIERS = {'night': ('time', 'night'), 'day': ('time', 'day'), 'sunset': ('time', 'sunset'), 'evening': ('time', 'night'),
             'crowd': ('view', 'crowd'), 'goal': ('view', 'goal'), 'tunnel': ('view', 'tunnel'), 'pitch': ('view', 'pitch')}


def parse_shot(spec):
    """'stadium night goal | hero, rival | Okafor shoots left, Ivan dives and saves'  ->  dict"""
    parts = [p.strip() for p in spec.split('|')]
    where = parts[0].lower().split() if parts and parts[0] else []
    shot = {'location': None, 'env': {}, 'kid': False, 'cast': [], 'intent': parts[2] if len(parts) > 2 else (parts[1] if len(parts) == 2 and not ',' in parts[1] and len(parts[1].split()) > 3 else '')}
    for w in where:
        if w in LOCATION_NAMES and not shot['location']: shot['location'] = w
        elif w in MODIFIERS: k, v = MODIFIERS[w]; shot['env'][k] = v
        elif w in ('kid', 'child', 'young'): shot['kid'] = True
        elif w in ('adult', 'grown'): shot['kid'] = False
        else: shot.setdefault('unknown', []).append(w)
    if len(parts) > 1 and shot['intent'] != parts[1]:
        shot['cast'] = [c.strip() for c in parts[1].split(',') if c.strip()]
    return shot


def run(script_path, story_dir, cast=None):
    meta, acts = parse(open(script_path, encoding='utf8').read())
    roles = dict(DEFAULT_CAST)
    for pair in (meta.get('CAST') or cast or '').split(','):
        if '=' in pair: k, v = pair.split('=', 1); roles[k.strip().lower()] = v.strip()
    lib = common.load_library(story_dir)['characters']   # story-local characters count too
    hero = roles['hero']
    scenes, idx, last_loc, loc_run = [], 0, None, 0
    era_child = False
    undirected, bad_cast, bad_words = [], [], []
    AGES = {w: i for i, w in enumerate('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split())}
    for ai, act in enumerate(acts):
        # group items into scenes
        groups, specs, cur, words, spec = [], [], [], 0, None
        for it in act['items']:
            if it[0] == 'shot':     # a shot-list line always starts a new scene and directs it
                if cur: groups.append(cur); specs.append(spec)
                cur, words, spec = [], 0, it[2]; continue
            n = len(it[2].split())
            if cur and spec is None and (act['act'] == 'hook' or words + n > 30 or (words >= 13) or (it[0] == 'dialogue' and len(cur) >= 2) or (it[0] == 'narration' and cur[-1][0] == 'dialogue')):
                groups.append(cur); specs.append(spec); cur, words = [], 0
            cur.append(it); words += n
        if cur: groups.append(cur); specs.append(spec)
        for gi, g in enumerate(groups):
            idx += 1
            spec = specs[gi]
            if spec is None: undirected.append(f's{idx:03d}')
            intent = (spec or {}).get('intent', '')
            text = ' '.join(x[2] for x in g); low = (text + ' ' + intent).lower()   # the intent line drives actions too
            # location and era come from the narration only: dialogue words must not move the scene
            nlow = (' '.join(x[2] for x in g if x[0] == 'narration') or text).lower()
            first = g[0][2].lower() if (act['act'] == 'hook' and gi == 0) else nlow   # the hook opens where its first sentence is
            # location (keep the previous one when nothing in the text says otherwise; avoid long runs of one place)
            has_narr = any(x[0] == 'narration' for x in g)
            loc = next((L for rx, L, _ in LOCATIONS if has(rx, first)), None) if has_narr else last_loc
            if spec and spec.get('location'): loc = spec['location']
            elif loc == 'park' and act['act'] not in ('hook', 'intro', 'background') and not has(r'field of dirt|dirt field|dusty field|little kid', nlow): loc = None   # "the kid from nowhere" is not a childhood scene; a callback to the dirt field is
            if loc is None: loc = last_loc or ('stadium' if act['act'] in ('hook', 'climax') else 'street')
            loc_run = loc_run + 1 if loc == last_loc else 1
            stadium_view = None
            if not spec and loc_run > 3 and loc == 'stadium' and not has(r'goal|scor|final|trophy|champion|celebrat|lifted', low):
                stadium_view = 'tunnel' if idx % 2 else 'crowd'   # vary the angle, stay in the same place
            last_loc = loc
            # childhood continuity: an age cue sets the era until a later age or a time jump changes it
            m_age = re.search(r'\b(?:at|aged?|age of)\s+(\w+)|\b(\w+)\s+years old', nlow)
            if m_age:
                a_ = (m_age.group(1) or m_age.group(2) or '').strip(); a_ = int(a_) if a_.isdigit() else AGES.get(a_)
                if a_: era_child = a_ <= 15
            if has(r'years later|professional|debut|signed|grew into', nlow) or act['act'] not in ('hook', 'intro', 'background'): era_child = False
            child = era_child or (act['act'] in ('intro', 'background') and has(r'\b(kid|boy|child|little)\b', nlow) and not has(r'skinny kid from', nlow))
            if spec: child = era_child = bool(spec.get('kid'))   # the shot list decides the era
            night = has(r'night|evening|under the lights|final', low)
            sad = has(r'cry|cried|tears|heartbr|devastat|lost|defeat|lonely|alone|rejected|sad|dark', low)
            # cast: the shot list names it; otherwise guess from the words
            variants = {}
            if spec and spec.get('cast'):
                present = []
                for c in spec['cast']:
                    name, _, var = c.partition(':')
                    cid = roles.get(name.strip().lower(), name.strip())
                    if cid not in lib: bad_cast.append(f's{idx:03d}: "{name.strip()}"'); continue
                    if cid not in present: present.append(cid)
                    if var: variants[cid] = var.strip()
                if not present: present = [hero]
                for x in g:   # a speaker must be on screen to lip-sync
                    if x[0] == 'dialogue' and roles.get(x[1]) in lib and roles[x[1]] not in present: present.append(roles[x[1]])
                present = present[:4]
                hero_here = hero in present
            else:
                present = [hero]
                for role, rx in ROLE_WORDS.items():
                    if has(rx, low) and roles.get(role) in lib and roles[role] not in present: present.append(roles[role])
                for x in g:
                    if x[0] == 'dialogue' and roles.get(x[1]) in lib and roles[x[1]] not in present: present.append(roles[x[1]])
                if loc == 'press_room' and roles['reporter'] not in present and roles['reporter'] in lib: present.append(roles['reporter'])
                present = present[:3]
                hero_here = True
            n = len(present)
            actors = []
            for k, cid in enumerate(present):
                a = {'id': cid, 'x': round(.5 if n == 1 else (.3 + .4 * k / (n - 1)), 2), 'z': .08 + .06 * (k % 2)}
                a['dir'] = 'right' if a['x'] < .5 else 'left' if n > 1 else ('right' if idx % 2 else 'left')
                if cid in variants: a['variant'] = variants[cid]
                elif cid == hero and child and 'kid' in (lib[cid].get('variants') or {}): a['variant'] = 'kid'
                elif loc in ('home', 'street', 'restaurant', 'hotel', 'airport', 'office', 'stage', 'tv_studio', 'hospital', 'press_room') and cid == hero and not child and 'casual' in (lib[cid].get('variants') or {}) and loc not in ('press_room', 'stage'):
                    a['variant'] = 'casual'
                if n > 1: a['look'] = present[1] if k == 0 else present[0]
                actors.append(a)
            H = actors[0]
            H['expr'] = 'sad' if sad else 'determined' if has(r'determin|refused|never gave up|kept going|prove', low) else 'happy' if has(r'happy|smil|joy|love|dream', low) else 'neutral'
            acts_ = []
            props, fx, ovs, sfx = [], [], [], []
            first_word = lambda rx: next((w for w in re.findall(r"[A-Za-z0-9']+", text) if re.match(rx, w, re.I)), None)
            def at_word(rx, off=0.0):
                w = first_word(rx); return (f'w:{w}' + (f'{off:+.2f}' if off else '')) if w else None
            hero_keeper = ((lib.get(H['id']) or {}).get('outfit') or {}).get('type') == 'keeper'
            striker = roles.get('rival') if roles.get('rival') in lib else roles.get('teammate')
            if spec and spec.get('cast') and striker not in present: striker = None   # the shot list decides who is there
            # only an explicit save/dive/fumble makes a keeper scene, not every sentence that mentions a goal
            if hero_keeper and loc in ('stadium', 'park', 'training') and has(r'\bsav(e|ed|es|ing)\b|\bdiv(e|ed|es|ing)\b|flying|\bstopped\b|slipped|through his hands|fumbl', low):
                # keeper scenes: a striker shoots, the hero dives (or fumbles)
                w = at_word(r'(sav|dive|dived|flying|stopp|shot|slipped|goal|scor|penalt)') or 1.2
                H.update({'x': .68, 'dir': 'left', 'z': .2}); actors[:] = [H] + [a for a in actors[1:] if a['id'] != striker][:1]
                if striker: actors.insert(1, {'id': striker, 'x': .22, 'z': .05, 'dir': 'right', 'expr': 'determined', 'actions': [{'at': (w + '-0.5') if isinstance(w, str) else max(0, w - .5), 'do': 'kick', 'dur': 1.2}]})
                fumble = has(r'slipped|through his hands|butterfingers|conceded', low)
                acts_.append({'at': w, 'do': 'save', 'dur': 1.3, 'hold': (not fumble) and loc == 'stadium' and act['act'] == 'climax'})
                props.append({'type': 'ball', 'x': .27, 'z': .04, 'anim': {'type': 'shot', 'at': w, 'dur': .5, 'to': {'x': .62 if not fumble else .9, 'z': .22 if not fumble else .6}, 'height': 220}})
                H['exprs'] = [{'at': w, 'expr': 'scared' if fumble else 'determined'}, {'at': (w + '+1.2') if isinstance(w, str) else w + 1.2, 'expr': 'shocked' if fumble else 'excited'}]
                fx += [{'at': w, 'type': 'punch'}] + ([{'at': (w + '+0.6') if isinstance(w, str) else w + .6, 'type': 'stars', 'target': H['id']}] if not fumble else [{'at': (w + '+0.8') if isinstance(w, str) else w + .8, 'type': 'sweat_drops', 'target': H['id']}])
            elif has(r'scor|goal|shot|struck|volley|free.?kick|penalt|finish', low) and loc in ('stadium', 'park', 'training', 'street'):
                w = at_word(r'(scor|goal|shot|struck|volley|kick|penalt|finish)'); H['x'] = .32; H['dir'] = 'right'
                acts_ += [{'at': w + '-0.45' if w else 1.0, 'do': 'kick', 'dur': 1.1}, {'at': (w + '+1.2') if w else 2.3, 'do': 'celebrate', 'style': ['fist_pump', 'arms_up', 'knee_slide', 'airplane'][idx % 4], 'dur': 3}]
                props.append({'type': 'ball', 'x': .39, 'z': H['z'] - .01, 'anim': {'type': 'kick', 'at': w or 1.45, 'dur': .7, 'to': {'x': 1.35, 'z': .55}, 'height': 260}})
                fx += [{'at': w or 1.45, 'type': 'punch'}]
                if has(r'goal|scor', low): fx.append({'at': (w + '+0.9') if w else 2.3, 'type': 'confetti' if act['act'] in ('climax', 'conclusion') else 'speedlines'})
                H['exprs'] = [{'at': (w + '+0.6') if w else 2, 'expr': 'excited'}]
            elif has(r'trophy|champions?|won the|lifted|title|medal|piled on|celebrat|singing' if not spec else r'trophy|lift(s|ed)? the|medal', low) and not sad and not has(r'semi', low):   # a directed scene lifts a trophy only when its intent says so
                H.update({'action': 'lift_trophy', 'hold': {'N': 'trophy'}, 'expr': 'excited', 'x': .5, 'dir': 'camera'})
                for o in actors[1:]: o['action'] = {'do': 'celebrate', 'style': 'arms_up'}; o['expr'] = 'excited'
                fx.append({'at': .3, 'type': 'confetti', 'dur': 6}); loc = 'stage' if loc not in ('stadium',) and not (spec and spec.get('location')) else loc
            elif has(r'injur|pain|hurt|limp|knee|ligament', low):
                H.update({'action': 'injured' if loc == 'stadium' else 'sad', 'expr': 'crying' if has(r'cry|tears', low) else 'scared'})
            elif has(r'signed|contract|signature', low):
                acts_.append({'at': at_word(r'sign') or 1.0, 'do': 'write', 'dur': 2.2}); H['hold'] = {'N': 'pen', 'F': 'contract'}
                sfx.append({'at': at_word(r'sign') or 1.0, 'name': 'scribble'})
            elif has(r'ran|sprint|raced|dribbl|run', low):
                H['x'] = -.1; H['dir'] = 'right'; acts_.append({'at': .2, 'do': 'dribble' if has(r'dribbl|ball', low) else 'run', 'to': {'x': .78}})
                if has(r'dribbl|ball', low): props.append({'type': 'ball', 'x': 0, 'z': H['z'] - .01, 'anim': {'type': 'dribble', 'actor': H['id'], 'at': 0}})
            elif has(r'train|practi|drill|juggl|worked hard|every day', low):
                H['action'] = 'juggle' if has(r'juggl|ball', low) or idx % 2 else 'train'
                if H['action'] == 'juggle': props.append({'type': 'ball', 'x': H['x'], 'z': H['z'] - .01, 'anim': {'type': 'juggle', 'actor': H['id'], 'at': 0}})
            elif has(r'laugh|joke|funny', low): H['action'] = 'laugh'; H['expr'] = 'laughing'
            elif has(r'angry|furious|argu|fight|red card|clash|row', low): H['action'] = 'angry'; H['expr'] = 'angry'; fx.append({'at': 1.0, 'type': 'anger', 'target': H['id']})
            elif has(r'phone|call(ed)?|rang', low): H['action'] = 'phone'; H['hold'] = {'N': 'phone'}; sfx.append({'at': .2, 'name': 'phone_ring'})
            elif has(r'walk|arriv|entered|stepped', low): H['x'] = -.08; acts_.append({'at': .1, 'do': 'walk', 'to': {'x': .42}})
            elif has(r'think|wonder|decid|dream', low): H['action'] = 'think'; H['expr'] = 'thinking'
            elif sad: H['action'] = 'sad'
            if has(r'shock|stunn|couldn.?t believe|nobody expected|suddenly|surpris', low):
                w = at_word(r'(shock|stunn|suddenly|surpris|believe|expected)') or 1.0
                for a in actors: a.setdefault('exprs', []).append({'at': w, 'expr': 'shocked'})
                for a in actors[1:]: a.setdefault('actions', []).append({'at': w, 'do': 'react', 'dur': 1.2})
                fx.append({'at': w, 'type': 'exclaim', 'target': actors[-1]['id']})
            if '?' in text and not fx: fx.append({'at': 1.0, 'type': 'question', 'target': H['id']})
            for o in actors[1:]:
                if 'action' not in o: o['action'] = 'talk' if has(r'said|told|asked|shout|replied', low) else 'idle'
                o.setdefault('expr', 'neutral' if not sad else 'worried')
            # dialogue lines
            lines = []
            for x in g:
                if x[0] == 'narration': lines.append({'narration': x[2]})
                else: lines.append({'speaker': roles.get(x[1], hero), 'text': x[2]})
            if acts_: H['actions'] = acts_
            # overlays: years, numbers, headlines
            yr = re.search(r'\b(19[5-9]\d|20[0-4]\d)\b', text)
            if yr and has(r'\b(in|by|of|summer|winter|spring|autumn)\s+(?:the\s+)?(?:summer\s+of\s+)?' + yr.group(1), low):
                city = re.search(r'\bin ([A-Z][a-z]+)', text); ovs.append({'type': 'date', 'at': .25, 'until': 'end-0.3', 'text': (city.group(1) + ', ' if city and city.group(1) not in ('In', 'The') else '') + yr.group(1)})
            num = re.search(r'(\d[\d,.]*)\s*(million|goals|trophies|titles|assists|games|matches|caps|years)', low)
            if num and not ovs:
                try:
                    v = float(num.group(1).replace(',', '')); ovs.append({'type': 'stat', 'at': at_word(num.group(1).split('.')[0]) or 1.0, 'until': 'end-0.2', 'value': int(v) if v == int(v) else v, 'label': num.group(2), 'x': .78 if H['x'] < .5 else .22, 'y': .32})
                except ValueError: pass
            q = re.search(r'[“"]([^”"]{6,40})[”"]', text)
            if q and has(r'headline|newspaper|papers|front page|called him', low): ovs.append({'type': 'newspaper', 'at': .4, 'until': 'end', 'text': (q.group(1) if q else ' '.join(text.split()[:5])).upper()})
            # camera: rotate shots, multi-key for long scenes, closeups for dialogue
            shot, move = SHOTS[(idx * 5 + ai) % len(SHOTS)]
            if shot in ('two_shot',) and n < 2: shot = 'medium'
            if H.get('action') == 'lift_trophy' or loc == 'stage': shot, move = 'full', 'push_in'
            if any(x.get('do') in ('save', 'kick', 'shoot', 'header', 'slide_tackle') for x in acts_): shot, move = ('wide', 'push_in') if any(x.get('do') == 'save' for x in acts_) else (shot if shot in ('wide', 'full', 'establishing') else 'full', move)   # big actions need room in the frame
            cam = {'shot': shot, 'move': move}
            if shot not in ('wide', 'establishing', 'two_shot', 'full'): cam['focus'] = H['id']
            speakers = [l['speaker'] for l in lines if 'speaker' in l]
            if speakers:
                keys = [{'at': 0, 'shot': 'two_shot' if n > 1 else 'medium', 'move': 'push_in'}]
                si = 0
                for li, l in enumerate(lines):
                    if 'speaker' in l and l['speaker'] in [a['id'] for a in actors]: keys.append({'at': f'seg:{li}', 'shot': 'closeup', 'focus': l['speaker'], 'move': 'slow_push'})
                cam = {'keys': keys}
            elif len(text.split()) > 22 and shot in ('wide', 'establishing', 'full') and not any(x.get('do') in ('save', 'kick', 'shoot', 'header', 'slide_tackle', 'injured', 'lie') for x in acts_):
                mid = text.split()[len(text.split()) // 2]; mw = re.sub(r'[^A-Za-z0-9]', '', mid)
                if mw: cam = {'keys': [{'at': 0, 'shot': shot, 'move': move}, {'at': f'w:{mw}', 'shot': 'medium_close', 'focus': H['id'], 'move': 'push_in'}]}
            sc = {'id': f's{idx:03d}', 'act': act['act'], 'lines': lines, 'location': loc, 'env': {'time': 'night'} if night and loc in ('stadium', 'street', 'home', 'hotel') else {},
                  'lighting': 'night' if night and loc in ('stadium', 'street') else 'dramatic' if sad else 'warm' if child else ('indoor' if loc in ('home', 'restaurant', 'hotel', 'office') else 'day'),
                  'actors': actors, 'camera': cam}
            if loc == 'stadium' and not props and (stadium_view or idx % 3 == 0) and not (spec and spec['env'].get('view')): sc['env']['view'] = stadium_view or 'crowd'
            if spec:
                sc['env'].update(spec['env'])
                if spec['env'].get('time') == 'night' and loc in ('stadium', 'street'): sc['lighting'] = 'night'
                elif spec['env'].get('time') == 'sunset': sc['lighting'] = 'sunset' if not child else 'warm'
                if intent: sc['intent'] = intent
                if spec.get('unknown'): bad_words.append(f"s{idx:03d}: {' '.join(spec['unknown'])}")
            if props: sc['props'] = props
            if fx: sc['fx'] = fx
            if ovs: sc['overlays'] = ovs
            if sfx: sc['sfx'] = sfx
            if gi == 0 and ai > 0:
                sc['transition'] = 'fade'
                sc.setdefault('overlays', []).insert(0, {'type': 'chapter', 'at': 0, 'until': 1.7, 'kicker': f'chapter {ai}', 'text': act['title']})
            elif idx % 3 == 0: sc['transition'] = 'whip'
            elif idx % 5 == 0: sc['transition'] = 'dissolve'
            scenes.append(sc)
    story = {'title': meta.get('TITLE', os.path.basename(story_dir)), 'voice': {'narrator': meta.get('VOICE', common.config()['voice']['narrator'])},
             'music': {'mood': meta.get('MUSIC', 'epic')}, 'cast': sorted({a['id'] for s in scenes for a in s['actors']}), 'scenes': scenes,
             '_autoboard': 'generated by tools/autoboard.py from ' + os.path.basename(script_path) + ' - refine freely'}
    out = os.path.join(story_dir, 'story.json')
    json.dump(story, open(out, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
    words = sum(len(x[2].split()) for a in acts for x in a['items'] if x[0] != 'shot')
    print(f'autoboard: {len(acts)} acts, {len(scenes)} scenes, {words} words (~{words / 150:.1f} min of voice), '
          f'{len(scenes) - len(undirected)} directed by shot-list lines -> {out}')
    if undirected:
        print(f'  {len(undirected)} scenes had no "@" shot line, so location and cast were GUESSED from keywords: {", ".join(undirected[:12])}{" ..." if len(undirected) > 12 else ""}')
    if bad_cast: print('  unknown cast (not a role or library character, skipped): ' + '; '.join(bad_cast))
    if bad_words: print('  unknown words in "@" lines (not a location or modifier): ' + '; '.join(bad_words))
    return story


if __name__ == '__main__':
    run(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
