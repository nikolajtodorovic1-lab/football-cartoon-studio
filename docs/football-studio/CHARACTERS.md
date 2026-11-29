# Characters

A character is one JSON file. The same file draws the person in every scene, so faces never drift.
Library: `studio/library/characters/` (17 original characters). Story-only or real-person caricatures: `stories/<story>/characters/<id>.json` (same schema, overrides the library). Preview any set with `fcs stills`.

```json
{
 "id": "rico_mendoza", "name": "Rico Mendoza", "role": "striker", "voice": "am_echo",
 "skin": "brown",                       // pale light tan olive brown dark deep, or "#hex"
 "head": {"w": 1, "h": 1, "jaw": 0.78, "chin": 0},      // jaw 0.65 (pointy) .. 0.95 (square)
 "hair": {"style": "twists", "color": "black", "highlight": "#d9b45a", "headband": null, "line": 0.26, "length": 1},
 "beard": {"style": "none", "color": null},             // none stubble short full goatee mustache
 "brows": {"thick": 1, "color": null, "tilt": 0},
 "eyes": {"size": 1, "spacing": 1, "look": 0.45},
 "nose": {"type": "round", "size": 1.05},               // hook (default) round small long
 "mouth": {"width": 1}, "ears": {"size": 1},
 "features": {"freckles": false, "wrinkles": false, "cheekLines": true, "mole": false, "glasses": null},
 "build": {"height": 1, "width": 1, "head": 1, "limbs": 1},
 "accessories": ["armband"],                            // armband medal lanyard
 "outfit": {"type": "kit", "team": "aurora_fc", "kit": "home", "number": 9, "shirtName": "MENDOZA"},
 "variants": { "kid": {"build": {"height": 0.64, "head": 1.14}, "outfit": {"type": "casual", "top": "#f2c230"}},
               "suit": {"outfit": {"type": "suit", "jacket": "#1d2a6b", "tie": "#f2c230"}} }
}
```
- **Hair styles**: short side slick quiff spiky curly twists fade afro long bob ponytail bun dreads buzz bald (+ `sides` for bald with side hair).
- **Outfits**: `kit` (needs a `team` from `library/teams.json` or explicit `shirt, shirt2, pattern [plain stripes thinstripes hoops halves sash band shoulders], trim, shorts, socks, sockTrim, boots, number, shirtName, numberColor`), `keeper` (+ `gloves`, long sleeves), `suit` (`jacket, tie, trousers, shirtUnder`), `coat` (+ `scarf`), `casual` (`top, trousers, shoes`), `tracksuit` (`top, trousers, stripe`).
- **Variants** share the face and override anything; use them in a scene with `"variant": "kid"`. A one-scene change: `"outfit": {...}` on the actor.
- **Voices** (Kokoro): am_michael am_adam am_echo am_eric am_fenrir am_liam am_onyx am_puck am_santa bm_daniel bm_fable bm_george bm_lewis af_heart af_bella af_nicole af_sarah bf_emma bf_isabella bf_alice. Keep each speaking character different from the narrator.
- **Teams** (`library/teams.json`): original clubs/national-style kits (aurora_fc, garnet_city, port_royal, celeste, la_roja, les_bleus, three_lions, canarinho, oranje, zebras, sky_city, grunwald, referee). Add a team with `home`/`away` kits and an optional `badge` colour. Do not reproduce real crests.

## Caricatures of real players
Pick the 3-4 features people recognise (hair shape and colour, beard, skin tone, build, shirt number) and exaggerate them gently; leave the rest to the shared style. Keep the club/country as colours only. Example: `{"id": "the_number_ten", "skin": "light", "hair": {"style": "long", "color": "brown", "headband": "#1b1b1f"}, "build": {"height": 0.9}, "outfit": {"type": "kit", "shirt": "#7cc0ea", "shirt2": "#ffffff", "pattern": "stripes", "number": 10}}`.
