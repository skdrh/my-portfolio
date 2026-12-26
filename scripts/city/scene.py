"""
The city behind the headline, built and lit in Blender. One street, two skies.

    blender -b --factory-startup -P scripts/city/scene.py -- <work> <part> <night|day> <desk|phone> <scale> <samples>

`part` is `street` (everything but the five letters), `fog` (only the lit air),
`letters` (each letter alone, so that the page can drop them), `live` (the
office again, with something else on every screen) or `alive` (cats and
robots, one step at a time). Metres, x to
the right, y down the street, z up. At night every kind of light is rendered on
its own (`amb`, `city`, `rose`, `blue`), so the page can switch them on one
after another. grade.py turns the result into pictures. See README.md in this
folder.
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403
import hq  # noqa: E402
from cats import cat  # noqa: E402
from creatures import drone, robot, rover  # noqa: E402

X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
LEFT, RIGHT = -6.6, 5.4  # The two walls of the canyon.
KERB_L, KERB_R = -4.3, 3.5
FLOOR = 3.6
BRIDGE = (30.0, 8.3, 11.0)  # How far off it is, and its height above the road.

hull = paint("hull", "#161b21" if NIGHT else "#343c46", 0.42, 0.4)
plate = paint("plate", "#252c34" if NIGHT else "#4c5661", 0.4, 0.45)
steel = paint("steel", "#4b545d", 0.32, 0.7)
black = plain("black", "#07080a", 0.5)
stone = scan("stone", "concrete_slab_wall", "#8a9299" if NIGHT else "#8096ad", 0.85, dirt=0.55)
cast = scan("cast", "dirty_concrete", "#767e86" if NIGHT else "#748aa0", 0.85, dirt=0.45)
old = weathered("old concrete", "#94989b" if NIGHT else "#8f9396", 0.62)
old_high = weathered("old concrete, up there", "#878c90" if NIGHT else "#93999f", 0.75, joint=FLOOR, foot=-9, crack=0.7)
brick = scan("brick", "brick_wall_10", "#b7aba3" if NIGHT else "#b5b2b0", 0.95, dirt=0.6, bump=1.4)
pipe = galvanised("pipe", "#6d7378", 0.8)
wall = plain("plaster", "#a39a8c", 0.8)
floor = plain("floor", "#3a332c", 0.35)
wood = plain("wood", "#3b2a1c", 0.5)
pane = glazing("glass")
night = plain("dark glass", "#0b1015", 0.05)
linen, grey = cloth("linen", "#c9b79c"), cloth("grey cloth", "#8d949c")

# Rooms have warm lamps, offices and shops cooler ones. None is coloured.
WARM = [light(f"lamp warm {k}", c, p, INDOORS) for k, (c, p) in enumerate((("#ffb066", 9), ("#ffc080", 15), ("#ffa452", 5), ("#ffcf9c", 20)))]
COOL = [light(f"lamp cool {k}", c, p, INDOORS) for k, (c, p) in enumerate((("#cfe6f5", 12), ("#f3efe4", 18)))]
down = light("downlight", "#ffd9ab", 26, INDOORS)
cold = light("cold lamp", "#e2f2f8", 20, INDOORS)
street_led = light("street led", "#ffd3a1", 60, INDOORS)
red = light("red", "#ff2a20", 40)


# ── Pieces ───────────────────────────────────────────────────────────────────

def neon(mat, points, r, group, closed=False, hidden=False):
    """A bent glass tube through `points`."""
    data = bpy.data.curves.new("tube", "CURVE")
    data.dimensions, data.bevel_depth, data.bevel_resolution, data.use_fill_caps = "3D", r, 2, True
    line = data.splines.new("POLY")
    line.points.add(len(points) - 1)
    for p, q in zip(line.points, points):
        p.co = (*q, 1)
    line.use_cyclic_u = closed
    data.materials.append(mat)
    ob = bpy.data.objects.new("tube", data)
    ob.lightgroup = group
    ob.visible_camera = not hidden
    scene.collection.objects.link(ob)
    return ob


def room(x, into, y0, y1, z0, z1, luck, lamps, deep=3.6):
    """A lit room behind glass: walls, a lamp on the ceiling, some furniture, sometimes a curtain."""
    out = lambda a, b: sorted((x - into * a, x - into * b))
    back = x - into * deep
    add(wall, [(back, y0, z0), (back, y1, z0), (back, y1, z1), (back, y0, z1)], [(0, 1, 2, 3)])
    for y in (y0, y1):
        add(wall, [(x, y, z0), (back, y, z0), (back, y, z1), (x, y, z1)], [(0, 1, 2, 3)])
    add(floor, [(x, y0, z0), (back, y0, z0), (back, y1, z0), (x, y1, z0)], [(0, 1, 2, 3)])
    add(wall, [(x, y0, z1), (back, y0, z1), (back, y1, z1), (x, y1, z1)], [(0, 1, 2, 3)])
    mid, half = (y0 + y1) / 2 + luck.uniform(-0.3, 0.3), luck.uniform(0.25, 0.5)
    at = luck.uniform(1.2, deep - 1.0)
    box(luck.choice(lamps), *out(at - half, at + half), mid - half, mid + half, z1 - 0.1, z1 - 0.06, "city")
    for _ in range(luck.choice((1, 2, 2, 3))):  # A table, a shelf, a sofa: only their outlines matter.
        w, d, y = luck.uniform(0.4, 1.3), luck.uniform(0.6, deep - 0.8), luck.uniform(y0 + 0.1, max(y0 + 0.2, y1 - 1.3))
        box(luck.choice((wood, plate, black)), *out(d, d + 0.5), y, min(y + w, y1 - 0.05), z0, z0 + luck.choice((0.45, 0.75, 1.1, 1.9)))
    if luck.random() < 0.45:
        w = (y1 - y0) * luck.uniform(0.25, 1.0)
        a = y0 if luck.random() < 0.5 else y1 - w
        ribs(luck.choice((linen, linen, grey)), (x - into * 0.22, a, z0), (0, w, 0), (0, 0, z1 - z0), (into, 0, 0), max(3, round(w / 0.14)), 0.05)


def facade(x, into, y0, y1, z0, z1, seed, bay=3.3):
    """A side of the canyon: concrete, glass, and people who are still up. `into` is the way the street is."""
    luck = random.Random(seed)
    out = lambda a, b: sorted((x + into * a, x + into * b))
    box(hull, *out(-9, -3.7), y0, y1, z0, z1)
    rows, cols = int((z1 - z0) / FLOOR), max(1, round((y1 - y0) / bay))
    bay = (y1 - y0) / cols
    for r in range(rows + 1):
        z = z0 + r * FLOOR
        box(cast, *out(-3.7, 0.42 if r % 4 == 0 else 0.14), y0, y1, z - 0.2, z + 0.2)
    for i in range(cols + 1):
        t = y0 + i * bay
        box(old_high, *out(-3.7, 0.3 if i % 3 == 0 else 0.0), t - (0.22 if i % 3 == 0 else 0.1), t + (0.22 if i % 3 == 0 else 0.1), z0, z1)
    for r in range(rows):
        low, high = z0 + r * FLOOR + 0.2, z0 + (r + 1) * FLOOR - 0.2
        lamps = COOL if luck.random() < 0.18 else WARM
        for c in range(cols):
            edge = 0.22 if c % 3 == 0 else 0.1
            a, b = y0 + c * bay + edge, y0 + (c + 1) * bay - (0.22 if (c + 1) % 3 == 0 else 0.1)
            kind = luck.random()
            if kind < 0.16:  # Brick, with a grille in it.
                box(brick, *out(-0.4, -0.06), a, b, low, high)
                for i in range(7):
                    box(black, *out(-0.06, -0.03), a + 0.7, b - 0.7, high - 1.1 + i * 0.1, high - 1.05 + i * 0.1)
                continue
            lit = luck.random() < 0.42
            sill = low + (0.0 if luck.random() < 0.4 else 0.8)
            if sill > low:
                box(old_high if (r + c) % 3 else brick, *out(-0.4, -0.04), a, b, low, sill)
            if lit:
                room(x - into * 0.15, into, a, b, low, high, luck, lamps)
            p = x - into * 0.14
            add(pane if lit else night, [(p, a, sill), (p, b, sill), (p, b, high), (p, a, high)], [(0, 1, 2, 3)])
            n = luck.choice((2, 3, 3))
            for i in range(n + 1):
                t = a + (b - a) * i / n
                box(hull, *out(-0.2, -0.06), t - 0.035, t + 0.035, sill, high)
            for t in (sill + 0.03, high - 0.03, *((high - 0.75,) if luck.random() < 0.5 else ())):
                box(hull, *out(-0.2, -0.06), a, b, t - 0.035, t + 0.035)
            if kind > 0.8:  # A balcony, with a glass rail.
                box(cast, *out(0, 1.15), a, b, low - 0.2, low - 0.04)
                q = x + into * 1.12
                add(pane, [(q, a, low), (q, b, low), (q, b, low + 1.0), (q, a, low + 1.0)], [(0, 1, 2, 3)])
                rod(steel, (q, a, low + 1.02), (q, b, low + 1.02), 0.025, 8)
                for t in (a, b):
                    rod(steel, (q, t, low - 0.1), (q, t, low + 1.02), 0.02, 8)


def shops(x, into, y0, y1, seed):
    """The ground floor: tall glass under a canopy, most of it still lit."""
    luck = random.Random(seed)
    out = lambda a, b: sorted((x + into * a, x + into * b))
    top = 4.05
    box(hull, *out(-9, -5.2), y0, y1, 0.1, top + 0.35)
    box(plate, *out(-5.2, 1.3), y0, y1, top, top + 0.35)
    n = round((y1 - y0) / 5.2)
    step = (y1 - y0) / n
    for k in range(n + 1):
        y = y0 + k * step
        box(old, *out(-5.2, 0.06), y - 0.24, y + 0.24, 0.1, top)
    for k in range(n):
        a, b = y0 + k * step + 0.3, y0 + (k + 1) * step - 0.3
        for y in (a + (b - a) * 0.25, a + (b - a) * 0.75):  # Small lamps in the canopy.
            rod(down, (x + into * 0.8, y, top - 0.012), (x + into * 0.8, y, top - 0.002), 0.055, 14, "city")
            ob = lamp("SPOT", (x + into * 0.8, y, top - 0.05), "#ffd3a0", 240 if NIGHT else 0, 0.05, aim=(0, 0, -1))
            ob.data.spot_size, ob.data.spot_blend = 1.5, 0.6
        if k % 4 == 2:  # Closed: dark panels.
            ribs(hull, (x - into * 0.5, a, 0.15), (0, b - a, 0), (0, 0, top - 0.15), (into, 0, 0), round((b - a) / 0.3), 0.05)
            continue
        inside = x - into * 0.12
        back = x - into * 5.1
        add(wall, [(back, a, 0.15), (back, b, 0.15), (back, b, top), (back, a, top)], [(0, 1, 2, 3)])
        add(floor, [(inside, a, 0.155), (back, a, 0.155), (back, b, 0.155), (inside, b, 0.155)], [(0, 1, 2, 3)])
        for y in (a, b):
            add(wall, [(inside, y, 0.15), (back, y, 0.15), (back, y, top), (inside, y, top)], [(0, 1, 2, 3)])
            ribs(wood, (inside - into * 0.3, y, 0.15), (-into * 4.3, 0, 0), (0, 0, 2.5), (0, 1 if y == a else -1, 0), 43, 0.05)
        glow = luck.choice((WARM[1], WARM[3], COOL[1], WARM[1]))
        # Most are warm, and one sells something cold.
        fill = ("#ffb469", "#ffc793", "#ffb469", "#cfe4ea", "#ffbf80")[k % 5]
        lamp("AREA", (x - into * 2.6, (a + b) / 2, top - 0.4), fill, 330 if NIGHT else 14, aim=(into * 0.45, 0, -1), shape=(3.0, b - a - 0.6))
        for d in (1.6, 3.4):
            box(glow, *out(-d - 0.12, -d + 0.12), a + 0.4, b - 0.4, top - 0.25, top - 0.2, "city")
        for z in (0.9, 1.5, 2.1, 2.7):  # Shelves on the back wall.
            box(wood, *out(-5.05, -4.7), a + 0.3, b - 0.3, z - 0.025, z + 0.025)
            y = a + 0.35
            while y < b - 0.6:
                w, h = luck.uniform(0.08, 0.3), luck.uniform(0.12, 0.42)
                box(luck.choice((wall, plate, wood, steel)), *out(-5.0, -4.78), y, y + w, z + 0.025, z + 0.025 + h)
                y += w + luck.uniform(0.04, 0.3)
        w = luck.uniform(1.4, 2.6)
        box(wood, *out(-3.2, -2.5), a + 0.5, a + 0.5 + w, 0.15, 1.15)
        box(plate, *out(-3.25, -2.45), a + 0.45, a + 0.55 + w, 1.15, 1.2)
        for i in range(3):  # Lamps on cords over the counter.
            y = a + 0.7 + i * 0.8
            rod(black, (x - into * 2.8, y, 2.75), (x - into * 2.8, y, top), 0.008, 5)
            rod(WARM[3], (x - into * 2.8, y, 2.6), (x - into * 2.8, y, 2.75), 0.07, 14, "city")
        for _ in range(2):  # Stools at the window.
            y = luck.uniform(a + 0.6, b - 0.6)
            rod(black, (x - into * 1.2, y, 0.15), (x - into * 1.2, y, 0.85), 0.025, 8)
            rod(wood, (x - into * 1.2, y, 0.85), (x - into * 1.2, y, 0.9), 0.17, 16)
        add(pane, [(inside, a, 0.15), (inside, b, 0.15), (inside, b, top), (inside, a, top)], [(0, 1, 2, 3)])
        for t in (a + 0.03, a + (b - a) * 0.36, a + (b - a) * 0.64, b - 0.03):
            box(hull, *out(-0.18, -0.06), t - 0.03, t + 0.03, 0.15, top)
        for z in (0.2, 2.85, top - 0.03):
            box(hull, *out(-0.18, -0.06), a, b, z - 0.04, z + 0.04)


def tower(mat, x, y, w, d, h, seed, tiers=2, beacon=False):
    """Further off: boxes on top of each other, with ledges and piers to catch the light."""
    luck = random.Random(seed)
    base = 0.0
    for k in range(tiers):
        top = h * (0.74 if k < tiers - 1 else 1.0)
        half, deep = w / 2 * (1 - 0.22 * k), d / 2 * (1 - 0.22 * k)
        box(mat, x - half, x + half, y - deep, y + deep, base, top, "city")
        n = max(2, round(half / 3.0))
        for i in range(n + 1):
            t = x - half + i * 2 * half / n
            box(plate, t - 0.22, t + 0.22, y - deep - 0.45, y - deep, base, top + 1.0)
        for i in range(3):
            t = y - deep + i * deep
            for side in (-1, 1):
                box(plate, *sorted((x + side * half, x + side * (half + 0.45))), t - 0.22, t + 0.22, base, top + 1.0)
        z = base + luck.uniform(6, 14)
        while z < top - 2:
            box(plate, x - half - 0.35, x + half + 0.35, y - deep - 0.6, y + deep, z, z + 0.7)
            z += luck.uniform(14, 26)
        for _ in range(3):
            a = luck.uniform(x - half, x + half - 3)
            box(plate, a, a + luck.uniform(1.5, 3), y - deep + 1, y, top, top + luck.uniform(1.5, 4))
        base = top
    if beacon:
        rod(plate, (x, y, h), (x, y, h * 1.12), 0.2, 6)
        rod(red, (x, y, h * 1.12), (x, y, h * 1.12 + 0.5), 0.3, 8, "city")


def street_lamp(x, y, over):
    """A slim pole, an arm over the road, and a pool of light on the tarmac."""
    tall = 7.2
    rod(hull, (x, y, 0.1), (x, y, 1.1), 0.09, 12)
    rod(hull, (x, y, 1.1), (x, y, tall), 0.055, 12)
    rod(hull, (x, y, tall - 0.05), (x + over, y, tall + 0.18), 0.04, 10)
    end = x + over
    box(hull, end - 0.42, end + 0.42, y - 0.13, y + 0.13, tall + 0.14, tall + 0.24)
    box(street_led, end - 0.34, end + 0.34, y - 0.09, y + 0.09, tall + 0.125, tall + 0.14, "city")
    ob = lamp("SPOT", (end, y, tall + 0.08), "#ffc88e", 1500 if NIGHT else 0, 0.12, aim=(0, 0, -1))
    ob.data.spot_size, ob.data.spot_blend = 2.5, 0.7


# ── The street ───────────────────────────────────────────────────────────────

def ground():
    """Stone slabs from wall to wall, no two at quite the same height, and all of them wet at night."""
    wet = 1.0 if NIGHT else 0.25
    luck = random.Random(5)
    tar = scan("tar", "worn_asphalt", "#59606a" if NIGHT else "#8fa9c4", 0.55, wet=wet, dirt=0.3)
    tones = [scan(f"slab {k}", "concrete_floor_worn_001", c, r, wet=wet, dirt=0.5, bump=1.3, pools=0.64) for k, (c, r) in enumerate((
        ("#5c646c" if NIGHT else "#8c9dad", 0.5), ("#6a727a" if NIGHT else "#9bacbb", 0.62), ("#4d555d" if NIGHT else "#7d8fa0", 0.42)))]
    grate = gunmetal("grate", "#3a4149", 0.3, 0.004)
    add(tar, [(-160, 62, 0), (160, 62, 0), (160, 420, 0), (-160, 420, 0)], [(0, 1, 2, 3)])
    box(black, -160, 160, -8, 62, -0.3, -0.07)
    y = -4.0
    while y < 62:
        long = luck.choice((0.9, 1.2, 1.2, 1.5))
        x = KERB_L + 0.34 - luck.uniform(0, 0.9)
        while x < KERB_R - 0.34:
            w = luck.choice((0.9, 1.2, 1.5, 1.8))
            a, b = max(x, KERB_L + 0.34), min(x + w, KERB_R - 0.34)
            if b - a > 0.05:
                box(luck.choice(tones), a + 0.007, b - 0.007, y + 0.007, y + long - 0.007, -0.08, luck.uniform(-0.004, 0.004))
            x += w
        y += long
    for x, side in ((KERB_L, 1), (KERB_R, -1)):
        low, high = sorted((x + side * 0.16, x + side * 0.34))
        for k in range(330):  # The gutter: a bar every ten centimetres, for as far as anyone can count.
            box(grate, low, high, -2 + k * 0.1, -1.94 + k * 0.1, -0.04, -0.004)
        for e in (low, high):
            box(grate, e - 0.012, e + 0.012, -4, 62, -0.06, 0.0)
        box(cast, *sorted((x, x + side * 0.16)), -4, 70, -0.05, 0.15)
        for k in range(7):  # Up to the steps of the office.
            at = x - side * 0.4
            rod(hull, (at, 6.4 + k * 3.8, 0.15), (at, 6.4 + k * 3.8, 1.0), 0.055, 14)
            rod(steel, (at, 6.4 + k * 3.8, 0.9), (at, 6.4 + k * 3.8, 0.94), 0.058, 14)
    for x0, x1 in ((LEFT - 1, KERB_L), (KERB_R, RIGHT + 1)):
        n = round((x1 - x0) / 0.75)
        w = (x1 - x0) / n
        for r in range(98):
            y = -4 + r * 0.75
            for i in range(n):
                box(luck.choice(tones), x0 + i * w + 0.005, x0 + (i + 1) * w - 0.005, y + 0.005, y + 0.745, -0.05, 0.15 + luck.uniform(-0.002, 0.002))
    for x, over, first in ((KERB_L - 0.45, 1.9, 17), (KERB_R + 0.45, -1.9, 25)):
        street_lamp(x, first, over)


def canyon():
    shops(LEFT, 1, 2.0, 48.0, 3)
    facade(LEFT, 1, 2.0, 48.0, 4.6, 40.6, 12)
    shops(RIGHT, -1, 3.0, 40.0, 8)
    facade(RIGHT, -1, 3.0, 40.0, 4.6, 33.4, 31)

    # The bridge. hq.py hangs my company's name on it.
    y, low, high = BRIDGE
    box(hull, LEFT, RIGHT, y, y + 3.2, low, high)
    n = 11
    for k in range(n):
        w = (RIGHT - LEFT) / n
        box(plate, LEFT + k * w + 0.012, LEFT + (k + 1) * w - 0.012, y - 0.04, y, low + 0.22, high - 0.22)
    for z in (low, high):
        box(plate, LEFT, RIGHT, y - 0.22, y + 3.4, z - 0.14, z + 0.14)
    for x in (-4.4, -1.6, 1.2, 4.0):  # Flat lamps in its underside. The haze below shows their light.
        box(cold, x - 0.5, x + 0.5, y + 1.2, y + 1.8, low - 0.16, low - 0.145, "city")
        ob = lamp("SPOT", (x, y + 1.5, low - 0.2), "#d8ecf5", 1300 if NIGHT else 0, 0.3, aim=(0, 0, -1))
        ob.data.spot_size, ob.data.spot_blend = 1.7, 0.8


def city():
    near = windows("tower near", "#3a4046", 1.35, 3.3, 0.32, 0.2, 3.4)
    mid = windows("tower mid", "#3d444c", 1.5, 3.4, 0.32, 0.3, 3.4)
    far = windows("tower far", "#434b55", 2.2, 3.9, 0.3, 0.35, 3.0)
    tower(near, 14.5, 66, 17, 16, 74, 2)
    tower(near, -17.5, 64, 20, 18, 92, 5)
    tower(mid, 25, 108, 26, 22, 128, 9, beacon=True)
    tower(mid, -33, 116, 28, 22, 112, 11)
    tower(mid, -4.0, 176, 30, 26, 168, 7, 3, beacon=True)
    tower(mid, 40, 172, 30, 26, 146, 14)
    luck = random.Random(23)
    for k in range(26):
        x = -190 + k * 15 + luck.uniform(-5, 5)
        tower(far, x, 240 + luck.uniform(0, 130), luck.uniform(14, 26), 20, luck.uniform(60, 220), 40 + k, luck.choice((1, 2)), luck.random() < 0.25)
    # The glow of streets we cannot see: violet from one side, teal from the other.
    lamp("AREA", (12, 47, 5), "#8f78d8", 1500 if NIGHT else 0, aim=(-1, -0.15, 0.1), shape=(9, 7))
    lamp("AREA", (-7.2, 51.5, 7), "#5fb0bd", 2600 if NIGHT else 0, aim=(1, -0.25, 0), shape=(6, 11))


def wires():
    """What every old wall collects: cables, coolers, pipes. None of it is lit, and all of it is needed."""
    luck = random.Random(14)
    j = lambda k=0.2: luck.uniform(-k, k)
    for y0, y1, z, n, sag in ((12.5, 15, 9.4, 5, 0.7), (18, 16, 12.4, 6, 0.9), (22, 19, 17.0, 4, 1.2), (25, 27, 13.6, 5, 0.8), (34, 36, 14.0, 4, 1.0)):
        for k in range(n):
            cable((LEFT, y0 + j(), z + k * 0.13), (RIGHT, y1 + j(), z + k * 0.11 + j()), sag + j(0.3), luck.uniform(0.012, 0.026))
    for x, into, ends in ((LEFT, 1, (3, 46)), (RIGHT, -1, (5, 38))):
        for k in range(5):  # Along the wall, from hook to hook.
            y = ends[0]
            while y < ends[1]:
                step = luck.uniform(4, 7)
                cable((x + into * 0.5, y, 4.75 + k * 0.05), (x + into * 0.5, y + step, 4.75 + k * 0.05), luck.uniform(0.05, 0.3), 0.012, 10)
                y += step
        for k in range(9):
            y, z = luck.uniform(*ends), 4.6 + FLOOR * luck.randint(1, 6) + 0.25
            prop("exterior_aircon_unit", (x + into * 0.42, y, z), into * math.pi / 2, 1.1, "exterior_aircon_unit")
            rod(steel, (x + into * 0.12, y + 0.7, z), (x + into * 0.12, y + 0.7, z - luck.uniform(2, 6)), 0.025, 8)
        for k in range(4):
            y = luck.uniform(*ends)
            for d in range(luck.choice((1, 2, 3))):
                rod(steel, (x + into * 0.16, y + d * 0.2, 4.6), (x + into * 0.16, y + d * 0.2, 30), 0.05, 10)
    rod(steel, (LEFT + 0.75, 2, 4.62), (LEFT + 0.75, 47, 4.62), 0.07, 12)


# ── The wall my photo is stuck on ────────────────────────────────────────────

# How far away it stands, where it starts (0 to 1 across the picture), and how high it is.
PIER = {"desk": (6.0, 0.785, 12.0), "phone": (5.0, 0.575, 3.12)}[FORMAT]


def pier():
    """It faces the lens, so a flat photo lies flat on it. The page does the sticking."""
    depth, start, high = PIER
    left = (start - 0.5) * depth / FOCAL

    def slab(mat, u0, u1, z0, z1, back, front, group="amb"):
        pts = [Vector((EYE.x, EYE.y, 0)) + AHEAD * (depth - w) + ACROSS * u + Vector((0, 0, z)) for z in (z0, z1) for u, w in ((u0, front), (u1, front), (u1, back), (u0, back))]
        add(mat, pts, CUBE, group)

    slab(old, left, left + 6, 0, high, -0.9, -0.05)
    at_ = lambda u, z, w: Vector((EYE.x, EYE.y, z)) + AHEAD * (depth - w) + ACROSS * (left + u)
    # Cast plates with real gaps between them, none of them quite in line.
    luck = random.Random(6)
    wide, tall = 1.95, 1.62
    z = 0.42
    while z < high - 0.05:
        top = min(z + tall, high - 0.03)
        for k in range(3):
            u = left + 0.02 + k * wide
            front = luck.uniform(-0.007, 0.007)
            slab(old, u + 0.009, u + wide - 0.009, z + 0.009, top - 0.009, -0.05, front)
            for hx in (0.42, wide - 0.42):  # The holes left by the bolts of the mould, one with its plug still in.
                for hz in (0.36, tall - 0.36):
                    if z + hz < top - 0.1 and k * wide + hx > 0.55:
                        c = at_(0.02 + k * wide + hx, z + hz, front)
                        rod(black, c - AHEAD * 0.0008, c + AHEAD * 0.02, 0.017, 20)
                        ring = [c - AHEAD * 0.001 + ACROSS * (math.cos(t) * 0.021) + Vector((0, 0, math.sin(t) * 0.021)) for t in (i * math.pi / 10 for i in range(21))]
                        hose(old, ring, 0.0045, 6)
        z += tall
    slab(old, left - 0.02, left + 6, 0, 0.4, -0.05, 0.035)
    slab(hull, left - 0.03, left + 0.03, 0, high, -0.92, 0.012)
    if high < 5:
        slab(old, left - 0.1, left + 6, high, high + 0.12, -1.0, 0.14)
    for u, r in ((0.17, 0.045), (0.30, 0.032), (0.385, 0.018)):  # Pipes, with a sleeve and a clamp every so often.
        rod(pipe, at_(u, 0.0, 0.02 + r), at_(u, high, 0.02 + r), r, 24)
        rod(pipe, at_(u, 1.38 + u, 0.02 + r), at_(u, 1.50 + u, 0.02 + r), r * 1.22, 24)
        for k in range(int(high / 0.9)):
            low = 0.62 + k * 0.9
            slab(pipe, left + u - r - 0.035, left + u + r + 0.035, low, low + 0.032, 0.0, 0.006)
            slab(pipe, left + u - r - 0.004, left + u + r + 0.004, low, low + 0.032, 0.0, 2 * r + 0.026)
            for e in (-r - 0.022, r + 0.022):
                rod(steel, at_(u + e, low + 0.016, 0.0), at_(u + e, low + 0.016, 0.014), 0.007, 6)
    slab(hull, left + 0.52, left + 1.32, 0.5, 0.92, 0.0, 0.03)  # A vent.
    slab(black, left + 0.555, left + 1.285, 0.53, 0.89, 0.03, 0.032)
    for k in range(9):
        z = 0.545 + k * 0.038
        pts = [at_(u, z + dz, w) for dz, w in ((0.0, 0.05), (0.03, 0.03), (0.033, 0.034), (0.003, 0.054)) for u in (0.555, 1.285)]
        add(pipe, pts, [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6), (6, 7, 1, 0)])
    for u in (0.535, 1.305):
        for z in (0.52, 0.9):
            rod(steel, at_(u, z, 0.03), at_(u, z, 0.036), 0.009, 6)
    # One lamp above, as in a gallery.
    middle = left + (1.45 if FORMAT == "desk" else 1.05)
    height = 4.25 if FORMAT == "desk" else high - 0.02
    at = Vector((EYE.x, EYE.y, height)) + AHEAD * (depth - 0.75) + ACROSS * middle
    lamp("AREA", at, "#e3e8ee", 19 if NIGHT else 0, aim=AHEAD * 0.7 - Vector((0, 0, 1)), shape=(1.5, 0.1))
    at = Vector((EYE.x, EYE.y, 2.0)) + AHEAD * (depth - 2.6) + ACROSS * (left - 1.8)
    lamp("AREA", at, "#6f9fd0", 16 if NIGHT else 0, 1.4, aim=AHEAD * 0.8 + ACROSS)


# ── Our sign ─────────────────────────────────────────────────────────────────

# Left, top and width of the whole logo in the picture, and how far away it hangs. app/globals.css has the same numbers.
SIGN = {"desk": (0.028, 0.155, 0.49, 5.3), "phone": (0.03, 0.125, 0.94, 5.7)}[FORMAT]
LOGO = (1958, 748)
UNIT = SIGN[2] * SIGN[3] / FOCAL / LOGO[0]  # Metres per unit of the logo.
NEAR = (UNIT / 0.0026) ** 2  # A smaller sign needs less light on it.
HANG = Matrix.Translation(spot(SIGN[0], SIGN[1], SIGN[3])) @ FACING @ Matrix.Diagonal((UNIT, -UNIT, UNIT, 1))
# From the units of the letters in data/glyphs.ts to those of the logo.
LETTER = (454.8, 492.3, 0.252774)
METAL, FACE = -95, 0  # How far from the front of the letters things sit, in logo units.


def on_sign(x, y, z=0.0):
    """Logo units to metres. `z` comes towards you."""
    return HANG @ Vector((x, y, z))


def cut(name, loops, mat, back, front, group="amb", bevel=0.0):
    """A shape cut from a sheet, holes and all. `bevel` breaks its edges, and stays inside the outline."""
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions, data.fill_mode = "2D", "BOTH"
    data.extrude = (front - back) / 2 - bevel
    data.bevel_depth, data.bevel_resolution, data.offset = bevel, 2, -bevel
    for loop in loops:
        line = data.splines.new("POLY")
        line.points.add(len(loop) - 1)
        for p, (x, y) in zip(line.points, loop):
            p.co = (x, y, 0, 1)
        line.use_cyclic_u = True
    data.materials.append(mat)
    ob = bpy.data.objects.new(name, data)
    ob.matrix_world = HANG @ Matrix.Translation((0, 0, (front + back) / 2))
    ob.lightgroup = group
    scene.collection.objects.link(ob)
    return ob


def bolt(x, y, z, r, mat):
    """A hex bolt in a washer. Nobody looks at it, and everybody would miss it."""
    turn = (x * 7 + y * 3) % 1.0
    ring = lambda n, k, t=0.0: [(x + math.cos(t + i * 2 * math.pi / n) * k, y + math.sin(t + i * 2 * math.pi / n) * k) for i in range(n)]
    cut("washer", [ring(20, r * 1.5)], mat, z - 1, z + 1.2, bevel=0.5)
    cut("bolt", [ring(6, r, turn), ring(12, r * 0.42)], mat, z, z + 4.5, bevel=0.9)
    cut("socket", [ring(12, r * 0.45)], black, z, z + 2)


def polygon(d):
    """Loops of a path made of M, L, H, V and Z."""
    loops, at = [], (0.0, 0.0)
    for op, args in re.findall(r"([MLHVZ])([^MLHVZ]*)", d):
        n = [float(v) for v in re.findall(r"-?[\d.]+", args)]
        if op == "M":
            loops.append([])
        if op in "ML":
            for a, b in zip(n[::2], n[1::2]):
                at = (a, b)
                loops[-1].append(at)
        elif op == "H":
            for a in n:
                at = (a, at[1])
                loops[-1].append(at)
        elif op == "V":
            for b in n:
                at = (at[0], b)
                loops[-1].append(at)
    return loops


def our_sign():
    """The dragon, cut from clean steel and traced in rose. The letters are striped in blue."""
    here = os.path.dirname(os.path.abspath(__file__))
    svg = open(os.path.join(here, "../../public/skdrh-dragon.svg"), encoding="utf8").read()
    loops = []
    for tag in re.findall(r"<path[^>]+>", svg):
        tx, ty = re.search(r"translate\(([-\d.]+),([-\d.]+)\)", tag).groups()
        loops += [[(a + float(tx), b + float(ty)) for a, b in loop] for loop in polygon(re.search(r' d="([^"]+)"', tag).group(1)) if len(loop) > 2]
    # The logo has its letters in it. Ours are real ones, so those stay out.
    inside = lambda loop: min(p[1] for p in loop) > 480 and max(p[1] for p in loop) < 738 and max(p[0] for p in loop) - min(p[0] for p in loop) < 700
    loops = [loop for loop in loops if not inside(loop)]
    dark, mid, pale = gunmetal("gun dark", "#39404a", 0.36, 3 * UNIT), gunmetal("gun mid", "#59626d", 0.32, 3 * UNIT), gunmetal("gun pale", "#8b939c", 0.28, 3 * UNIT)
    cut("dragon", loops, dark, METAL - 16, METAL, bevel=1.6)

    # The housing the letters stand in, built up in layers like anything that has to survive outside.
    plaque = [(352, 511), (457, 446), (1541, 442), (1632, 516), (1575, 520), (1571, 696), (1636, 746), (326, 746), (392, 692), (402, 515)]
    well = [(432, 474), (1541, 471), (1541, 722), (430, 722)]
    cut("box", [plaque], dark, METAL - 150, METAL - 22, bevel=5)
    cut("rim", [plaque, well], gunmetal("gun rim", "#6d7681", 0.3, 3 * UNIT), METAL - 30, METAL + 4, bevel=4)
    cut("lip", [[(424, 466), (1549, 463), (1549, 730), (422, 730)], well], pale, METAL - 24, METAL + 7, bevel=1.5)
    cut("panel", [well], gunmetal("gun well", "#1d232b", 0.42, 3 * UNIT), METAL - 40, METAL - 22)
    for k in range(3):  # Plates with gaps between them, in the well.
        a = 440 + k * 366
        cut("plate", [[(a, 482), (a + 360, 482), (a + 360, 704), (a + 344, 714), (a, 714)]], dark, METAL - 24, METAL - 15, bevel=2)
    for k in range(26):  # Vents along the bottom.
        a = 700 + k * 22
        cut("vent", [[(a, 733), (a + 12, 733), (a + 9, 742), (a - 3, 742)]], black, METAL + 1, METAL + 6)
    for x0, x1 in ((560, 660), (1300, 1400)):  # Clamps that hold it to the arms behind.
        cut("clamp", [[(x0, 728), (x1, 728), (x1 + 12, 742), (x1 + 12, 764), (x1 - 4, 774), (x0 + 4, 774), (x0 - 12, 764), (x0 - 12, 742)]], mid, METAL - 60, METAL + 10, bevel=3)
        for a in (x0 + 14, x1 - 14):
            bolt(a, 752, METAL + 10, 7, pale)
    for a, b in ((474, 459), (1524, 456), (980, 457), (724, 458), (1236, 457), (414, 735), (1558, 735), (412, 600), (1560, 600)):
        bolt(a, b, METAL + 4, 5.5, pale)

    # The tubes run just in front of the edges of the metal.
    rose, blue = light("rose", "#ff1c74", 4.4), light("blue frame", "#3f6bff", 6.5)
    for loop in loops:
        w = max(p[0] for p in loop) - min(p[0] for p in loop)
        h = max(p[1] for p in loop) - min(p[1] for p in loop)
        if w + h < 46:
            continue
        kept = [loop[0]]
        for p in loop[1:]:
            if math.hypot(p[0] - kept[-1][0], p[1] - kept[-1][1]) > 7:
                kept.append(p)
        runs, low = [], None
        for p in kept + kept[:1]:
            now = p[1] > 440
            if now != low:
                if runs:
                    runs[-1][1].append(p)
                runs.append((now, []))
                low = now
            runs[-1][1].append(p)
        for low, run in runs:
            if len(run) > 1:
                neon(blue if low else rose, [on_sign(x, y, METAL + 10) for x, y in run], (3.4 if low else 2.7) * UNIT, "blue" if low else "rose")

    letters()
    lamp("AREA", on_sign(980, 600, 60), "#3f78ff", (34 if NIGHT else 4) * NEAR, 0.4, "blue", HANG.to_3x3() @ Vector((0, 0.35, 1)), (2.4, 0.5))

    # "say hi", outlined, in a box of its own underneath.
    font = bpy.data.fonts.load(os.path.join(here, "../../assets/gabarito-800.ttf"))
    x, y, w, h = HI
    corner = lambda x, y, w, h, c: [(x + c, y), (x + w - c, y), (x + w, y + c), (x + w, y + h - c), (x + w - c, y + h), (x + c, y + h), (x, y + h - c), (x, y + c)]
    inner = corner(x + 8, y + 8, w - 16, h - 16, 10)
    cut("hi box", [corner(x - 7, y - 7, w + 14, h + 14, 16)], dark, METAL - 120, METAL - 24, bevel=4)
    cut("hi rim", [corner(x - 7, y - 7, w + 14, h + 14, 16), inner], mid, METAL - 30, METAL - 4, bevel=3)
    cut("hi well", [inner], dark, METAL - 40, METAL - 22)
    for a in (x + 1, x + w - 1):
        for b in (y + 22, y + h - 22):
            bolt(a, b, METAL - 4, 4.5, pale)
    for depth, r, mat in ((-8, 2.6, light("pink", "#ff4fa6", 7)),):
        data = bpy.data.curves.new("say hi", "FONT")
        data.body, data.font, data.size = "say hi", font, h * 0.98
        data.align_x, data.align_y = "CENTER", "CENTER"
        data.space_character = 1.12
        data.fill_mode, data.bevel_depth, data.bevel_resolution = "NONE", r, 2
        data.materials.append(mat)
        ob = bpy.data.objects.new("say hi", data)
        ob.matrix_world = HANG @ Matrix.Translation((x + w / 2, y + h * 0.5, METAL + depth)) @ Matrix.Diagonal((1, -1, 1, 1))
        ob.lightgroup = "rose"
        scene.collection.objects.link(ob)

    # Arms back to the building, so nobody asks what holds it up.
    side = LEFT if FORMAT == "desk" else RIGHT
    for gx, gy in ((560, 560), (1500, 560), (560, 700), (1500, 700)):
        a = on_sign(gx, gy, METAL - 150)
        rod(dark, a, Vector((side, a.y + 1.6, a.z)), 0.045)
    for gx in (620, 1420):
        a = on_sign(gx, 430, METAL - 60)
        cable(a, (side, a.y + 2.4, a.z + 3.4), 0.02, 0.012, 4)
    for gx in (x + w * 0.2, x + w * 0.8):
        rod(pale, on_sign(gx, 740, METAL - 60), on_sign(gx, y + 4, METAL - 60), 0.02)
    # Metal is only as good as what it mirrors: a long soft light above, one on each side.
    glow = 1.0 if NIGHT else 0.3
    face_ = HANG.to_3x3()
    for (gx, gy, gz), aim, shape, colour, power in (
        ((980, -420, 900), (0, 1, -0.9), (4.2, 0.5), "#cfe2ff", 62), ((-500, 300, 700), (1, 0.1, -0.7), (0.4, 2.2), "#8fd8ff", 60), ((2500, 300, 700), (-1, 0.1, -0.7), (0.4, 2.2), "#ff9cc4", 60),
    ):
        ob = lamp("AREA", on_sign(gx, gy, gz), colour, power * glow * NEAR, aim=face_ @ Vector(aim), shape=shape)
        ob.lightgroup = "amb"
    # A strip that washes the metal from below, or the dragon would be a hole in the sky.
    lamp("AREA", on_sign(980, 420, 150), "#ff4f9a", (16 if NIGHT else 2) * NEAR, 0.4, "rose", HANG.to_3x3() @ Vector((0, -0.6, -1)), (2.4, 0.2))


# The "say hi" box: left, top, width and height in logo units.
HI = (860, 772, 560, 132) if FORMAT == "desk" else (720, 776, 520, 128)
# Room around each letter for its glow, in the units of data/glyphs.ts. Also in finish.mjs.
PAD = 350
shown = {}


def letters():
    text = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../data/glyphs.ts"), encoding="utf8").read()
    body = gunmetal("letter", "#4a5f8c", 0.3, 3 * UNIT)
    edge = gunmetal("letter rim", "#8fa3c8", 0.26, 3 * UNIT)
    stripe, line = light("stripe", "#8ec2ff", 5.5), light("line", "#1f62ff", 9)
    for char, gx, gy, w, h, d in re.findall(r'char: "(\w)",\s*x: ([\d.]+),\s*y: ([\d.]+),\s*w: ([\d.]+),\s*h: ([\d.]+),\s*d: "([^"]+)"', text):
        ox, oy, k = LETTER[0] + float(gx) * LETTER[2], LETTER[1] + float(gy) * LETTER[2], LETTER[2]
        loops = [[(ox + a * k, oy + b * k) for a, b in loop] for loop in polygon(d)]
        mine = [cut(f"letter {char}", loops, body, METAL - 8, -10, bevel=2.2), cut(f"rim {char}", [*loops], edge, -20, -8, bevel=1.4)]
        # Bars of light across the letter, the way hotels did it.
        high = float(h) * k
        rows = 9
        for r in range(rows):
            y = oy + high * (r + 0.5) / rows
            cuts = []
            for loop in loops:
                for (ax, ay), (bx, by) in zip(loop, loop[1:] + loop[:1]):
                    if (ay > y) != (by > y):
                        cuts.append(ax + (y - ay) / (by - ay) * (bx - ax))
            cuts.sort()
            for a, b in zip(cuts[::2], cuts[1::2]):
                if b - a > 16:
                    mine.append(neon(stripe, [on_sign(a + 9.5, y, -4), on_sign(b - 9.5, y, -4)], 4.3 * UNIT, "blue"))
        for loop in loops:
            mine.append(neon(line, [on_sign(a, b, -5) for a, b in loop], 2.0 * UNIT, "blue", True))
        shown[char] = (mine, (ox, oy, float(w) * k, high))


# The part of the picture `live` renders again: left, right, bottom and top. Whole pixels, or it would jump.
OFFICE = {"desk": (0.5, 0.75, 0.325, 1.0), "phone": (0.1, 0.575, 0.4, 0.74)}[FORMAT]
# Who moves: how far off, how high, how far to the side the picture is taken, the room it needs (wide, high,
# below its feet) in metres, how many pictures one round takes, and how to pose it.
ALIVE = {
    "cat": (14.0, 0.0, 2.6, (0.86, 0.56, 0.05), 12, lambda at, turn, t: cat(at, turn, "walk", t, "white")),
    "robot": (19.0, 0.0, 3.2, (0.86, 1.12, 0.05), 16, lambda at, turn, t: robot(at, turn, "walk", t, 1, 0.75, umbrella=NIGHT)),
    "rover": (24.0, 0.0, 4.0, (0.80, 1.00, 0.05), 10, lambda at, turn, t: rover(at, turn, t)),
    "drone": (22.0, 5.75, 3.6, (0.86, 0.50, 0.22), 2, lambda at, turn, t: drone(at, turn, t)),
    "bench": (11.9, 0.64, -2.72, (0.66, 0.56, 0.05), 16, lambda at, turn, t: cat(at, -0.75, "sit", t, "black")),
}


def alive(name, apart):
    """Everyone alone, in the light of the street. app/globals.css has the places this prints, and lets them walk."""
    for ob in scene.objects:
        ob.visible_camera = False
    ahead = math.atan2(ACROSS.y, ACROSS.x)
    for who, (depth, z, side, (w, h, under), steps, pose) in ALIVE.items():
        if "ONLY" in os.environ and who not in os.environ["ONLY"]:
            continue
        at = EYE + AHEAD * depth + ACROSS * side
        at.z = z
        across, up = w * FOCAL / depth, h * FOCAL / depth * WIDE / HIGH
        left = 0.5 + side * FOCAL / depth - across / 2
        low = 1 - HORIZON + (z - under - EYE.z) * FOCAL / depth * WIDE / HIGH
        crop(left, left + across, low, low + up)
        print(f"PLACE {who}: left {left * 100:.2f}% top {(1 - low - up) * 100:.2f}% width {across * 100:.3f}% height {up * 100:.3f}%")
        for step in range(steps):
            them = pose(at, ahead, step / steps)
            render(f"{name}-alive-{who}-{step:02d}", apart, "Alpha")
            for ob in them:
                bpy.data.objects.remove(ob)


if __name__ == "__main__":
    ground()
    canyon()
    city()
    hq.office()
    hq.signboard(BRIDGE)
    hq.street()
    wires()
    pier()
    our_sign()
    lamp("AREA", (-1.0, 2.5, 6.5), "#7fa8d8", 60 if NIGHT else 0, 3.0, "amb", (0.0, 0.7, -0.7))
    build_heaps()
    sky()
    camera()
    apart = setup(NIGHT, PART in ("letters", "alive"))
    name = f"{FORMAT}-{MODE}"
    if PART == "letters":
        for ob in scene.objects:
            ob.visible_camera = False
        for char, (mine, (x, y, w, h)) in shown.items():
            for ob in mine:
                ob.visible_camera = True
            # The box around the letter, and room for its glow.
            pad = PAD * LETTER[2]
            left, right = [SIGN[0] + v / LOGO[0] * SIGN[2] for v in (x - pad, x + w + pad)]
            top, low = [SIGN[1] + v / LOGO[0] * SIGN[2] * WIDE / HIGH for v in (y - pad, y + h + pad)]
            crop(left, right, 1 - low, 1 - top)
            render(f"{name}-letter-{char}", apart, "Alpha")
            for ob in mine:
                ob.visible_camera = False
    elif PART == "alive":
        alive(name, apart)
    elif PART == "fog":
        fog()
        render(f"{name}-fog", apart)
    else:
        # The letters are pictures of their own; here they only throw their light.
        for mine, _ in shown.values():
            for ob in mine:
                ob.visible_camera = False
        if PART == "live":
            crop(*OFFICE)
            name += "-live"
        render(name, apart)
