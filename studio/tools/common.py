"""Shared helpers: config, library loading, paths, ffmpeg/ffprobe wrappers. Standard library only."""
import json, os, subprocess, shutil, sys, glob

STUDIO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(STUDIO)
DEFAULTS = {
    'video': {'width': 1920, 'height': 1080, 'fps': 30},
    'render': {'encoder': 'auto', 'workers': 0},
    'style': {},
    'voice': {'engine': 'kokoro', 'narrator': 'am_michael', 'dialogue_default': 'am_adam', 'speed': 1.0, 'lang': 'en-us', 'align': 'parakeet'},
    'timing': {'first_pad_in': .15, 'pad_in': .2, 'gap_same_speaker': .22, 'gap_speaker_change': .38, 'hold': .45, 'min_scene': 2.4},
    'audio': {'sample_rate': 48000, 'voice_gain_db': 0, 'sfx_gain_db': -7, 'music_gain_db': -17, 'duck_db': -9, 'lufs': -14, 'true_peak': -1.5, 'music_fade': 2.5},
    'qc': {'min_motion': .6, 'min_luma_std': 6, 'contact_cols': 6},
    'paths': {'home': '%USERPROFILE%/.football-studio'},
}
_cfg = None


def config():
    global _cfg
    if _cfg is None:
        c = json.loads(json.dumps(DEFAULTS))
        p = os.path.join(STUDIO, 'config.json')
        if os.path.exists(p):
            user = json.load(open(p, encoding='utf8'))
            for k, v in user.items():
                if isinstance(v, dict):
                    c.setdefault(k, {}).update(v)
                else:
                    c[k] = v
        _cfg = c
    return _cfg


def home():
    """where the voice models + Python venv live: a SHORT path on purpose (Windows MAX_PATH breaks onnxruntime's DLLs in deep folders)"""
    h = os.environ.get('FCS_HOME') or os.path.expandvars(config()['paths']['home'])
    if '%' in h or '$' in h:
        h = os.path.join(os.path.expanduser('~'), '.football-studio')
    return h


def models_dir():
    return os.path.join(home(), 'models')


def load_library(story_dir=None):
    chars, teams = {}, {}
    for d in [os.path.join(STUDIO, 'library', 'characters')] + ([os.path.join(story_dir, 'characters')] if story_dir else []):
        for f in sorted(glob.glob(os.path.join(d, '*.json'))):
            c = json.load(open(f, encoding='utf8'))
            chars[c.get('id') or os.path.splitext(os.path.basename(f))[0]] = c
    teams.update(json.load(open(os.path.join(STUDIO, 'library', 'teams.json'), encoding='utf8')))
    if story_dir and os.path.exists(os.path.join(story_dir, 'teams.json')):
        teams.update(json.load(open(os.path.join(story_dir, 'teams.json'), encoding='utf8')))
    if story_dir and os.path.exists(os.path.join(story_dir, 'story.json')):
        st = json.load(open(os.path.join(story_dir, 'story.json'), encoding='utf8'))
        chars.update(st.get('characters') or {})
        teams.update(st.get('teams') or {})
    return {'characters': chars, 'teams': teams}


def run(cmd, **kw):
    return subprocess.run([str(c) for c in cmd], check=True, **kw)


def ffprobe_duration(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
    try:
        return float(r.stdout.strip())
    except ValueError:
        return None


def ffprobe_frames(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', path], capture_output=True, text=True)
    try:
        return int(r.stdout.strip().strip(',').split(',')[0])
    except ValueError:
        return None


def node():
    return shutil.which('node') or 'node'


def say(msg):
    print(msg, flush=True)
