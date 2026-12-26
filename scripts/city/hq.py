"""
The office of dragondevs at the end of the street, and its signboard.

It closes the street right behind the bridge: a hall two storeys high behind
glass, desks that climb towards a wall of screens, and more floors above. It is
lit like a real office, by plain white lamps and by its screens. The few things
in it that have a colour are in a light group of their own, `neon`, so that
grade.py leaves them alone.
"""
from kit import *  # noqa: F403
from cats import cat
from creatures import robot

LEFT, RIGHT = -6.6, 5.4
FRONT, BACK = 34.4, 52.0  # The glass, and the wall at the far end.
TOP = 8.6  # Of the hall.
MID = -0.6  # The middle of the street.
FLOOR = 3.8
X, Z = (1, 0, 0), (0, 0, 1)
# The second take: every screen shows something else, so the page can let them change.
LIVE = PART == "live"

shell = paint("hq shell", "#1b2026" if NIGHT else "#2c333c", 0.4, 0.5)
trim = paint("hq trim", "#3a424c" if NIGHT else "#4d5762", 0.34, 0.6)
black = plain("hq black", "#0b0c0f", 0.45)
floor = scan("hq floor", "concrete_floor_worn_001", "#a7a9aa", 0.5, dirt=0.25)
concrete = scan("hq concrete", "concrete_slab_wall", "#a4a7aa", 0.9, dirt=0.3)
oak = scan("hq oak", "oak_veneer_01", "#c9a27c", 0.75, dirt=0.1)
carpet = plain("hq carpet", "#2b3036", 0.95)
white = plain("hq white", "#c9ccce", 0.6)
pane = glazing("hq glass", "#e4eef2")
seat_ = plain("hq seat", "#1c2026", 0.8)

lamp_ = light("hq lamp", "#fff3e2", 7, AWAKE)
warm = light("hq warm lamp", "#ffcf96", 6, AWAKE)
line = {k: light(f"hq line {k}", c, 3.2, AWAKE) for k, c in (("cyan", "#35d6f5"), ("pink", "#ff3d8f"))}
led = {k: light(f"hq led {k}", c, 2.2, AWAKE) for k, c in (("cyan", "#4cc6f0"), ("green", "#54e08a"), ("amber", "#ffab52"))}
SCREENS = ["code-a", "code-b", "desk-a", "desk-b"]


def show(luck):
    """What is on a screen. Both takes draw the same luck, so nothing else moves."""
    k = luck.randrange(4)
    return screen(SCREENS[(k + 1 + k % 2) % 4 if LIVE else k], 2.2)


def ceiling(at, power, shape, colour="#fff1df", aim=(0, 0, -1), group="neon"):
    return lamp("AREA", at, colour, power * (1.5 if NIGHT else 1.8), group=group, aim=aim, shape=shape)


def strip(mat, x0, x1, y0, y1, z0, z1, group="neon"):
    box(mat, *sorted((x0, x1)), *sorted((y0, y1)), *sorted((z0, z1)), group)


def station(x, y, z, luck, wide=2.1, busy=0.75):
    """A desk seen from behind the robot that works there: oak on steel, two or three screens, a chair, a mug, a lamp."""
    box(oak, x - wide / 2, x + wide / 2, y, y + 0.8, z + 0.715, z + 0.75)
    for side in (-1, 1):
        e = x + side * (wide / 2 - 0.08)
        box(black, e - 0.02, e + 0.02, y + 0.06, y + 0.10, z, z + 0.715)
        box(black, e - 0.02, e + 0.02, y + 0.70, y + 0.74, z, z + 0.715)
        box(black, e - 0.02, e + 0.02, y + 0.06, y + 0.74, z + 0.67, z + 0.71)
    n = luck.choice((1, 2, 2, 3))
    w = min(0.72, (wide - 0.3) / n)
    for i in range(n):
        lean = (i - (n - 1) / 2) * 0.3
        at = Vector((x + (i - (n - 1) / 2) * (w + 0.02), y + 0.55 - abs(lean) * 0.3, z + 1.12))
        across = (math.cos(lean), -math.sin(lean), 0)
        panel(show(luck), at, across, Z, w * 0.95, w * 0.56, "neon")
        box(black, at.x - w * 0.49, at.x + w * 0.49, at.y + 0.008, at.y + 0.04, at.z - w * 0.30, at.z + w * 0.30, spin=-lean)
        box(black, at.x - 0.02, at.x + 0.02, at.y + 0.04, at.y + 0.07, z + 0.75, at.z)
        box(black, at.x - 0.12, at.x + 0.12, at.y - 0.05, at.y + 0.13, z + 0.75, z + 0.76)
    box(black, x - 0.22, x + 0.22, y + 0.12, y + 0.26, z + 0.75, z + 0.768)  # Keys.
    if luck.random() < 0.6:
        e = x + luck.choice((-1, 1)) * (wide / 2 - 0.2)
        rod(white, (e, y + 0.2, z + 0.75), (e, y + 0.2, z + 0.85), 0.04, 12)
    if luck.random() < 0.35:
        e = x - wide / 2 + 0.2
        hose(black, [(e, y + 0.6, z + 0.75), (e, y + 0.6, z + 1.15), (e + 0.2, y + 0.4, z + 1.3)], 0.012, 6)
        rod(warm, (e + 0.2, y + 0.4, z + 1.26), (e + 0.2, y + 0.4, z + 1.3), 0.05, 12, "city")
    # The chair stands where its owner left it.
    here = luck.random() < busy
    cx, cy = x + luck.uniform(-0.15, 0.15), y - (0.32 if here else 0.45)
    rod(black, (cx, cy, z + 0.06), (cx, cy, z + 0.44), 0.03, 8)
    for i in range(5):
        a = i * 2 * math.pi / 5 + luck.random()
        rod(black, (cx, cy, z + 0.08), (cx + math.cos(a) * 0.3, cy + math.sin(a) * 0.3, z + 0.05), 0.018, 6)
    box(seat_, cx - 0.24, cx + 0.24, cy - 0.24, cy + 0.24, z + 0.43, z + 0.49, spin=0 if here else luck.uniform(-0.6, 0.6))
    box(seat_, cx - 0.21, cx + 0.21, cy - 0.29, cy - 0.24, z + 0.56, z + 0.98, spin=0 if here else luck.uniform(-0.3, 0.3))
    if here:
        robot((cx, cy, z), math.pi / 2 + luck.uniform(-0.15, 0.15), "sit", 0, luck.randrange(1000), luck.uniform(0.98, 1.12))


def rack(x, y, z, face_, luck, tall=2.2, long=0.8):
    """A cabinet of servers behind a mesh door. `face_` is the way its small lights look."""
    box(black, *sorted((x, x - face_ * 0.7)), y + 0.01, y + long - 0.01, z, z + tall)
    h = z + 0.14
    while h < z + tall - 0.12:
        box(trim, *sorted((x, x + face_ * 0.008)), y + 0.07, y + long - 0.07, h, h + 0.11)
        for k in range(3):
            if luck.random() < 0.5:
                a = y + 0.1 + k * 0.05
                strip(led[luck.choice(("cyan", "green", "green", "amber"))], x + face_ * 0.008, x + face_ * 0.014, a, a + 0.022, h + 0.04, h + 0.06)
        h += 0.15


def plant(x, y, z, kind="potted_plant_01", big=1.0):
    prop(kind, (x, y, z), rnd.uniform(0, 6), big)


def hall():
    """Two storeys, open in the middle: desks below, servers on one gallery, a place to sit and talk on the other."""
    luck = random.Random(77)
    a, b, z = LEFT + 0.1, RIGHT - 0.1, 0.16
    box(floor, a, b, FRONT - 0.6, BACK, 0.0, z)
    box(concrete, a, b, BACK, BACK + 0.2, 0, TOP)
    for x0, x1 in ((a - 0.2, a), (b, b + 0.2)):
        box(concrete, x0, x1, FRONT, BACK, 0, TOP)
    box(shell, a, b, FRONT, BACK, TOP - 0.1, TOP + 0.1)
    for k in range(6):  # Beams, and what runs between them.
        y = FRONT + 1.6 + k * 3.0
        box(trim, a, b, y - 0.09, y + 0.09, TOP - 0.45, TOP - 0.1)
    for x, r in ((MID - 2.9, 0.26), (MID + 3.0, 0.16), (MID + 3.4, 0.07)):
        rod(trim, (x, FRONT, TOP - 0.75), (x, BACK, TOP - 0.75), r, 18)
    for x in (MID - 1.5, MID + 1.5):  # Two long lamps on wires, as in every office since 1960.
        box(shell, x - 0.07, x + 0.07, FRONT + 0.8, BACK - 1.0, TOP - 1.0, TOP - 0.92)
        strip(lamp_, x - 0.045, x + 0.045, FRONT + 0.85, BACK - 1.05, TOP - 1.015, TOP - 1.0)
        for k in range(6):
            rod(black, (x, FRONT + 1.6 + k * 3.0, TOP - 0.92), (x, FRONT + 1.6 + k * 3.0, TOP - 0.4), 0.008, 5)
        for k in range(4):
            ceiling((x, FRONT + 2.8 + k * 4.2, TOP - 1.05), 150, (0.3, 3.6))

    # The wall of screens: real ones, side by side, with the gaps you always see.
    wide = 8.2
    tall = wide * 1000 / 2400
    panel(screen("wall-b" if LIVE else "wall", 2.3), (MID, BACK - 0.16, 6.0), X, Z, wide, tall, "neon")
    box(black, MID - wide / 2 - 0.06, MID + wide / 2 + 0.06, BACK - 0.14, BACK, 6.0 - tall / 2 - 0.06, 6.0 + tall / 2 + 0.06)
    for i in range(1, 4):
        t = MID - wide / 2 + wide * i / 4
        box(black, t - 0.012, t + 0.012, BACK - 0.175, BACK - 0.14, 6.0 - tall / 2, 6.0 + tall / 2)
    box(black, MID - wide / 2, MID + wide / 2, BACK - 0.175, BACK - 0.14, 5.988, 6.012)

    # What makes it ours: a cold wash down one side of the hall and a pink one down the other, both faint.
    for side, colour in ((-1, "#3f9dff"), (1, "#ff4f98")):
        for k in range(3):
            ceiling((MID + side * 3.2, FRONT + 4 + k * 5.0, 5.9), 34, (0.2, 4.0), colour, (side, 0, 0.25), "neon")
    strip(line["pink"], MID - 4.2, MID + 4.2, BACK - 0.2, BACK - 0.17, 4.1, 4.125)

    # The floor climbs towards it, so that every desk is seen over the one in front.
    for k in range(4):
        y, up = FRONT + 4.2 + k * 3.2, z + 0.75 * k
        if k:
            box(oak, MID - 3.3, MID + 3.3, y - 0.9, y - 0.86, up - 0.75, up)
            box(carpet, MID - 3.3, MID + 3.3, y - 0.86, BACK, up - 0.75, up)
        for i in range(3 if k else 2):
            station(MID + ((i - 1) * 2.25 if k else (i - 0.5) * 3.6), y + 0.4, up, luck, 1.9)
    for x, y, up in ((MID - 3.0, FRONT + 6.9, 0.91), (MID + 3.0, FRONT + 10.1, 1.66), (MID - 3.0, FRONT + 13.3, 2.41)):
        plant(x, y, up, "potted_plant_02", 1.1)

    for side, wall_ in ((1, a), (-1, b)):
        edge = wall_ + side * 2.7
        box(concrete, *sorted((wall_, edge)), FRONT + 0.3, BACK, 4.0, 4.3)
        box(shell, *sorted((edge, edge + side * 0.04)), FRONT + 0.3, BACK, 3.96, 4.36)
        add(pane, [(edge, FRONT + 0.3, 4.3), (edge, BACK, 4.3), (edge, BACK, 5.3), (edge, FRONT + 0.3, 5.3)], [(0, 1, 2, 3)])
        rod(trim, (edge, FRONT + 0.3, 5.32), (edge, BACK, 5.32), 0.025, 8)
        for k in range(6):
            rod(trim, (edge, FRONT + 0.4 + k * 3.2, 0), (edge, FRONT + 0.4 + k * 3.2, 4.0), 0.09, 16)
        for h in (3.98, 7.7):
            for k in range(4):
                y = FRONT + 1.6 + k * 4.2
                rod(warm if side < 0 else lamp_, (wall_ + side * 1.4, y, h - 0.03), (wall_ + side * 1.4, y, h - 0.01), 0.11, 18, "neon")
                ceiling((wall_ + side * 1.4, y, h - 0.06), 60, (1.6, 1.6), "#ffd9ad" if side < 0 else "#eef4f6")
        for k in range(17 if side > 0 else 0):
            rack(wall_ + 0.75, FRONT + 1.2 + k * 0.9, 4.3, 1, luck)
    # On the right: oak, shelves, and somewhere soft to sit, for guests.
    for h0, h1 in ((z, 4.0), (4.3, TOP - 0.1)):
        for k in range(88):
            box(oak, b - 0.05, b, FRONT + 0.3 + k * 0.2, FRONT + 0.44 + k * 0.2, h0, h1)
    prop("modern_arm_chair_01", (b - 1.0, FRONT + 1.7, z), -math.pi / 2 - 0.5)
    prop("modern_arm_chair_01", (b - 1.1, FRONT + 3.9, z), -math.pi / 2 + 0.5)
    rod(oak, (b - 1.2, FRONT + 2.8, z + 0.4), (b - 1.2, FRONT + 2.8, z + 0.44), 0.36, 24)
    rod(black, (b - 1.2, FRONT + 2.8, z), (b - 1.2, FRONT + 2.8, z + 0.4), 0.03, 8)
    plant(b - 0.5, FRONT + 0.75, z, big=1.25)
    plant(a + 0.55, FRONT + 0.75, z, big=1.35)
    plant(b - 2.2, FRONT + 0.8, 4.3, "potted_plant_02", 1.2)
    station(a + 1.9, FRONT + 1.6, 4.3, luck, 1.7, 1.0)
    # The desk where you say who you are. Then some who do not sit, and the one who really runs the place.
    cat((a + 2.1, FRONT + 2.3, z + 1.14), -1.2, "sit", 0.3, "white", HAIRS=25000)
    box(oak, a + 0.7, a + 2.6, FRONT + 2.0, FRONT + 2.1, z, z + 1.1)
    box(white, a + 0.65, a + 2.65, FRONT + 1.95, FRONT + 2.7, z + 1.1, z + 1.14)
    for x, y, h, turn, pose, seed in (
        (a + 1.6, FRONT + 3.0, z, -math.pi / 2, "stand", 5), (MID + 0.55, FRONT + 2.1, z, 2.6, "stand", 8), (MID - 0.25, FRONT + 2.3, z, -0.3, "stand", 21),
        (b - 1.7, FRONT + 2.4, 4.3, -2.2, "stand", 12), (b - 1.0, FRONT + 3.2, 4.3, 2.7, "stand", 31), (MID + 2.7, FRONT + 6.2, z + 0.75, 1.9, "walk", 14),
    ):
        robot((x, y, h), turn, pose, 0.3, seed, 0.95 + seed % 3 * 0.12)


def entrance():
    """Steel and glass, and a gate with its corners off, like the letters of the sign."""
    y, wide, tall = FRONT, 3.35, TOP - 0.35
    for x in (LEFT + 0.2, MID - wide - 0.2, MID + wide + 0.2, RIGHT - 0.2):
        box(shell, x - 0.09, x + 0.09, y - 0.22, y + 0.1, 0, TOP + 0.4)
    box(shell, LEFT, RIGHT, y - 0.3, y + 0.2, TOP - 0.1, TOP + 0.9)
    for x0, x1 in ((LEFT + 0.29, MID - wide - 0.29), (MID + wide + 0.29, RIGHT - 0.29)):
        box(shell, x0, x1, y - 0.1, y + 0.05, 4.05, 4.25)
        box(shell, (x0 + x1) / 2 - 0.03, (x0 + x1) / 2 + 0.03, y - 0.08, y + 0.04, 0.16, TOP)
        for z0, z1 in ((0.2, 4.05), (4.25, TOP - 0.1)):
            add(pane, [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [(0, 1, 2, 3)])
    gate = [(MID - wide, 0.16), (MID - wide, tall - 1.1), (MID - wide + 1.1, tall), (MID + wide - 1.1, tall), (MID + wide, tall - 1.1), (MID + wide, 0.16)]
    for (x0, z0), (x1, z1) in zip(gate, gate[1:]):
        rod(trim, (x0, y, z0), (x1, y, z1), 0.16, 4)
        rod(line["cyan"], (x0, y - 0.15, z0), (x1, y - 0.15, z1), 0.014, 6, "neon")
    # Glass above the doors, and the doors themselves, slid open.
    box(shell, MID - wide, MID + wide, y - 0.07, y + 0.05, 3.0, 3.12)
    for t in (MID - 1.12, MID + 1.12):
        box(shell, t - 0.03, t + 0.03, y - 0.06, y + 0.04, 3.12, tall)
    for x0, x1 in ((MID - wide + 0.1, MID - 1.5), (MID + 1.5, MID + wide - 0.1)):
        add(pane, [(x0, y, 0.2), (x1, y, 0.2), (x1, y, 3.0), (x0, y, 3.0)], [(0, 1, 2, 3)])
        for t in (x0, x1):
            box(shell, t - 0.03, t + 0.03, y - 0.05, y + 0.05, 0.16, 3.0)
    for k in range(3):
        box(concrete, LEFT, RIGHT, y - 0.7 - k * 0.45, y, 0, 0.16 - k * 0.05)


def floors():
    """The floors above the bridge. From the street you mostly see their ceilings."""
    luck = random.Random(90)
    x0, x1, base = LEFT + 1.0, RIGHT - 1.5, TOP + 0.9
    box(shell, LEFT, RIGHT, FRONT - 0.2, BACK, TOP, base)
    # On a phone our sign hangs in front of whatever is higher than this, and it needs a quiet sky.
    count = 3 if FORMAT == "desk" else 2
    for k in range(count):
        low, high = base + k * FLOOR, base + (k + 1) * FLOOR
        box(concrete, x0 - 0.3, x1 + 0.3, FRONT - 0.45, BACK, low - 0.18, low + 0.18)
        box(white, x0, x1, FRONT, FRONT + 6.5, high - 0.26, high - 0.18)
        box(concrete, x0, x1, FRONT + 6.5, FRONT + 6.7, low, high)
        for x in (x0, x1):
            box(concrete, x - 0.1, x + 0.1, FRONT, FRONT + 6.5, low, high)
        t = x0 + 1.0
        while t < x1 - 1:  # Lamps set in the ceiling. One of them is always broken.
            for i in range(3):
                y = FRONT + 1.0 + i * 2.0
                on = luck.random() < 0.8
                strip(lamp_ if on else white, t, t + 1.1, y, y + 0.28, high - 0.27, high - 0.258)
                if on and i < 2:
                    ceiling((t + 0.55, y + 0.14, high - 0.3), 26, (1.1, 0.3))
            t += 2.3
        for i in range(3):
            station(x0 + 1.6 + i * 3.2, FRONT + 1.1, low + 0.18, luck, 2.2)
        robot((x0 + 3.1 + k * 2.4, FRONT + 0.7, low + 0.18), -1.4 + k * 0.5, "stand", 0, 40 + k, 1.2)
        plant(x0 + (0.6 if k % 2 else 8.2), FRONT + 0.7, low + 0.18, big=1.2)
        n = 6
        for i in range(n):
            t0, t1 = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            box(shell, t0 - 0.045, t0 + 0.045, FRONT - 0.15, FRONT + 0.05, low, high)
            add(pane, [(t0, FRONT, low + 0.18), (t1, FRONT, low + 0.18), (t1, FRONT, high - 0.18), (t0, FRONT, high - 0.18)], [(0, 1, 2, 3)])
            if luck.random() < 0.45:  # A blind, pulled down as far as someone needed.
                drop = luck.uniform(0.4, 1.5)
                box(white, t0 + 0.07, t1 - 0.07, FRONT + 0.1, FRONT + 0.12, high - 0.2 - drop, high - 0.2)
    top = base + count * FLOOR
    for x in (x0 - 0.3, x1 + 0.3):
        box(concrete, x - 0.22, x + 0.22, FRONT - 0.8, FRONT + 1.4, base - 0.4, top + 1.0)
    box(concrete, x0 - 0.3, x1 + 0.3, FRONT - 0.45, BACK, top, top + 0.9)


def office():
    hall()
    entrance()
    floors()


# ── The signboard ────────────────────────────────────────────────────────────

def letters(curves, place, thick, front, side, glow_):
    """Channel letters, as a sign maker builds them: a steel rim, a lit face set into it, and light out of the back."""
    for name, mat, z, deep, group in (("rim", side, 0.0, thick, "city"), ("face", front, thick / 2 + 0.004, 0.004, "neon"), ("back", glow_, -thick / 2 - 0.004, 0.003, "neon")):
        for ob in curves:
            data = ob.data.copy()
            data.materials.clear()
            data.materials.append(mat)
            scale = ob.matrix_world.to_scale()[0]
            data.fill_mode = "BOTH"
            data.extrude, data.offset, data.bevel_depth = deep / 2 / scale, (0.0 if name == "rim" else -0.014 / scale), (0.006 / scale if name == "rim" else 0)
            new = bpy.data.objects.new(name, data)
            new.matrix_world = place @ Matrix.Translation((0, 0, z)) @ ob.matrix_world
            new.lightgroup = group
            scene.collection.objects.link(new)


def signboard(bridge):
    """My company's name, over its own door: a steel box bolted to the bridge, with the letters standing off it."""
    y, low, high = bridge
    wide, tall, deep = 9.0, 2.34, 0.5
    x0, x1, z0 = MID - wide / 2, MID + wide / 2, (low + high) / 2 - tall / 2
    z1, near = z0 + tall, y - 0.32 - deep
    rim = gunmetal("board rim", "#7b848e", 0.32, 0.012)
    sheet = gunmetal("board sheet", "#2a3038", 0.42, 0.006, 0.4)
    box(sheet, x0 + 0.05, x1 - 0.05, near + 0.10, y - 0.32, z0 + 0.05, z1 - 0.05)
    n = 5
    for k in range(n):  # Sheets with a gap between them, and a screw in every corner.
        a, b = x0 + 0.12 + (wide - 0.24) * k / n + 0.006, x0 + 0.12 + (wide - 0.24) * (k + 1) / n - 0.006
        box(sheet, a, b, near + 0.07, near + 0.10, z0 + 0.12, z1 - 0.12)
        for x in (a + 0.07, b - 0.07):
            for z in (z0 + 0.2, z1 - 0.2):
                rod(rim, (x, near + 0.06, z), (x, near + 0.07, z), 0.018, 6)
    for a, b, c, d in ((x0, x1, z0, z0 + 0.12), (x0, x1, z1 - 0.12, z1), (x0, x0 + 0.12, z0, z1), (x1 - 0.12, x1, z0, z1)):
        box(rim, a, b, near, y - 0.3, c, d)
    box(rim, x0 - 0.06, x1 + 0.06, near - 0.07, y - 0.26, z1, z1 + 0.035)  # A lip that keeps the rain off.
    for x in (x0 + 0.8, MID - 1.6, MID + 1.6, x1 - 0.8):  # What it hangs on.
        box(rim, x - 0.07, x + 0.07, y - 0.34, y + 0.02, z0 + 0.2, z1 + 0.16)
        rod(rim, (x, near + 0.12, z1 + 0.03), (x, y + 0.02, z1 + 0.42), 0.025, 8)
    hose(black, [(x1 - 0.5, y - 0.3, z0 + 0.02), (x1 - 0.5, y - 0.3, z0 - 0.14), (x1 + 0.5, y - 0.1, z0 - 0.14), (x1 + 0.5, y - 0.1, z1)], 0.02)

    # The mark and the name, set together and then stood in the middle.
    before = set(bpy.data.objects)
    bpy.ops.import_curve.svg(filepath=os.path.join(HERE, "art", "dragondevs.svg"))
    mark = [o for o in bpy.data.objects if o not in before]
    size = 1.36
    pts = [o.matrix_world @ Vector(c) for o in mark for c in o.bound_box]
    lo, hi = [Vector([f(p[i] for p in pts) for i in range(3)]) for f in (min, max)]
    k = size / (hi.y - lo.y)
    data = bpy.data.curves.new("name", "FONT")
    data.body, data.font, data.size = "dragondevs", bpy.data.fonts.load(os.path.join(HERE, "../../assets/gabarito-800.ttf")), 1.62
    data.space_character = 0.99
    word = bpy.data.objects.new("name", data)
    scene.collection.objects.link(word)
    layer.update()
    long = word.dimensions.x
    gap = 0.36
    start = -(size + gap + long) / 2
    for o in mark:
        o.matrix_world = Matrix.Translation((start, -size / 2, 0)) @ Matrix.Scale(k, 4) @ Matrix.Translation((-lo.x, -lo.y, 0)) @ o.matrix_world
    word.matrix_world = Matrix.Translation((start + size + gap, -0.40, 0))
    place = Matrix.Translation((MID, near - 0.03, (z0 + z1) / 2)) @ Matrix.Rotation(math.pi / 2, 4, "X")
    front = light("board face", "#f2f7fa", 1.7, 1.0 if NIGHT else 0.75)
    letters([*mark, word], place, 0.13, front, gunmetal("board letter", "#59626c", 0.34, 0.006), light("board halo", "#dff1fa", 5.0, 1.0 if NIGHT else 0.5))
    for o in [*mark, word]:
        bpy.data.objects.remove(o)


# ── The way there ────────────────────────────────────────────────────────────

def street():
    """What stands about in any street, and one neon sign."""
    y, z, wide, tall = 28.6, 5.85, 0.7, 2.32
    x = LEFT + 0.45 + wide / 2
    box(shell, x - wide / 2 - 0.05, x + wide / 2 + 0.05, y, y + 0.2, z - tall / 2 - 0.05, z + tall / 2 + 0.05)
    panel(screen("ship", 2.2), (x, y - 0.01, z), X, Z, wide, tall, "neon")
    for h in (-0.32, 0.32):
        rod(trim, (LEFT, y + 0.1, z + h * tall), (LEFT + 0.45, y + 0.1, z + h * tall), 0.03, 8)
    for x, y, turn in ((LEFT + 0.75, 20.6, math.pi / 2), (RIGHT - 0.6, 26.8, -math.pi / 2)):
        prop("utility_box_02", (x, y, 0.15), turn)
        if y < 24:
            cat((x + 0.05, y - 0.1, 0.15 + 1.12), -0.9, "sit", 0.6, "black", HAIRS=25000)
    prop("metal_trash_can", (LEFT + 0.75, 15.1, 0.15), 0.6, part=("metal_trash_can", "metal_trash_can_handle_left", "metal_trash_can_handle_right"))
    prop("trashbag", (LEFT + 0.72, 15.75, 0.15), 1.0)
    prop("trashbag", (LEFT + 1.2, 15.55, 0.15), 2.7, 0.9)
    for y in (24.2, 11.6):
        prop("modular_street_seating", (LEFT + 1.0, y, 0.15), math.pi / 2, part=("legs_single", "legs_double", "seat_bench", "seat", "crossbar"))
    for x, y in ((MID - 4.3, FRONT - 2.3), (MID + 4.0, FRONT - 2.3)):  # Trees by the door, in boxes.
        box(concrete, x - 0.45, x + 0.45, y - 0.45, y + 0.45, 0.0, 0.62)
        plant(x, y, 0.35, big=1.7)
    prop("security_camera_01", (MID + 3.3, FRONT - 0.5, 7.4), math.pi)
