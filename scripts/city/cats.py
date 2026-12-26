"""
Black and white cats. A cat is a few dozen soft shapes (bones with flesh around
them) melted into one skin, and then a coat of real hairs that lie the way they
grow: back along the body, down the legs. All sizes in metres.
"""
import numpy as np
from skimage import measure

from kit import *  # noqa: F403

HAIRS = int(os.environ.get("HAIRS", 90000))
V = lambda *p: np.array(p, float)


def _pelt(name):
    """The colour of a hair is the colour of the place where it grows."""
    def build(n):
        coat = n.add("ShaderNodeAttribute", attribute_name="coat").outputs["Color"]
        return n.surface(color=coat, rough=0.55, spec=0.25)
    return material(name, build)


PELT = _pelt("pelt")
PINK, WET = plain("cat nose", "#b9807a", 0.35), plain("cat eye", "#050506", 0.03)
IRIS = [plain("green eye", "#9fb04a", 0.12), plain("amber eye", "#c98a2c", 0.12)]
SHINE = light("cat eyes at night", "#d9e86a", 0.9, 1.0) if NIGHT else None
WHISKER = plain("whisker", "#e8e6e0", 0.4)


class Shape:
    """A bone with flesh: thick at `a`, thinner at `b`, or an egg around `a` when `b` is its three sizes."""

    def __init__(self, a, b, ra=None, rb=None, flow=(-1, 0, -0.15), hair=0.016, melt=0.02, part="body", lean=0.3):
        self.a, self.b, self.ra, self.rb = V(*a), V(*b), ra, rb
        self.flow = self.b - self.a if isinstance(flow, str) else V(*flow)
        self.hair, self.melt, self.part, self.lean = hair, melt, part, lean

    def far(self, p):
        if self.ra is None:
            q = (p - self.a) / self.b
            k0, k1 = np.linalg.norm(q, axis=-1), np.linalg.norm(q / self.b, axis=-1)
            return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
        d = self.b - self.a
        t = np.clip(((p - self.a) @ d) / (d @ d), 0, 1)
        return np.linalg.norm(p - self.a - t[..., None] * d, axis=-1) - (self.ra + (self.rb - self.ra) * t)


def _bend(a, c, l1, l2, way):
    """Where the joint between `a` and `c` goes when the bones are `l1` and `l2` long."""
    d = c - a
    r = min(np.linalg.norm(d), (l1 + l2) * 0.995)
    k = (l1 * l1 - l2 * l2 + r * r) / (2 * r)
    u = d / np.linalg.norm(d)
    side = V(*way) - (V(*way) @ u) * u
    return a + u * k + side / np.linalg.norm(side) * math.sqrt(max(l1 * l1 - k * k, 0))


def _legs(shapes, phase, hips, chest):
    for x0, y, off, front in ((hips, 0.030, 0.0, False), (chest, 0.027, 0.25, True), (hips, -0.030, 0.5, False), (chest, -0.027, 0.75, True)):
        t = (phase + off) % 1.0
        if t < 0.66:
            reach, up = 0.075 - 0.15 * t / 0.66, 0.0
        else:
            k = (t - 0.66) / 0.34
            reach, up = -0.075 + 0.15 * (3 * k * k - 2 * k ** 3), 0.042 * math.sin(math.pi * k)
        down, lift = (0, 0, -1), up / 0.042
        push = max(0.0, (t - 0.45) / 0.21) if t < 0.66 else (1 - (t - 0.66) / 0.34)  # The heel comes up before the toe does.
        toe = V(x0 + reach, y * 0.8, 0.011 + up)
        if front:
            top = V(x0 - 0.004, y, 0.178)
            wrist = toe + V(-0.012 - 0.018 * push, 0, 0.026 - 0.004 * lift)
            elbow = _bend(top, wrist, 0.072, 0.098, (-1, 0, 0))
            shapes += [Shape(top + V(0.006, 0, 0.02), elbow, 0.031, 0.019, "along", 0.010, 0.024, "front"),
                       Shape(elbow, wrist, 0.0175, 0.0105, "along", 0.007, 0.012, "front")]
            shapes.append(Shape(wrist, toe + V(-0.004, 0, 0.002), 0.0105, 0.0115, "along", 0.005, 0.008, "front paw"))
        else:
            top = V(x0 - 0.005, y, 0.200)
            heel = toe + V(-0.040 - 0.004 * push, 0, 0.044 + 0.022 * push)
            knee = _bend(top, heel, 0.088, 0.092, (1, 0, 0.1))
            shapes += [Shape(top, knee, 0.046, 0.027, "along", 0.013, 0.026, "hind"),
                       Shape(knee, heel, 0.026, 0.0105, "along", 0.009, 0.014, "hind"),
                       Shape(heel, toe + V(-0.006, 0, 0.003), 0.0105, 0.0105, "along", 0.005, 0.007, "hind paw")]
        shapes.append(Shape(toe + V(0.006, 0, 0.001), (0.0205, 0.0145, 0.0115), flow=(1, 0, -0.3), hair=0.004, melt=0.006, part="front paw" if front else "hind paw"))


def _tail(shapes, points, thick=0.0125, thin=0.0085):
    for k in range(len(points) - 1):
        r = [thick + (thin - thick) * (k + i) / (len(points) - 1) for i in (0, 1)]
        shapes.append(Shape(points[k], points[k + 1], r[0], r[1], "along", 0.017 if k else 0.013, 0.012, f"tail {k / (len(points) - 1):.2f}", 0.45))


def _head(shapes, c, look):
    """Round skull, short muzzle, full cheeks. Returns how to get from the head to the body."""
    turn = np.array(Matrix.Rotation(look[0], 3, "Z") @ Matrix.Rotation(look[1], 3, "Y"))
    at = lambda *p: c + turn @ V(*p)
    go = lambda *d: tuple(turn @ V(*d))
    egg = lambda p, size, **k: shapes.append(Shape(at(*p), size, **k))
    egg((0, 0, 0), (0.045, 0.044, 0.039), flow=go(-1, 0, 0.1), hair=0.009, part="head")
    egg((0.020, 0, 0.010), (0.022, 0.022, 0.018), flow=go(-1, 0, 0.5), hair=0.005, melt=0.012, part="head")
    egg((0.030, 0, -0.011), (0.019, 0.017, 0.0125), flow=go(-1, 0, -0.4), hair=0.004, melt=0.010, part="muzzle")
    egg((0.029, 0, -0.020), (0.012, 0.011, 0.008), flow=go(-1, 0, -0.6), hair=0.005, melt=0.008, part="muzzle")
    for s in (-1, 1):
        egg((0.036, s * 0.008, -0.012), (0.0105, 0.0095, 0.0085), flow=go(-0.7, s, -0.5), hair=0.004, melt=0.006, part="muzzle")
        egg((0.004, s * 0.026, -0.010), (0.022, 0.017, 0.022), flow=go(-1, s * 0.4, -0.5), hair=0.013, melt=0.014, part="cheek", lean=0.45)
        # An ear is a leaf: three thin bones that meet at the tip.
        tip = at(-0.008, s * 0.036, 0.066)
        for b in ((0.008, s * 0.013, 0.030), (-0.004, s * 0.026, 0.028), (-0.012, s * 0.037, 0.018)):
            shapes.append(Shape(at(*b), tip, 0.0085, 0.0018, "along", 0.004, 0.007, "ear"))
    return at, turn


def _walk(phase):
    w = 2 * math.pi * phase
    bob = 0.003 * math.sin(2 * w)
    s = [
        Shape((0.065, 0, 0.206 - bob), (0.112, 0.049, 0.064), hair=0.015),
        Shape((-0.045, 0, 0.212), (0.125, 0.043, 0.049), hair=0.017),
        Shape((-0.020, 0, 0.180), (0.090, 0.034, 0.030), hair=0.022, part="belly", lean=0.45),
        Shape((-0.140, 0, 0.214 + bob), (0.072, 0.045, 0.055), flow=(-1, 0, -0.5), hair=0.017),
        Shape((0.135, 0, 0.205 - bob), (0.050, 0.040, 0.050), flow=(-0.5, 0, -1), hair=0.022, part="chest", lean=0.5),
        Shape((0.125, 0, 0.234 - bob), (0.192, 0, 0.282 - bob), 0.047, 0.037, (-1, 0, -0.5), 0.018, 0.026, "neck", 0.4),
    ]
    for k in (-1, 1):
        s.append(Shape((0.112, k * 0.026, 0.214 + 0.006 * math.sin(w + (0 if k > 0 else math.pi))), (0.036, 0.022, 0.058), flow=(-0.8, 0, -0.6), hair=0.013))
    _legs(s, phase, -0.135, 0.118)
    # Up, like a cat that is glad to be here, with a hook at the end.
    pts, p, a = [], V(-0.196, 0, 0.236 + bob), 2.75
    for k in range(13):
        pts.append(p)
        a += (-0.17 if k < 6 else 0.10 if k < 9 else 0.30) + 0.03 * math.sin(w - k * 0.5)
        p = p + 0.0225 * V(math.cos(a), 0.22 * math.sin(w - k * 0.35), math.sin(a))
    _tail(s, pts)
    at, turn = _head(s, V(0.222, 0, 0.306 - bob * 1.4), (-0.12, 0.10 + 0.02 * math.sin(2 * w)))
    return s, at, turn, 1.0


def _sit(phase):
    w = 2 * math.pi * phase
    air = 0.0018 * math.sin(2 * w)
    s = [
        Shape((-0.070, 0, 0.082), (0.088, 0.070, 0.078), flow=(-0.6, 0, -1), hair=0.018),
        Shape((-0.050, 0, 0.120), (0.036, 0, 0.212), 0.069 + air, 0.050, (-0.4, 0, -1), 0.018, 0.04, "body"),
        Shape((0.045, 0, 0.190), (0.038, 0.043, 0.055), flow=(0.1, 0, -1), hair=0.026, part="chest", lean=0.5),
        Shape((0.036, 0, 0.225), (0.066, 0, 0.292), 0.045, 0.036, (-0.3, 0, -1), 0.020, 0.028, "neck", 0.42),
    ]
    for k in (-1, 1):
        s += [
            Shape((0.040, k * 0.028, 0.175), (0.062, k * 0.025, 0.090), 0.030, 0.018, "along", 0.011, 0.026, "front"),
            Shape((0.062, k * 0.025, 0.090), (0.070, k * 0.022, 0.026), 0.0175, 0.012, "along", 0.007, 0.012, "front"),
            Shape((0.082, k * 0.022, 0.012), (0.022, 0.0155, 0.012), flow=(1, 0, -0.3), hair=0.004, melt=0.010, part="front paw"),
            Shape((-0.020, k * 0.056, 0.066), (0.066, 0.028, 0.056), flow=(-0.7, 0, -1), hair=0.014, part="hind"),
            Shape((0.048, k * 0.058, 0.013), (0.034, 0.0155, 0.0125), flow=(1, 0, -0.2), hair=0.005, melt=0.012, part="hind paw"),
        ]
    # The tail lies still, and then its end does not.
    flick = 0.5 + 0.5 * math.sin(w)
    pts, p, a = [], V(-0.130, -0.030, 0.026), -2.2
    for k in range(13):
        pts.append(V(p[0], p[1], 0.017 + 0.085 * flick * max(0.0, (k - 5) / 7) ** 1.7 + (0.010 if k == 0 else 0)))
        a += 0.02 + 0.05 * math.sin(w - 0.4) * (k / 12)
        p = p + 0.0225 * V(math.cos(a), math.sin(a), 0)
    _tail(s, pts)
    look = 0.6 * max(0.0, math.sin(w - 0.8)) ** 2
    at, turn = _head(s, V(0.082, 0, 0.330 + air), (look, 0.06))
    shut = 0.18 if 0.80 < phase < 0.86 else 1.0
    return s, at, turn, shut


WAVES = np.random.default_rng(4)
WAVES = [(WAVES.normal(size=3) * f, WAVES.uniform(0, 7), 1 / f ** 0.7) for f in (28, 40, 60, 90, 140, 200) for _ in range(3)]


def _rag(p):
    """Soft noise around zero, so that no patch has a straight edge."""
    return sum(np.sin(p @ d + o) * a for d, o, a in WAVES) / 0.18 * 0.0045


def _coat(kind, p, head, part, shapes, sits):
    """How black a place is, 0 to 1."""
    names = np.array([s.part.split(" ")[0] if s.part.startswith("tail") else s.part for s in shapes])[part]
    along = np.array([float(s.part.split(" ")[1]) if s.part.startswith("tail") else 0.0 for s in shapes])[part]
    rag = _rag(p)
    egg = lambda c, r: 1 - np.linalg.norm((p - V(*c)) / V(*r), axis=1) + rag / min(r)
    face = np.isin(names, ("head", "muzzle", "cheek", "ear"))
    hx, hy, hz = head.T
    # A white blaze between the eyes that gets wider over the mouth.
    blaze = 0.0045 + np.clip(0.006 - hz, 0, 1) * 1.15 + rag * 0.4 - np.abs(hy)
    mask = np.where(hx > -0.012, np.where(blaze > 0, -1.0, 1.0), 1.0)
    if kind == "white":
        body = np.maximum.reduce([egg((-0.175, 0, 0.255), (0.085, 0.080, 0.070)), egg((0.020, -0.03, 0.250), (0.068, 0.060, 0.042)), egg((0.115, 0.04, 0.24), (0.05, 0.05, 0.05))])
        mask = np.where((hz < -0.006 + rag) | (hx < -0.035), -1.0, mask)
        dark = np.where(face, mask, np.where(names == "tail", 1.0, body * 12))
        dark = np.where(np.isin(names, ("front", "hind paw", "front paw", "belly", "chest")), -1.0, dark)
    else:
        # A bib from the chin down between the legs, socks, and a pale belly.
        x, y, z = p.T
        front = (x - 0.050 - np.clip(z - 0.24, 0, 1) * 0.4 + rag) if sits else np.minimum((x - 0.125) * 0.65 - (z - 0.234) - 0.004, x - 0.130)
        bib = np.isin(names, ("neck", "chest", "body")) & (front > 0) & (np.abs(y) < 0.031 + rag) & (z > 0.12)
        dark = np.where(face, mask, 1.0)
        dark = np.where(bib | np.isin(names, ("front paw", "hind paw")) | ((names == "belly") & (z < 0.166 + rag)), -1.0, dark)
        dark = np.where((names == "tail") & (along > 0.86), -1.0, dark)
    return np.clip(dark * 3 + 0.5, 0, 1)


def cat(at, turn=0.0, pose="walk", phase=0.0, kind="white", big=1.0, HAIRS=HAIRS):
    luck = np.random.default_rng(3)
    shapes, head_at, head_turn, shut = (_walk if pose == "walk" else _sit)(phase)
    ends = np.array([p for s in shapes for p in ((s.a - s.b, s.a + s.b) if s.ra is None else (s.a - s.ra, s.a + s.ra, s.b - s.rb, s.b + s.rb))])
    low, high, step = ends.min(0) - 0.012, ends.max(0) + 0.012, 0.0032
    axes = [np.arange(l, h, step) for l, h in zip(low, high)]
    grid = np.stack(np.meshgrid(*axes, indexing="ij"), -1)
    skin = np.full(grid.shape[:3], 1.0)
    for s in shapes:
        # Only where this shape can matter.
        size = s.b if s.ra is None else max(s.ra, s.rb)
        lo, hi = (np.minimum(s.a, s.a if s.ra is None else s.b) - size - 0.03, np.maximum(s.a, s.a if s.ra is None else s.b) + size + 0.03)
        box = tuple(slice(max(0, int(i)), max(0, int(j) + 1)) for i, j in zip((lo - low) / step, (hi - low) / step))
        here, d = skin[box], s.far(grid[box])
        h = np.clip(0.5 + 0.5 * (here - d) / s.melt, 0, 1)
        skin[box] = here * (1 - h) + d * h - s.melt * h * (1 - h)
    verts, faces, normals, _ = measure.marching_cubes(skin, 0.0, spacing=(step,) * 3)
    verts += low
    a, b, c = (verts[faces[:, i]] for i in range(3))
    normals = np.cross(b - a, c - a)
    area = np.linalg.norm(normals, axis=1)
    middle = (a + b + c) / 3
    probe = middle + normals / np.maximum(area, 1e-12)[:, None] * 0.004
    if np.mean(np.min([s.far(probe) for s in shapes], 0) - np.min([s.far(middle) for s in shapes], 0)) < 0:
        faces, normals = faces[:, ::-1], -normals

    def near(p):
        """Whose skin this is, and what hair does here."""
        d = np.array([s.far(p) for s in shapes])
        w = np.exp(-(d - d.min(0)) / 0.006)
        w /= w.sum(0)
        flow = w.T @ np.array([s.flow / np.linalg.norm(s.flow) for s in shapes])
        return d.argmin(0), flow, w.T @ np.array([s.hair for s in shapes]), w.T @ np.array([s.lean for s in shapes])

    def tint(p, part, vary):
        k = _coat(kind, p, (p - head_at(0, 0, 0)) @ head_turn, part, shapes, pose != "walk")[:, None]
        white, black = np.array([[0.74, 0.71, 0.66]]), np.array([[0.0055, 0.0047, 0.0045]])
        names = np.array([s.part for s in shapes])[part]
        rgb = (white * (1 - k) + black * k) * vary
        return np.where((names == "ear")[:, None] & (k < 0.5), rgb * [[1, 0.86, 0.82]], rgb)

    place = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Scale(big, 4)
    made = []

    def keep(name, data, mat, group="amb"):
        data.materials.append(mat)
        ob = bpy.data.objects.new(name, data)
        ob.matrix_world, ob.lightgroup = place, group
        scene.collection.objects.link(ob)
        made.append(ob)
        return ob

    mesh = bpy.data.meshes.new("skin")
    mesh.from_pydata(verts.tolist(), [], faces.tolist())
    mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
    under = np.ones((len(verts), 4), np.float32)
    under[:, :3] = tint(verts, near(verts)[0], 0.8)
    mesh.attributes.new("coat", "FLOAT_COLOR", "POINT").data.foreach_set("color", under.ravel())
    keep("skin", mesh, PELT)

    # The coat.
    pick = luck.choice(len(faces), HAIRS, p=area / area.sum())
    u, v = luck.random((2, HAIRS, 1))
    flip = u + v > 1
    u, v = np.where(flip, 1 - u, u), np.where(flip, 1 - v, v)
    root = a[pick] + (b[pick] - a[pick]) * u + (c[pick] - a[pick]) * v
    out = normals[pick] / np.maximum(area[pick], 1e-12)[:, None]
    part, flow, length, lean = near(root)
    lie = flow - (flow * out).sum(1, keepdims=True) * out
    lie /= np.maximum(np.linalg.norm(lie, axis=1, keepdims=True), 1e-6)
    # Hairs stick together in little locks that all lean a bit differently.
    lock = np.stack([np.sin(root @ (V(*d) * 1.0) + o) for d, o in (((310, 120, 210), 0), ((-170, 330, 140), 2), ((130, -210, 340), 4))], 1)
    stray = luck.normal(size=(HAIRS, 3)) * 0.13 + lock * 0.13
    length = (length * luck.uniform(0.7, 1.15, HAIRS))[:, None]
    way = lie + out * lean[:, None] + stray
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    start = way * 0.7 + out * 0.5
    points = np.stack([root - out * 0.0008, root + start * length * 0.34, root + start * length * 0.34 + way * length * 0.36, root + start * length * 0.34 + way * length * 0.36 + (way - out * 0.22) * length * 0.36], 1)
    points[..., 2] = np.maximum(points[..., 2], 0.0012)
    hair = bpy.data.hair_curves.new("coat")
    hair.add_curves([4] * HAIRS)
    hair.attributes["position"].data.foreach_set("vector", points.astype(np.float32).ravel())
    hair.attributes.new("radius", "FLOAT", "POINT").data.foreach_set("value", np.tile(np.array([0.00042, 0.00038, 0.00027, 0.00006], np.float32), HAIRS))
    colour = np.ones((HAIRS, 4), np.float32)
    colour[:, :3] = tint(root, part, luck.uniform(0.78, 1.08, (HAIRS, 1)))
    hair.attributes.new("coat", "FLOAT_COLOR", "CURVE").data.foreach_set("color", colour.ravel())
    keep("coat", hair, PELT)

    # Eyes, nose and whiskers.
    def ball(mat, c, size, group="amb"):
        i, j = np.meshgrid(np.arange(13), np.arange(18), indexing="ij")
        th, ph = i.ravel() * math.pi / 12, j.ravel() * math.pi / 9
        q = np.stack([np.sin(th) * np.cos(ph) * size[0], np.sin(th) * np.sin(ph) * size[1], np.cos(th) * size[2]], 1) + V(*c)
        ob = bpy.data.meshes.new("ball")
        ob.from_pydata((head_at(0, 0, 0) + q @ head_turn.T).tolist(), [], [(r * 18 + k, r * 18 + (k + 1) % 18, (r + 1) * 18 + (k + 1) % 18, (r + 1) * 18 + k) for r in range(12) for k in range(18)])
        ob.polygons.foreach_set("use_smooth", [True] * len(ob.polygons))
        keep("ball", ob, mat, group)

    for side in (-1, 1):
        x, y, z = 0.0335, side * 0.0178, 0.0060
        ball(WET, (x, y, z), (0.0092, 0.0106, 0.0098 * shut))
        ball(SHINE or IRIS[kind != "white"], (x + 0.0012, y + side * 0.0004, z), (0.0088, 0.0092, 0.0086 * shut), "neon" if SHINE else "amb")
        ball(WET, (x + 0.0065, y + side * 0.0016, z), (0.0040, 0.0046 if NIGHT else 0.0022, 0.0074 * shut))
    ball(PINK, (0.0475, 0, -0.0055), (0.0034, 0.0050, 0.0034))
    data = bpy.data.curves.new("whiskers", "CURVE")
    data.dimensions, data.bevel_depth, data.bevel_resolution = "3D", 0.00035, 1
    for side in (-1, 1):
        for k in range(5):
            line = data.splines.new("POLY")
            line.points.add(5)
            for i in range(6):
                t = i / 5
                q = head_at(0.040 - 0.018 * t - 0.012 * t * t, side * (0.010 + 0.050 * t), -0.011 + (k - 2) * (0.0016 + 0.009 * t) - 0.010 * t * t)
                line.points[i].co = (*q, 1)
    keep("whiskers", data, WHISKER)
    return made
