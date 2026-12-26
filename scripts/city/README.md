# The city

Everything on the first screen that is not text comes from here. You need
[Blender](https://www.blender.org) 4.5 or newer, Python 3, Chrome, and an NVIDIA card for
a bake in minutes instead of hours (`CYCLES=NONE` uses the processor).

```bash
W=city-work                      # any folder outside the repo
B="blender -b --factory-startup -P scripts/city/scene.py --"
G="<blender>/4.5/python/bin/python.exe scripts/city/grade.py"

python scripts/city/assets.py $W # 1. scanned surfaces, plants, benches and bins
node scripts/city/signs.mjs $W   # 2. what the screens show, and the neon sign
# 3. render, for desk and phone: part, sky, format, scale, samples
$B $W street night desk 1 72;   $B $W street day desk 1 64
$B $W fog night desk 0.25 128;  $B $W fog day desk 0.25 128
$B $W letters night desk 1.5 64; $B $W letters day desk 1.5 48
$B $W live night desk 1 48;     $B $W live day desk 1 48
$B $W cat night desk 1.5 20;    $B $W cat day desk 1.5 20     # phones: scale 1
# 4. film: part, sky, format
$G $W street night desk;  $G $W street day desk
$G $W letters night desk; $G $W letters day desk
$G $W live night desk;    $G $W live day desk
$G $W cat night desk;     $G $W cat day desk
node scripts/city/photo.mjs      # 5. my photo, as a poster
node scripts/city/finish.mjs $W  # 6. into public/city/
```

A look at a change takes half a minute: scale 0.4 and 24 samples.
`CROP=left,right,bottom,top` (0 to 1) renders one corner in full.

Without Blender, `pip install bpy numpy scikit-image OpenImageIO` does the same job: run
`scene.py` and `grade.py` with that Python, and leave out `blender -b
--factory-startup -P`.

| File         | What it does                                                         |
| ------------ | -------------------------------------------------------------------- |
| `scene.py`   | The city itself: what stands where, and every lamp                   |
| `hq.py`      | The dragondevs office, its signboard, and what stands in the street  |
| `cat.py`     | The black cat: a skeleton, flesh, 60,000 hairs, and its poses        |
| `motion.py`  | What the cat does, how it gets from one pose to the next, and the crates it climbs |
| `kit.py`     | Materials, shapes, camera, fog and the renderer                      |
| `signs.mjs`  | Draws the screens in the office, and the one neon sign               |
| `assets.py`  | Fetches the scanned surfaces and objects                             |
| `photo.mjs`  | Prints `skdrh-body.webp` in black on paper, as `poster-city.webp`, and what is left of an older poster under it, `poster-old.webp` |
| `grade.py`   | Lays the fog in, grades the night teal, and splits it into four lights |
| `finish.mjs` | Packs it all for the page, draws rain and grain                      |

`SIGN`, `HI` and `PIER` in `scene.py` say where the sign, "say hi" and the wall
for the photo show in the picture. The page lays letters, link and poster
exactly there, so change them together with the percentages in `app/globals.css`.

The street ends at the office of dragondevs, right behind the bridge that carries
its signboard. It is lit like a real office, day and night, in a light group of
its own (`neon`) so that the teal grade of the night leaves its colours alone. On
the page it comes on with the city. Keep it calm: plain lamps, screens, one line
of light around the gate. Our sign comes first, so nothing may glow right behind
the dragon or its frame. The other lamps are off by day, when the sun does the work.

Two parts are there to keep it alive. `live` is the office again with something
else on every screen; the page fades between the two. `cat` is one black cat, a
picture for every moment of everything it can do, cut out of the street in its own
light. Nobody else lives here: no people, no robots.

`clips()` in `motion.py` is the list of what the cat does. Every clip starts and
ends in a pose another one starts or ends in, so the page can put them in any
order. Paws on the ground do not move, jumps fall at 9.8 m/s², and it is always in
the picture somewhere. When it sits, head and tail are separate pictures, so that
it can look at the pointer. `ONLY=wash,lie EVERY=6` renders a few moments for a look.
`components/cat.tsx` is its mind.

Walls are `weathered()` in `kit.py`: two scans, and then forty years of rain. Water
runs down from every joint, the foot of the wall is damp, plaster lets go in patches.

The scanned surfaces and objects are from [Poly Haven](https://polyhaven.com),
CC0. The cat needs `scikit-image` in the Python that Blender runs. The rest is modelled here.
