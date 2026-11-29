"""Writes the starter character + team library (run once; edit the JSON files afterwards, not this script).
Every character here is an original design. For a story about a real player, add a caricature config under
stories/<name>/characters/ (see docs/football-studio/CHARACTERS.md)."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
teams = {
 "aurora_fc":   {"name": "Aurora FC", "short": "AUR", "colors": ["#d8262c", "#f2c230"], "kits": {"home": {"shirt": "#d8262c", "shirt2": "#f2c230", "pattern": "shoulders", "trim": "#f2c230", "shorts": "#1d2a6b", "socks": "#d8262c", "sockTrim": "#f2c230", "numberColor": "#f2c230"}, "away": {"shirt": "#f4f4f4", "trim": "#d8262c", "shorts": "#f4f4f4", "socks": "#f4f4f4", "sockTrim": "#d8262c", "numberColor": "#d8262c"}}},
 "garnet_city": {"name": "Garnet City", "short": "GAR", "colors": ["#2a4fa8", "#a3192d"], "kits": {"home": {"shirt": "#2a4fa8", "shirt2": "#a3192d", "pattern": "stripes", "trim": "#f2c230", "shorts": "#1d2a6b", "socks": "#1d2a6b", "sockTrim": "#a3192d", "numberColor": "#f2c230"}, "away": {"shirt": "#f2c230", "trim": "#a3192d", "shorts": "#f2c230", "socks": "#f2c230", "numberColor": "#a3192d"}}},
 "port_royal":  {"name": "Port Royal", "short": "POR", "colors": ["#ffffff", "#1d2a6b"], "kits": {"home": {"shirt": "#f6f6f6", "trim": "#1d2a6b", "shorts": "#f6f6f6", "socks": "#f6f6f6", "sockTrim": "#1d2a6b", "numberColor": "#1d2a6b"}, "away": {"shirt": "#1d2a6b", "trim": "#ffffff", "shorts": "#1d2a6b", "socks": "#1d2a6b", "numberColor": "#ffffff"}}},
 "celeste":     {"name": "Celeste", "short": "CEL", "colors": ["#7cc0ea", "#ffffff"], "kits": {"home": {"shirt": "#ffffff", "shirt2": "#7cc0ea", "pattern": "stripes", "trim": "#1d2a6b", "shorts": "#1d2a6b", "socks": "#ffffff", "sockTrim": "#7cc0ea", "numberColor": "#1d2a6b"}, "away": {"shirt": "#2a2f5e", "trim": "#7cc0ea", "shorts": "#2a2f5e", "socks": "#2a2f5e", "numberColor": "#7cc0ea"}}},
 "la_roja":     {"name": "La Roja", "short": "ROJ", "colors": ["#d2262c", "#f2c230", "#1d2a6b"], "kits": {"home": {"shirt": "#d2262c", "trim": "#f2c230", "shorts": "#1d2a6b", "socks": "#d2262c", "sockTrim": "#f2c230", "numberColor": "#f2c230"}, "away": {"shirt": "#f4f4f4", "trim": "#d2262c", "shorts": "#f4f4f4", "socks": "#f4f4f4", "numberColor": "#d2262c"}}},
 "les_bleus":   {"name": "Les Bleus", "short": "BLE", "colors": ["#1d2a6b", "#ffffff", "#d2262c"], "kits": {"home": {"shirt": "#1d2a6b", "trim": "#d2262c", "shorts": "#ffffff", "socks": "#d2262c", "sockTrim": "#ffffff", "numberColor": "#ffffff"}}},
 "three_lions": {"name": "Three Lions", "short": "TLI", "colors": ["#ffffff", "#1d2a6b"], "kits": {"home": {"shirt": "#f6f6f6", "trim": "#1d2a6b", "shorts": "#f6f6f6", "socks": "#f6f6f6", "sockTrim": "#1d2a6b", "numberColor": "#1d2a6b"}}},
 "canarinho":   {"name": "Canarinho", "short": "CAN", "colors": ["#f6d21d", "#1f8a3a", "#2a4fd0"], "kits": {"home": {"shirt": "#f6d21d", "trim": "#1f8a3a", "shorts": "#2a4fd0", "socks": "#ffffff", "sockTrim": "#1f8a3a", "numberColor": "#1f8a3a"}}},
 "oranje":      {"name": "Oranje", "short": "ORA", "colors": ["#f47b20", "#1d2a6b"], "kits": {"home": {"shirt": "#f47b20", "trim": "#1d2a6b", "shorts": "#f47b20", "socks": "#f47b20", "numberColor": "#1d2a6b"}}},
 "zebras":      {"name": "Zebras", "short": "ZEB", "colors": ["#111111", "#ffffff"], "kits": {"home": {"shirt": "#ffffff", "shirt2": "#151515", "pattern": "stripes", "trim": "#151515", "shorts": "#151515", "socks": "#151515", "numberColor": "#151515"}}},
 "sky_city":    {"name": "Sky City", "short": "SKY", "colors": ["#8ccaf0", "#ffffff"], "kits": {"home": {"shirt": "#8ccaf0", "trim": "#ffffff", "shorts": "#ffffff", "socks": "#8ccaf0", "numberColor": "#1d2a6b"}}},
 "grunwald":    {"name": "Grunwald", "short": "GRU", "colors": ["#c8102e", "#ffffff"], "kits": {"home": {"shirt": "#c8102e", "shirt2": "#ffffff", "pattern": "band", "trim": "#ffffff", "shorts": "#c8102e", "socks": "#c8102e", "numberColor": "#ffffff"}}},
 "referee":     {"name": "Referee", "short": "REF", "colors": ["#151515"], "kits": {"home": {"shirt": "#1b1b1f", "trim": "#f2c230", "shorts": "#1b1b1f", "socks": "#1b1b1f", "sockTrim": "#f2c230", "badge": False}}},
}
C = {
 "leo_vargas": {"name": "Leo Vargas", "role": "striker, the prodigy", "voice": "am_puck", "skin": "light", "head": {"w": .96, "h": 1.0, "jaw": .74},
   "hair": {"style": "long", "color": "brown", "headband": "#1b1b1f", "length": 1.05}, "nose": {"type": "hook", "size": 1},
   "build": {"height": .94, "width": .95, "head": 1.04}, "outfit": {"type": "kit", "team": "garnet_city", "kit": "home", "number": 10, "shirtName": "VARGAS"},
   "variants": {"kid": {"build": {"height": .66, "width": .82, "head": 1.12}, "hair": {"style": "short", "headband": None}, "outfit": {"type": "kit", "team": "celeste", "number": 10}},
                "veteran": {"hair": {"style": "short", "headband": None}, "beard": {"style": "full", "color": "darkbrown"}, "outfit": {"type": "kit", "team": "celeste", "kit": "home", "number": 10}},
                "casual": {"outfit": {"type": "casual", "top": "#2b2f3a", "trousers": "#3b4a6b", "shoes": "#e8e8e8"}}}},
 "marco_silva": {"name": "Marco Silva", "role": "winger, the rival", "voice": "am_liam", "skin": "tan", "hair": {"style": "curly", "color": "black", "highlight": "blonde"}, "nose": {"type": "round"},
   "outfit": {"type": "kit", "team": "la_roja", "number": 19, "shirtName": "SILVA"}, "variants": {"casual": {"outfit": {"type": "casual", "top": "#e8e8e8", "trousers": "#2a2f3a"}}}},
 "kwame_osei": {"name": "Kwame Osei", "role": "defender, the rock", "voice": "am_onyx", "skin": "deep", "head": {"w": 1.04, "h": 1.02, "jaw": .86}, "hair": {"style": "short", "color": "black", "line": .3}, "brows": {"thick": 1.2},
   "outfit": {"type": "kit", "team": "three_lions", "number": 2, "shirtName": "OSEI"}},
 "jack_hartley": {"name": "Jack Hartley", "role": "captain", "voice": "bm_george", "skin": "pale", "hair": {"style": "fade", "color": "lightbrown"}, "beard": {"style": "full", "color": "lightbrown"}, "accessories": ["armband"],
   "outfit": {"type": "kit", "team": "three_lions", "number": 4, "shirtName": "HARTLEY"}},
 "coach_romano": {"name": "Coach Romano", "role": "manager", "voice": "bm_lewis", "skin": "light", "head": {"w": 1.02, "h": 1.06, "jaw": .82}, "hair": {"style": "bald", "color": "grey", "sides": True}, "beard": {"style": "full", "color": "grey"}, "nose": {"type": "long"}, "features": {"wrinkles": True},
   "outfit": {"type": "suit", "jacket": "#2c2f3a", "tie": "#a3192d", "trousers": "#2c2f3a"}, "variants": {"coat": {"outfit": {"type": "coat", "jacket": "#1f2230", "scarf": "#a3192d"}}, "tracksuit": {"outfit": {"type": "tracksuit", "top": "#1d2a6b", "trousers": "#1d2a6b"}}}},
 "agent_mendes": {"name": "Mr. Mendes", "role": "super agent", "voice": "am_eric", "skin": "olive", "hair": {"style": "slick", "color": "black"}, "features": {"glasses": "#1b1b1f"}, "beard": {"style": "stubble", "color": "black"},
   "outfit": {"type": "suit", "jacket": "#3a3f4f", "tie": "#f2c230", "trousers": "#3a3f4f"}},
 "president_ford": {"name": "President Ford", "role": "club president", "voice": "bm_daniel", "skin": "pale", "hair": {"style": "slick", "color": "grey"}, "features": {"wrinkles": True}, "head": {"w": 1.06, "jaw": .9},
   "outfit": {"type": "suit", "jacket": "#1b1d26", "tie": "#2a4fa8", "trousers": "#1b1d26"}},
 "journalist_amy": {"name": "Amy Clarke", "role": "journalist", "voice": "bf_emma", "skin": "light", "hair": {"style": "bob", "color": "blonde"}, "brows": {"color": "#8a5a32"}, "head": {"w": .94, "jaw": .7}, "features": {"cheekLines": False}, "accessories": ["lanyard"],
   "outfit": {"type": "casual", "top": "#f2f2f2", "trousers": "#2b2f3a"}},
 "reporter_tom": {"name": "Tom Reyes", "role": "reporter", "voice": "am_adam", "skin": "tan", "hair": {"style": "curly", "color": "darkbrown"}, "beard": {"style": "short", "color": "darkbrown"}, "accessories": ["lanyard"],
   "outfit": {"type": "casual", "top": "#e9e330", "trousers": "#2b2f3a"}},
 "dad_carlos": {"name": "Carlos", "role": "father", "voice": "am_santa", "skin": "light", "hair": {"style": "short", "color": "black"}, "beard": {"style": "mustache", "color": "black"}, "head": {"w": 1.04, "h": 1.0, "jaw": .86},
   "outfit": {"type": "casual", "top": "#5a7f3a", "trousers": "#3a3f4f"}},
 "mum_elena": {"name": "Elena", "role": "mother", "voice": "af_heart", "skin": "light", "hair": {"style": "ponytail", "color": "darkbrown"}, "head": {"w": .94, "jaw": .7}, "features": {"cheekLines": False},
   "outfit": {"type": "casual", "top": "#c4503d", "trousers": "#2b2f3a"}},
 "ivan_keeper": {"name": "Ivan Petrov", "role": "goalkeeper", "voice": "am_fenrir", "skin": "pale", "hair": {"style": "buzz", "color": "blonde"}, "head": {"w": 1.04, "jaw": .9}, "build": {"height": 1.05},
   "outfit": {"type": "keeper", "shirt": "#3fb54a", "shirt2": "#2a8a36", "pattern": "hoops", "sleeve": "#3fb54a", "shorts": "#1b1b1f", "socks": "#3fb54a", "number": 1, "gloves": "#f2f2f2"},
   "variants": {"casual": {"outfit": {"type": "casual", "top": "#3a4a5f", "trousers": "#2b2f3a", "shoes": "#e8e8e8"}}, "kid": {"build": {"height": 0.7, "width": 0.85, "head": 1.12}, "outfit": {"type": "keeper", "shirt": "#f2c230", "shirt2": "#e0a020", "pattern": "plain", "sleeve": "#f2c230", "shorts": "#1b1b1f", "socks": "#f2c230", "number": 1, "gloves": "#ffffff"}}, "grunwald": {"outfit": {"type": "keeper", "shirt": "#1b1b1f", "shirt2": "#c8102e", "pattern": "band", "sleeve": "#1b1b1f", "shorts": "#1b1b1f", "socks": "#1b1b1f", "number": 1, "gloves": "#f2f2f2"}}}},
 "rico_mendoza": {"name": "Rico Mendoza", "role": "striker", "voice": "am_echo", "variants": {"kid": {"build": {"height": .64, "width": .8, "head": 1.14}, "hair": {"style": "short", "highlight": None}, "outfit": {"type": "casual", "top": "#f2c230", "trousers": "#3b6fb6", "shoes": "#e8e8e8"}}, "casual": {"outfit": {"type": "casual", "top": "#2b2f3a", "trousers": "#3b4a6b", "shoes": "#e8e8e8"}}, "suit": {"outfit": {"type": "suit", "jacket": "#1d2a6b", "tie": "#f2c230", "trousers": "#1d2a6b"}}}, "skin": "brown", "hair": {"style": "twists", "color": "black", "highlight": "#d9b45a"}, "nose": {"type": "round", "size": 1.05},
   "outfit": {"type": "kit", "team": "aurora_fc", "number": 9, "shirtName": "MENDOZA"}},
 "dani_ruiz": {"name": "Dani Ruiz", "role": "midfielder", "voice": "am_liam", "skin": "olive", "hair": {"style": "quiff", "color": "darkbrown"}, "beard": {"style": "stubble", "color": "darkbrown"},
   "outfit": {"type": "kit", "team": "aurora_fc", "number": 8, "shirtName": "RUIZ"}},
 "sam_okafor": {"name": "Sam Okafor", "role": "forward", "voice": "am_onyx", "skin": "dark", "hair": {"style": "dreads", "color": "black", "highlight": "#e9d48a"},
   "outfit": {"type": "kit", "team": "port_royal", "number": 11, "shirtName": "OKAFOR"}},
 "referee_klein": {"name": "Referee Klein", "role": "referee", "voice": "bm_lewis", "skin": "pale", "hair": {"style": "bald", "color": "grey", "sides": True}, "head": {"jaw": .9},
   "outfit": {"type": "kit", "team": "referee", "number": None}},
 "fan_bob": {"name": "Bob", "role": "superfan", "voice": "bm_fable", "skin": "pale", "hair": {"style": "spiky", "color": "ginger"}, "features": {"freckles": True}, "beard": {"style": "stubble", "color": "ginger"}, "build": {"width": 1.15},
   "outfit": {"type": "kit", "team": "aurora_fc", "number": 12, "shirtName": "BOB"}},
}
if __name__ == '__main__':
    os.makedirs(os.path.join(HERE, 'characters'), exist_ok=True)
    json.dump(teams, open(os.path.join(HERE, 'teams.json'), 'w'), indent=1)
    for k, v in C.items():
        v = dict(v); v['id'] = k
        json.dump(v, open(os.path.join(HERE, 'characters', k + '.json'), 'w'), indent=1)
    print(len(C), 'characters,', len(teams), 'teams')
