# The city

Everything on the first screen that is not text comes from here. You need
[Blender](https://www.blender.org) 4.5, Python 3, Chrome, and an NVIDIA card for
a bake in minutes instead of hours (`CYCLES=NONE` uses the processor).

```bash
W=city-work                      # any folder outside the repo
B="blender -b --factory-startup -P scripts/city/scene.py --"
G="<blender>/4.5/python/bin/python.exe scripts/city/grade.py"

python scripts/city/assets.py $W # 1. scanned concrete, asphalt and air units
node scripts/city/signs.mjs $W   # 2. the one name that glows down the street
# 3. render, for desk and phone: part, sky, format, scale, samples
$B $W street night desk 1 72;   $B $W street day desk 1 64
$B $W fog night desk 0.25 128;  $B $W fog day desk 0.25 128
$B $W letters night desk 1.5 64; $B $W letters day desk 1.5 48
# 4. film: part, sky, format
$G $W street night desk;  $G $W street day desk
$G $W letters night desk; $G $W letters day desk
# 5. the steel frame of the photo, and the photo in the light of the sign
blender -b --factory-startup -P scripts/city/frame.py -- $W frame night desk 900 96
node scripts/city/photo.mjs
node scripts/city/finish.mjs $W  # 6. into public/city/
```

A look at a change takes half a minute: scale 0.4 and 24 samples.
`CROP=left,right,bottom,top` (0 to 1) renders one corner in full.

| File         | What it does                                                         |
| ------------ | -------------------------------------------------------------------- |
| `scene.py`   | The city itself: what stands where, and every lamp                   |
| `kit.py`     | Materials, shapes, camera, fog and the renderer                      |
| `signs.mjs`  | Draws "dragondevs" for the bridge                                    |
| `assets.py`  | Fetches the scanned surfaces and objects                             |
| `frame.py`   | The steel frame around the photo                                     |
| `photo.mjs`  | Lights `skdrh-body.webp` in pink and blue, as `skdrh-neon.webp`      |
| `grade.py`   | Lays the fog in, grades the night teal, and splits it into four lights |
| `finish.mjs` | Packs it all for the page, draws rain and grain                      |

`SIGN`, `HI` and `PIER` in `scene.py` say where the sign, "say hi" and the wall
for the photo show in the picture. The page lays letters, link and sticker
exactly there, so change them together with the percentages in `app/globals.css`.

The only neon is our own: the sign, and the name on the bridge. The rest is
lamps and windows. By day the lamps are off and the sun does the work.

The scanned surfaces and objects are from [Poly Haven](https://polyhaven.com),
CC0. The rest is modelled here.
