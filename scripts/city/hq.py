"""
The office of dragondevs at the end of the street, and its signboard.

It closes the street right behind the bridge: two storeys behind glass, open to
the street like a doll's house, and more floors above. Downstairs you are
welcomed, upstairs there is a room to meet in, and on both people work. It is lit
like a real office, by white panels in the ceiling and by its screens. Those are
in a light group of their own, `neon`, so that grade.py leaves their colour alone.
"""
from kit import *  # noqa: F403

LEFT, RIGHT = -6.6, 5.4
FRONT, BACK = 34.4, 44.4  # The glass, and the wall at the far end.
TOP = 8.6  # Of the two storeys behind the gate.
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
seat_ = plain("hq seat", "#23282f", 0.85)
top_ = scan("hq desk top", "oak_veneer_01", "#e2cbb0", 0.7, dirt=0.05)
mug = plain("hq mug", "#c5463c", 0.3)
FELT = [plain(f"hq felt {k}", c, 0.95) for k, c in enumerate(("#41596b", "#5a6b62", "#6a7078"))]
wall_ = plain("hq wall", "#d5d7d6", 0.85)

lamp_ = light("hq lamp", "#fff3e2", 7, AWAKE)
warm = light("hq warm lamp", "#ffcf96", 6, AWAKE)
line = {k: light(f"hq line {k}", c, 3.2, AWAKE) for k, c in (("cyan", "#35d6f5"), ("pink", "#ff3d8f"))}
led = {k: light(f"hq led {k}", c, 2.2, AWAKE) for k, c in (("cyan", "#4cc6f0"), ("green", "#54e08a"), ("amber", "#ffab52"))}
SCREENS = ["code-a", "page-a", "code-b", "page-b", "desk-a", "page-a"]


def show(luck):
    """What is on a screen. Both takes draw the same luck, so nothing else moves."""
    k = luck.randrange(6)
    name = SCREENS[(k + 3) % 6 if LIVE else k]
    return screen(name, 0.95 if "page" in name else 2.2)


def ceiling(at, power, shape, colour="#fff1df", aim=(0, 0, -1), group="neon"):
    return lamp("AREA", at, colour, power * (1.15 if NIGHT else 1.5), group=group, aim=aim, shape=shape)


def strip(mat, x0, x1, y0, y1, z0, z1, group="neon"):
    box(mat, *sorted((x0, x1)), *sorted((y0, y1)), *sorted((z0, z1)), group)


def chair(x, y, z, turn=0.0, look=None):
    """An office chair that looks along `turn` (0 is away from the street): five castors, a gas lift, arms and a high back."""
    look = look or seat_
    c, n = math.cos(turn), math.sin(turn)
    at = lambda u, v, h: (x + u * c - v * n, y + u * n + v * c, z + h)

    def part(mat, u, v, h, w, d, t):
        px, py, pz = at(u, v, h)
        box(mat, px - w / 2, px + w / 2, py - d / 2, py + d / 2, pz - t / 2, pz + t / 2, spin=turn)

    for i in range(5):
        t = i * 2 * math.pi / 5 + 0.3
        rod(trim, at(0, 0, 0.10), at(math.cos(t) * 0.31, math.sin(t) * 0.31, 0.075), 0.018, 6)
        rod(black, at(math.cos(t) * 0.31, math.sin(t) * 0.31, 0.0), at(math.cos(t) * 0.31, math.sin(t) * 0.31, 0.06), 0.028, 8)
    rod(trim, at(0, 0, 0.08), at(0, 0, 0.44), 0.026, 10)
    part(look, 0, 0, 0.475, 0.50, 0.48, 0.07)
    # The back bends around whoever leans on it.
    for k in range(5):
        u = (k - 2) * 0.094
        bow = 0.018 * (k - 2) ** 2 / 2
        px, py, _ = at(u, -0.25 + bow, 0)
        box(look, px - 0.049, px + 0.049, py - 0.018, py + 0.018, z + 0.60, z + 1.12 - 0.012 * (k - 2) ** 2, spin=turn + (k - 2) * 0.10)
    part(black, 0, -0.285, 0.70, 0.06, 0.03, 0.52)
    for e in (-1, 1):
        part(black, e * 0.29, 0.02, 0.69, 0.06, 0.26, 0.03)
        part(black, e * 0.29, 0.02, 0.58, 0.03, 0.04, 0.22)


def station(x, y, z, luck, wide=1.8):
    """A place to work, seen from behind the chair: a white top on steel legs, screens on arms, drawers, a felt wall, and somebody's things."""
    box(top_, x - wide / 2, x + wide / 2, y, y + 0.8, z + 0.715, z + 0.745)
    for side in (-1, 1):
        e = x + side * (wide / 2 - 0.06)
        for v in (0.08, 0.72):
            box(trim, e - 0.025, e + 0.025, y + v - 0.025, y + v + 0.025, z, z + 0.715)
        box(trim, e - 0.025, e + 0.025, y + 0.08, y + 0.72, z + 0.665, z + 0.715)
    side = luck.choice((-1, 1))
    e = x + side * (wide / 2 - 0.34)
    box(white, e - 0.21, e + 0.21, y + 0.12, y + 0.7, z + 0.05, z + 0.62)
    for h in (0.24, 0.43):
        box(trim, e - 0.21, e + 0.21, y + 0.115, y + 0.12, z + h, z + h + 0.012)
    box(luck.choice(FELT), x - wide / 2 + 0.03, x + wide / 2 - 0.03, y + 0.80, y + 0.84, z + 0.60, z + 1.16)
    n = luck.choice((1, 2, 2))
    w = 0.80 if n == 1 else 0.66
    for i in range(n):
        lean = (i - (n - 1) / 2) * 0.32
        at = Vector((x + (i - (n - 1) / 2) * (w + 0.015), y + 0.56 - abs(lean) * 0.3, z + 1.17))
        across = (math.cos(lean), -math.sin(lean), 0)
        panel(show(luck), at, across, Z, w * 0.97, w * 0.565, "neon")
        box(black, at.x - w * 0.5, at.x + w * 0.5, at.y + 0.008, at.y + 0.035, at.z - w * 0.30, at.z + w * 0.30, spin=-lean)
        rod(trim, (at.x, at.y + 0.05, z + 0.745), (at.x, at.y + 0.05, at.z), 0.018, 8)
        box(trim, at.x - 0.11, at.x + 0.11, at.y - 0.05, at.y + 0.12, z + 0.745, z + 0.755)
    box(white, x - 0.21, x + 0.21, y + 0.12, y + 0.25, z + 0.745, z + 0.762)
    box(black, x + 0.27, x + 0.33, y + 0.13, y + 0.23, z + 0.745, z + 0.77)
    e = x - side * (wide / 2 - 0.2)
    kind = luck.random()
    if kind < 0.4:
        rod(mug, (e, y + 0.25, z + 0.745), (e, y + 0.25, z + 0.845), 0.042, 14)
    elif kind < 0.7:
        prop("potted_plant_04", (e, y + 0.45, z + 0.745), luck.uniform(0, 6), 1.1)
    else:
        for k in range(3):
            box(white, e - 0.11, e + 0.11, y + 0.2, y + 0.5, z + 0.745 + k * 0.012, z + 0.755 + k * 0.012, spin=luck.uniform(-0.15, 0.15))
    if luck.random() < 0.35:
        e = x + side * (wide / 2 - 0.15)
        hose(black, [(e, y + 0.6, z + 0.745), (e, y + 0.62, z + 1.12), (e - side * 0.26, y + 0.42, z + 1.24)], 0.011, 6)
        rod(warm, (e - side * 0.26, y + 0.42, z + 1.19), (e - side * 0.26, y + 0.42, z + 1.23), 0.05, 12, "city")
    chair(x + luck.uniform(-0.12, 0.12), y - luck.uniform(0.22, 0.42), z, luck.uniform(-0.5, 0.5) if luck.random() < 0.5 else luck.uniform(-0.1, 0.1))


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


def picture(name, dull=0.6):
    """Something printed or drawn: it does not shine by itself."""
    def build(n):
        path = os.path.join(WORK, "signs", f"{name}.png")
        return n.surface(color=n.add("ShaderNodeTexImage", image=bpy.data.images.load(path, check_existing=True), extension="EXTEND").outputs[0], rough=dull)
    return material(f"picture {name}", build)


def plant(x, y, z, kind="potted_plant_01", big=1.0):
    prop(kind, (x, y, z), rnd.uniform(0, 6), big)


def grid(x0, x1, y0, y1, z, luck, power=55):
    """A ceiling of white tiles in a steel grid. Every so often a tile is a lamp."""
    box(wall_, x0, x1, y0, y1, z, z + 0.04)
    step = 0.6
    for k in range(int((x1 - x0) / step) + 1):
        box(trim, x0 + k * step - 0.012, x0 + k * step + 0.012, y0, y1, z - 0.006, z)
    for k in range(int((y1 - y0) / step) + 1):
        box(trim, x0, x1, y0 + k * step - 0.012, y0 + k * step + 0.012, z - 0.006, z)
    for i in range(int((x1 - x0) / 2.4)):
        for k in range(int((y1 - y0) / 2.4)):
            x, y = x0 + (i * 4 + 1) * step, y0 + (k * 4 + 1) * step
            strip(lamp_, x + 0.02, x + 2 * step - 0.02, y + 0.02, y + step - 0.02, z - 0.012, z - 0.004)
            ceiling((x + step, y + step / 2, z - 0.05), power, (1.2, 0.6), "#fff6ea")


def shelf(x, y, z, luck, turn=math.pi / 2):
    prop("wooden_display_shelves_01", (x, y, z), turn, 1.25)
    for k in range(2):
        prop("book_encyclopedia_set_01", (x + luck.uniform(-0.3, 0.3), y - 0.02, z + (0.66 + 0.46 * k) * 1.25), 0, 0.62)


def lounge(x, y, z):
    """Two soft chairs and a low table, by the window."""
    prop("modern_arm_chair_01", (x - 0.1, y - 0.1, z), -math.pi / 2 - 0.45)
    prop("modern_arm_chair_01", (x - 0.2, y + 2.2, z), -math.pi / 2 + 0.45)
    prop("modern_coffee_table_01", (x - 0.35, y + 1.05, z), 0.1)
    rod(mug, (x - 0.3, y + 0.95, z + 0.39), (x - 0.3, y + 0.95, z + 0.48), 0.042, 14)


def emblem(at, size, mat, group="neon"):
    """The mark of the company, flat on a wall."""
    before = set(bpy.data.objects)
    bpy.ops.import_curve.svg(filepath=os.path.join(HERE, "art", "dragondevs.svg"))
    mark = [o for o in bpy.data.objects if o not in before]
    pts = [o.matrix_world @ Vector(c) for o in mark for c in o.bound_box]
    lo, hi = [Vector([f(p[i] for p in pts) for i in range(3)]) for f in (min, max)]
    k = size / (hi.y - lo.y)
    for o in mark:
        o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Scale(k, 4) @ Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, 0)) @ o.matrix_world
        o.data.materials.clear()
        o.data.materials.append(mat)
        o.data.fill_mode, o.data.extrude = "BOTH", 0.02 / k / max(o.matrix_world.to_scale()[0] / k, 1e-6)
        o.lightgroup = group


def reception(x, y, z):
    """The desk where you say who you are, and the name behind it."""
    box(oak, x - 1.45, x + 1.45, y + 1.9, y + 2.0, z, z + 3.7)
    for k in range(16):
        box(oak, x - 1.44 + k * 0.181, x - 1.44 + k * 0.181 + 0.12, y + 1.86, y + 1.9, z, z + 3.7)
    emblem((x, y + 1.83, z + 2.55), 1.05, light("hq emblem", "#ffffff", 3.0, AWAKE))
    box(top_, x - 1.15, x + 1.15, y, y + 0.06, z + 0.08, z + 1.08)
    box(trim, x - 1.1, x + 1.1, y + 0.03, y + 0.1, z, z + 0.08)
    box(white, x - 1.2, x + 1.2, y - 0.05, y + 0.36, z + 1.08, z + 1.12)
    box(white, x - 1.15, x + 1.15, y + 0.3, y + 0.9, z + 0.72, z + 0.75)
    for e in (-1, 1):
        box(top_, x + e * 1.15 - 0.03, x + e * 1.15 + 0.03, y, y + 0.9, z, z + 1.08)
    strip(warm, x - 1.1, x + 1.1, y + 0.03, y + 0.05, z + 1.055, z + 1.075)
    ceiling((x, y - 0.02, z + 1.04), 7, (2.2, 0.03), "#ffd9ad", (0, -0.6, -1))
    box(black, x - 0.45, x + 0.05, y + 0.42, y + 0.45, z + 0.86, z + 1.2)  # The back of a screen.
    chair(x - 0.1, y + 1.3, z, math.pi)
    prop("potted_plant_04", (x + 0.85, y + 0.14, z + 1.12), 1.0, 1.3)
    ceiling((x, y + 1.2, z + 3.6), 40, (2.4, 0.2), "#fff1df", (0, 0.5, -1))


def meeting(x0, x1, y0, y1, z, high):
    """A room with glass walls: a long table, eight chairs, one big screen, and what is left of the last idea."""
    x, y = (x0 + x1) / 2, (y0 + y1) / 2
    for a, b in (((x0, y0), (x1, y0)), ((x0, y0), (x0, y1))):
        add(pane, [(*a, z), (*b, z), (*b, high), (*a, high)], [(0, 1, 2, 3)])
        for h in (z + 0.03, high - 0.05):
            rod(black, (*a, h), (*b, h), 0.03, 4)
    for px, py in ((x0, y0), (x1, y0), (x0, y1), (x0 + (x1 - x0) * 0.36, y0), (x0 + (x1 - x0) * 0.68, y0)):
        box(black, px - 0.03, px + 0.03, py - 0.03, py + 0.03, z, high)
    box(carpet, x0, x1, y0, y1, z, z + 0.012)
    box(wall_, x0, x1, y1, y1 + 0.12, z, high)
    panel(screen("slide-b" if LIVE else "slide", 1.5), (x - 0.2, y1 - 0.09, z + 2.12), X, Z, 2.6, 1.46, "neon")
    box(black, x - 1.54, x + 1.14, y1 - 0.08, y1, z + 1.35, z + 2.89)
    box(top_, x - 0.62, x + 0.62, y0 + 0.9, y1 - 1.0, z + 0.71, z + 0.755)
    for v in (y0 + 1.3, y1 - 1.4):
        box(black, x - 0.4, x + 0.4, v - 0.04, v + 0.04, z, z + 0.71)
    n = 3
    for k in range(n):
        v = y0 + 1.35 + (y1 - y0 - 2.8) * k / (n - 1)
        chair(x - 0.95, v, z, -math.pi / 2 + 0.12 * (k - 1))
        chair(x + 0.95, v, z, math.pi / 2 + 0.15 * (1 - k))
        box(black, x - 0.42, x - 0.12, v - 0.11, v + 0.11, z + 0.755, z + 0.772)
    chair(x + 0.1, y0 + 0.62, z, 0.35)
    for k in range(3):
        prop("modern_ceiling_lamp_01", (x, y0 + 1.3 + k * (y1 - y0 - 2.6) / 2, high - 1.25), 0, 1.0)
        lamp("POINT", (x, y0 + 1.3 + k * (y1 - y0 - 2.6) / 2, high - 1.32), "#ffe2ba", 26 * (1.15 if NIGHT else 1.5), 0.12, "neon")


def hall():
    """Two storeys, one over the other, each about as deep as a real one."""
    luck = random.Random(78)
    a, b, z, up = LEFT + 0.1, RIGHT - 0.1, 0.16, 4.3
    box(floor, a, b, FRONT - 0.6, BACK, 0.0, z)
    box(wall_, a, b, BACK, BACK + 0.2, 0, TOP)
    for x0, x1 in ((a - 0.2, a), (b, b + 0.2)):
        box(concrete, x0, x1, FRONT, BACK, 0, TOP)

    # Downstairs: a welcome on the left, desks on the right, and a wall to think on at the back.
    grid(a, b, FRONT + 0.9, BACK, 3.86, luck)
    box(shell, a, b, FRONT + 0.8, FRONT + 0.9, 3.8, up + 0.06)  # The edge of the floor above.
    box(carpet, MID - 0.9, b - 1.6, FRONT + 2.4, BACK, z, z + 0.012)
    reception(MID - 2.55, FRONT + 2.3, z)
    for row in range(3):
        for i in range(3 if row else 2):
            station(MID + 0.55 + i * 1.86, FRONT + 3.1 + row * 2.3, z, luck, 1.8)
    panel(picture("whiteboard"), (MID + 1.5, BACK - 0.05, z + 2.35), X, Z, 3.0, 1.8)
    box(trim, MID - 0.04, MID + 3.04, BACK - 0.04, BACK, z + 1.41, z + 3.29)
    prop("wall_clock", (MID + 3.8, BACK - 0.05, z + 2.5), 0, 1.5)
    shelf(b - 0.9, BACK - 0.3, z, luck)
    lounge(b - 0.95, FRONT + 1.0, z)
    plant(b - 0.5, FRONT + 0.55, z, big=1.15)
    plant(a + 0.6, FRONT + 0.75, z, big=1.45)
    plant(MID - 0.75, FRONT + 3.0, z, "potted_plant_02", 1.3)

    # Upstairs: more desks, and the room where it is decided.
    grid(a, b, FRONT + 0.3, BACK, TOP - 0.12, luck, 60)
    box(shell, a, b, FRONT, BACK, TOP - 0.07, TOP + 0.1)
    box(carpet, a, b, FRONT + 0.9, BACK, up - 0.1, up)
    box(concrete, a, b, FRONT + 0.9, BACK, 3.9, up - 0.1)
    add(pane, [(a, FRONT + 0.84, up), (b, FRONT + 0.84, up), (b, FRONT + 0.84, up + 1.0), (a, FRONT + 0.84, up + 1.0)], [(0, 1, 2, 3)])
    rod(trim, (a, FRONT + 0.84, up + 1.02), (b, FRONT + 0.84, up + 1.02), 0.022, 8)
    strip(line["pink"], a, b, FRONT + 0.785, FRONT + 0.8, 3.815, 3.835)
    for row in range(3):
        for i in range(3):
            station(MID - 4.75 + i * 1.86, FRONT + 2.0 + row * 2.4, up, luck, 1.8)
    meeting(MID + 0.75, b - 0.3, FRONT + 1.5, FRONT + 7.2, up, TOP - 0.13)
    wide = 3.9
    panel(screen("wall-b" if LIVE else "wall", 1.7), (MID - 2.2, BACK - 0.12, up + 2.65), X, Z, wide, wide / 2.4, "neon")
    box(black, MID - 2.2 - wide / 2 - 0.05, MID - 2.2 + wide / 2 + 0.05, BACK - 0.11, BACK, up + 2.65 - wide / 4.8 - 0.05, up + 2.65 + wide / 4.8 + 0.05)
    shelf(a + 0.9, BACK - 0.3, up, luck)
    plant(a + 0.5, FRONT + 1.4, up, "potted_plant_02", 1.3)
    plant(MID + 0.35, FRONT + 1.5, up, big=1.05)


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
            station(x0 + 1.6 + i * 3.2, FRONT + 1.1, low + 0.18, luck, 2.0)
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

HYDRANT = ("fire_hydrant", "fire_hydrant_cap_01", "fire_hydrant_cap_02", "fire_hydrant_cap_03", "fire_hydrant_chain")


def street():
    """What stands about in a street where people work: things that are used, parked, delivered or forgotten."""
    y, z, wide, tall = 28.6, 5.85, 0.7, 2.32
    x = LEFT + 0.45 + wide / 2
    box(shell, x - wide / 2 - 0.05, x + wide / 2 + 0.05, y, y + 0.2, z - tall / 2 - 0.05, z + tall / 2 + 0.05)
    panel(screen("ship", 2.2), (x, y - 0.01, z), X, Z, wide, tall, "neon")
    for h in (-0.32, 0.32):
        rod(trim, (LEFT, y + 0.1, z + h * tall), (LEFT + 0.45, y + 0.1, z + h * tall), 0.03, 8)
    for x, y, turn in ((LEFT + 0.75, 20.6, math.pi / 2), (RIGHT - 0.6, 26.8, -math.pi / 2)):
        prop("utility_box_02", (x, y, 0.15), turn)
    prop("metal_trash_can", (LEFT + 0.75, 15.1, 0.15), 0.6, part=("metal_trash_can", "metal_trash_can_handle_left", "metal_trash_can_handle_right"))
    prop("trashbag", (LEFT + 0.72, 15.75, 0.15), 1.0)
    prop("trashbag", (LEFT + 1.2, 15.55, 0.15), 2.7, 0.9)
    for y in (24.2, 11.6):
        prop("modular_street_seating", (LEFT + 1.0, y, 0.15), math.pi / 2, part=("legs_single", "legs_double", "seat_bench", "seat", "crossbar"))
    for x, y in ((MID - 4.3, FRONT - 2.3), (MID + 4.0, FRONT - 2.3)):  # Trees by the door, in boxes.
        box(concrete, x - 0.45, x + 0.45, y - 0.45, y + 0.45, 0.0, 0.62)
        plant(x, y, 0.35, big=1.7)
    prop("security_camera_01", (MID + 3.3, FRONT - 0.5, 7.4), math.pi)

    # Coffee, out on the left pavement: the cart, a board, and two places to sit.
    prop("CoffeeCart_01", (LEFT + 1.55, 26.6, 0.15), 0.12)
    prop("standing_chalkboard_01", (LEFT + 2.35, 25.2, 0.0), -0.35, 0.8)
    prop("outdoor_table_chair_set_01", (LEFT + 1.75, 29.4, 0.15), 1.2)
    # A car under its cover, left on the right. A hydrant, and today's delivery.
    prop("covered_car", (RIGHT - 2.75, 25.4, 0.0), 0.03)
    prop("fire_hydrant", (LEFT + 2.0, 22.4, 0.15), 0.4, part=HYDRANT)
    prop("hand_truck", (MID - 2.7, FRONT - 1.6, 0.05), 2.9)
    for k, (dx, dy, t) in enumerate(((0.0, 0.0, 0.1), (0.05, 0.02, -0.14))):
        prop("cardboard_box_01", (MID - 3.25 + dx, FRONT - 1.45 + dy, 0.05 + k * 0.345), t)
    prop("cardboard_box_01", (MID - 3.75, FRONT - 1.6, 0.05), 1.3, 0.85)
    prop("korean_public_payphone_01", (LEFT + 0.2, 18.4, 1.15), math.pi / 2)
    prop("WetFloorSign_01", (MID + 2.2, FRONT - 1.9, 0.0), 0.5)
    prop("water_manhole_cover", (MID - 0.6, 20.5, -0.078), 0.7, 1.25)  # Let into the road. `.steam-road` in app/globals.css comes out of it.
