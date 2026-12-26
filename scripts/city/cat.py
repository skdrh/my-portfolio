"""
One black cat, with a skeleton. A pose is a handful of numbers (where the hips,
the chest, the head and the four paws are); the bones follow from them, flesh is
melted around the bones, and a coat of real hairs grows on it the way it lies on
a cat. Nothing here moves: motion.py says how the numbers change. In metres, the
cat looks along +x.
"""
import numpy as np
from skimage import measure

from kit import *  # noqa: F403

HAIRS = int(os.environ.get("HAIRS", 60000))
V = lambda *p: np.array(p, float)


def _pelt(name):
    """The colour of a hair is the colour of the place where it grows."""
    def build(n):
        return n.surface(color=n.add("ShaderNodeAttribute", attribute_name="coat").outputs["Color"], rough=0.55, spec=0.25)
    return material(name, build)


PELT = _pelt("pelt")
PINK, WET = plain("cat nose", "#b9807a", 0.35), plain("cat eye", "#050506", 0.03)
IRIS = light("cat eyes at night", "#d9e86a", 0.9, 1.0) if NIGHT else plain("amber eye", "#d9a02c", 0.12)
WHISKER = plain("whisker", "#e8e6e0", 0.4)

# ── Poses ────────────────────────────────────────────────────────────────────

NAMES = """hip.x hip.z chest.x chest.z arch sway head.x head.y head.z yaw nod roll
fl.x fl.y fl.z fr.x fr.y fr.z hl.x hl.y hl.z hr.x hr.y hr.z curl.fl curl.fr flat
tail.up tail.curl tail.side tail.wave tail.hang tail.edge tail.turn eye ear""".split()
AT = {name: i for i, name in enumerate(NAMES)}
PAWS = ("fl", "fr", "hl", "hr")


def pose(base=None, **change):
    """A pose is an array, so that two of them can be mixed. `head_x=1` changes `head.x`."""
    out = np.zeros(len(NAMES)) if base is None else base.copy()
    for key, value in change.items():
        key = key.replace("_", ".", 1)
        if isinstance(value, tuple):
            for axis, v in zip("xyz", value):
                out[AT[f"{key}.{axis}"]] = v
        else:
            out[AT[key]] = value
    return out


STAND = pose(
    hip_x=-0.140, hip_z=0.216, chest_x=0.080, chest_z=0.208, arch=0.004, head_x=0.142, head_z=0.100, nod=0.12,
    fl=(0.108, 0.026, 0.011), fr=(0.108, -0.026, 0.011), hl=(-0.148, 0.028, 0.011), hr=(-0.148, -0.028, 0.011),
    tail_up=0.35, tail_curl=0.10, eye=1.0)
SIT = pose(
    STAND, hip_x=-0.066, hip_z=0.082, chest_x=0.030, chest_z=0.186, arch=0.034, head_x=0.047, head_z=0.146, nod=0.06,
    fl=(0.078, 0.022, 0.011), fr=(0.078, -0.022, 0.011), hl=(0.034, 0.058, 0.011), hr=(0.034, -0.058, 0.011), flat=1.0,
    tail_up=-0.9, tail_curl=0.0, tail_side=0.25)
# Flat on its elbows, head up: resting, but not asleep.
LIE = pose(
    SIT, hip_x=-0.095, hip_z=0.070, chest_x=0.062, chest_z=0.082, arch=0.022, head_x=0.092, head_z=0.108, nod=0.10,
    fl=(0.172, 0.030, 0.011), fr=(0.160, -0.034, 0.011), hl=(-0.010, 0.070, 0.011), hr=(-0.010, -0.070, 0.011), tail_side=0.25)
DOZE = pose(LIE, head_x=0.106, head_z=0.055, nod=0.38, eye=0.0, chest_z=0.076)
# Everything pulled together over the hind legs, just before it goes.
CROUCH = pose(
    STAND, hip_x=-0.085, hip_z=0.118, chest_x=0.075, chest_z=0.112, arch=0.030, head_x=0.120, head_z=0.055, nod=-0.05,
    fl=(0.125, 0.028, 0.011), fr=(0.118, -0.028, 0.011), hl=(-0.070, 0.036, 0.011), hr=(-0.080, -0.036, 0.011), flat=0.55, tail_up=-0.15, tail_curl=0.07)
# In the air on the way up: long, front paws first.
RISE = pose(
    STAND, hip_x=-0.120, hip_z=0.150, chest_x=0.075, chest_z=0.290, arch=-0.012, head_x=0.092, head_z=0.120, nod=-0.35,
    fl=(0.185, 0.026, 0.330), fr=(0.170, -0.026, 0.300), hl=(-0.205, 0.024, 0.000), hr=(-0.215, -0.024, 0.010), tail_up=-0.3, tail_curl=0.03)
# Off an edge: more forward than up.
LEAP = pose(
    RISE, hip_z=0.205, chest_z=0.190, head_x=0.130, head_z=0.070, nod=0.35,
    fl=(0.215, 0.026, 0.110), fr=(0.200, -0.026, 0.085), hl=(-0.215, 0.024, 0.005), hr=(-0.225, -0.024, 0.010), tail_up=0.3)
# And on the way down: front legs reach for the ground.
FALL = pose(
    STAND, hip_x=-0.120, hip_z=0.270, chest_x=0.070, chest_z=0.170, arch=0.010, head_x=0.125, head_z=0.060, nod=0.45,
    fl=(0.150, 0.026, 0.010), fr=(0.130, -0.026, 0.025), hl=(-0.150, 0.026, 0.110), hr=(-0.165, -0.026, 0.125), tail_up=1.1, tail_curl=-0.05)
LAND = pose(
    STAND, hip_x=-0.105, hip_z=0.205, chest_x=0.085, chest_z=0.120, arch=0.030, head_x=0.120, head_z=0.040, nod=0.10,
    fl=(0.115, 0.028, 0.011), fr=(0.105, -0.028, 0.011), hl=(-0.075, 0.032, 0.020), hr=(-0.085, -0.032, 0.020), tail_up=0.9, tail_curl=-0.02)
# The long one after a nap: elbows on the floor, everything else up.
BOW = pose(
    STAND, hip_x=-0.135, hip_z=0.226, chest_x=0.062, chest_z=0.098, arch=-0.026, head_x=0.110, head_z=0.075, nod=-0.30,
    fl=(0.215, 0.030, 0.011), fr=(0.205, -0.030, 0.011), tail_up=1.35, tail_curl=-0.09, eye=0.1, ear=0.5)
LICK = pose(SIT, fr=(0.128, -0.014, 0.262), curl_fr=1.0, head_x=0.066, head_z=0.120, nod=0.55, yaw=-0.12, roll=0.10, eye=0.15, chest_x=0.024)
WIPE = pose(LICK, fr=(0.104, -0.034, 0.338), head_x=0.060, head_z=0.112, nod=0.75, yaw=-0.30, roll=0.42, eye=0.0)

# ── Flesh ────────────────────────────────────────────────────────────────────


class Shape:
    """A bone with flesh: thick at `a`, thinner at `b`, or an egg around `a` when `b` is its three sizes, turned by `turn`."""

    def __init__(self, a, b, ra=None, rb=None, flow="along", hair=0.016, melt=0.02, part="body", lean=0.3, turn=None):
        self.a, self.b, self.ra, self.rb, self.turn = V(*a), V(*b), ra, rb, np.eye(3) if turn is None else turn
        self.flow = self.b - self.a if isinstance(flow, str) else self.turn @ V(*flow)
        self.hair, self.melt, self.part, self.lean = hair, melt, part, lean
        self.reach = max(self.b) if ra is None else max(ra, rb)

    def far(self, p):
        if self.ra is None:
            q = ((p - self.a) @ self.turn) / self.b
            k0, k1 = np.linalg.norm(q, axis=-1), np.linalg.norm(q / self.b, axis=-1)
            return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
        d = self.b - self.a
        t = np.clip(((p - self.a) @ d) / max(d @ d, 1e-9), 0, 1)
        return np.linalg.norm(p - self.a - t[..., None] * d, axis=-1) - (self.ra + (self.rb - self.ra) * t)


def _bend(a, c, l1, l2, way):
    """Where the joint between `a` and `c` goes when the bones are `l1` and `l2` long."""
    d = c - a
    r = np.clip(np.linalg.norm(d), abs(l1 - l2) + 1e-3, (l1 + l2) * 0.998)
    k = (l1 * l1 - l2 * l2 + r * r) / (2 * r)
    u = d / max(np.linalg.norm(d), 1e-6)
    side = V(*way) - (V(*way) @ u) * u
    return a + u * k + side / max(np.linalg.norm(side), 1e-6) * math.sqrt(max(l1 * l1 - k * k, 0))


def _pitch(d):
    """A frame that looks along `d`, with its left side level."""
    x = d / np.linalg.norm(d)
    y = np.cross(V(0, 0, 1), x)
    y = y / max(np.linalg.norm(y), 1e-6)
    return np.stack([x, y, np.cross(x, y)], 1)


def bones(p):
    """From the numbers of a pose to shapes, and where the head is."""
    g = lambda name: p[AT[name]]
    three = lambda name: V(g(name + ".x"), g(name + ".y"), g(name + ".z"))
    hip, chest = V(g("hip.x"), 0, g("hip.z")), V(g("chest.x"), 0, g("chest.z"))
    line = chest - hip
    long = np.linalg.norm(line)
    up = V(-line[2], 0, line[0]) / long
    knot = (hip + chest) / 2 + up * 2 * g("arch") + V(0, g("sway"), 0)
    spine = lambda t: (1 - t) ** 2 * hip + 2 * t * (1 - t) * knot + t * t * chest
    ribs, rump = _pitch(chest - knot * 0.6 - hip * 0.4), _pitch(knot * 0.6 + chest * 0.4 - hip)
    fat = min(1.35, math.sqrt(0.222 / long))  # What gets shorter gets thicker.

    s = [Shape(chest - ribs[:, 0] * 0.012, (0.094, 0.048, 0.060), flow=(-1, 0, -0.2), hair=0.014, turn=ribs)]
    for k in range(4):
        a, b = spine(k / 4), spine((k + 1) / 4)
        s.append(Shape(b, a, 0.047 * fat, 0.046 * fat, hair=0.015, melt=0.03))
    s.append(Shape(hip, (0.066 * fat ** 0.5, 0.045 * fat, 0.053 * fat), flow=(-1, 0, -0.45), hair=0.015, turn=rump, melt=0.025))
    s.append(Shape(spine(0.5) - _pitch(line)[:, 2] * 0.026 * fat, (0.072 * long / 0.222, 0.034 * fat, 0.030), flow=(-1, 0, -0.15), hair=0.020, turn=_pitch(line), part="belly", lean=0.45))
    s.append(Shape(chest + ribs @ V(0.052, 0, -0.012), (0.040, 0.038, 0.047), flow=(-0.35, 0, -1), hair=0.021, turn=ribs, part="chest", lean=0.5))

    head = chest + three("head")
    s.append(Shape(chest + ribs @ V(0.040, 0, 0.020), head - (head - chest) * 0.20, 0.046, 0.036, (-0.7, 0, -0.75), 0.017, 0.028, "neck", 0.4))
    neck = s[-1]

    for name, y in (("fl", 1), ("fr", -1)):
        paw, curl = three(name), g("curl." + name)
        top = chest + ribs @ V(0.024, y * 0.027, -0.012)
        # A lifted paw hangs from the wrist.
        wrist = paw + V(-0.014, 0, 0.026) * (1 - curl) + V(-0.020, 0, -0.018) * curl
        elbow = _bend(top, wrist, 0.076, 0.100, (-1, y * 0.15, -0.25 - 0.5 * curl))
        elbow[2] = max(elbow[2], 0.016)
        s += [Shape(chest + ribs @ V(0.016, y * 0.028, 0.004), (0.034, 0.020, 0.050), flow=(-0.8, 0, -0.6), hair=0.012, turn=ribs),
              Shape(top, elbow, 0.029, 0.019, hair=0.010, melt=0.024, part="front"), Shape(elbow, wrist, 0.0175, 0.0108, hair=0.007, melt=0.012, part="front"),
              Shape(wrist, paw + V(-0.003, 0, 0.002), 0.0108, 0.0115, hair=0.005, melt=0.008, part="front paw"),
              Shape(paw + V(0.005, 0, 0.001), (0.0205, 0.0145, 0.0115), flow=(1, 0, -0.3), hair=0.004, melt=0.006, part="front paw")]
    for name, y in (("hl", 1), ("hr", -1)):
        paw, flat = three(name), g("flat")
        top = hip + rump @ V(-0.004, y * 0.027, -0.008)
        heel = paw + V(-0.038, 0, 0.046) * (1 - flat) + V(-0.070, 0, 0.008) * flat
        far = heel - top
        if np.linalg.norm(far) > 0.178:  # Stretched: the heel gives.
            heel = top + far / np.linalg.norm(far) * 0.178
        knee = _bend(top, heel, 0.090, 0.092, (1, y * 0.35 * flat, 0.1 + 0.35 * flat))
        s += [Shape(top, knee, 0.044 + 0.004 * flat, 0.028 + 0.004 * flat, hair=0.013, melt=0.026, part="hind"), Shape(knee, heel, 0.026, 0.0112, hair=0.009, melt=0.014, part="hind"),
              Shape(heel, paw + V(-0.005, 0, 0.002), 0.0112, 0.0108, hair=0.005, melt=0.007, part="hind" if flat > 0.6 else "hind paw"),
              Shape(paw + V(0.005, 0, 0.001), (0.0215, 0.0150, 0.0118), flow=(1, 0, -0.3), hair=0.004, melt=0.006, part="hind paw")]

    # The tail: every joint a bit further than the one before. It rests on what the cat stands on.
    at, up_, side = hip + rump @ V(-0.062 * fat ** 0.5, 0, 0.018), g("tail.up"), math.pi + g("tail.turn")
    joints = [at]
    for k in range(13):
        t = k / 12
        up_ += g("tail.curl") + 0.25 * g("tail.wave") * t * (0.4 if g("tail.up") < 0 else 1)
        side += g("tail.side") + 0.10 * g("tail.wave") * t
        lift = max(-1.3, min(2.4, up_))
        # From joint `edge` on there is nothing under it any more: it hangs, swings, and turns up at the tip.
        over = max(0.0, min(1.0, (k - g("tail.edge")) / 2)) * g("tail.hang")
        lift = lift * (1 - over) + over * (-1.42 + g("tail.wave") * 0.9 * t * t + 1.7 * max(0.0, t - 0.72) / 0.28 * (0.7 + 0.5 * g("tail.wave")))
        at = at + 0.0215 * V(math.cos(side) * math.cos(lift), -math.sin(side) * math.cos(lift), math.sin(lift))
        if at[2] < 0.017 and g("tail.up") < 0.0 and over < 0.05:
            at[2], up_ = 0.017 + max(0.0, g("tail.wave")) * 0.05 * t * t, 0.0
        joints.append(at)
    for k in range(13):
        r = [0.0128 - 0.0042 * (k + i) / 13 for i in (0, 1)]
        s.append(Shape(joints[k], joints[k + 1], r[0], r[1], hair=0.016 if k else 0.013, melt=0.012, part=f"tail {k / 13:.2f}", lean=0.45))

    turn = np.array(Matrix.Rotation(g("yaw"), 3, "Z") @ Matrix.Rotation(g("nod"), 3, "Y") @ Matrix.Rotation(g("roll"), 3, "X"))
    on = lambda *q: head + turn @ V(*q)
    egg = lambda q, size, **k: s.append(Shape(on(*q), size, turn=turn, **k))
    egg((0, 0, 0), (0.045, 0.044, 0.039), flow=(-1, 0, 0.1), hair=0.009, part="head")
    egg((0.020, 0, 0.010), (0.022, 0.022, 0.018), flow=(-1, 0, 0.5), hair=0.005, melt=0.012, part="head")
    egg((0.030, 0, -0.011), (0.019, 0.017, 0.0125), flow=(-1, 0, -0.4), hair=0.004, melt=0.010, part="muzzle")
    egg((0.029, 0, -0.020), (0.012, 0.011, 0.008), flow=(-1, 0, -0.6), hair=0.005, melt=0.008, part="muzzle")
    for y in (-1, 1):
        egg((0.036, y * 0.008, -0.012), (0.0105, 0.0095, 0.0085), flow=(-0.7, y, -0.5), hair=0.004, melt=0.006, part="muzzle")
        egg((0.004, y * 0.026, -0.010), (0.022, 0.017, 0.022), flow=(-1, y * 0.4, -0.5), hair=0.012, melt=0.014, part="cheek", lean=0.45)
        # An ear is a leaf: three thin bones that meet at the tip. Laid back when the cat does not care.
        back = g("ear")
        tip = on(-0.008 - 0.030 * back, y * (0.037 + 0.012 * back), 0.068 - 0.022 * back)
        for b in ((0.009, y * 0.013, 0.030), (-0.004, y * 0.027, 0.028), (-0.013, y * 0.038, 0.017)):
            s.append(Shape(on(*b), tip, 0.0085, 0.0018, hair=0.004, melt=0.007, part="ear"))
    return s, {"head": head, "turn": turn, "chest": chest, "ribs": ribs, "neck": neck, "eye": g("eye")}


WAVES = np.random.default_rng(4)
WAVES = [(WAVES.normal(size=3) * f, WAVES.uniform(0, 7), 1 / f ** 0.7) for f in (28, 40, 60, 90, 140, 200) for _ in range(3)]


def _rag(p):
    """Soft noise around zero, so that no patch has a straight edge."""
    return sum(np.sin(p @ d + o) * a for d, o, a in WAVES) / 0.18 * 0.0045


def _coat(p, shapes, body, part):
    """How black a place is. Measured on the bones, so the white stays where it is when the cat moves."""
    kinds = np.array([s.part.split(" ")[0] if s.part.startswith("tail") else s.part for s in shapes])[part]
    along = np.array([float(s.part.split(" ")[1]) if s.part.startswith("tail") else 0.0 for s in shapes])[part]
    skull = (p - body["head"]) @ body["turn"]
    ribs = (p - body["chest"]) @ body["ribs"]
    # A white blaze between the eyes that gets wider over the mouth.
    rag = _rag(skull)
    blaze = 0.0045 + np.clip(0.006 - skull[:, 2], 0, 1) * 1.15 + rag * 0.4 - np.abs(skull[:, 1])
    dark = np.where(np.isin(kinds, ("head", "muzzle", "cheek", "ear")) & (skull[:, 0] > -0.012) & (blaze > 0), -1.0, 1.0)
    # A bib from the chin down between the legs, socks, a pale belly, and a white tip to the tail.
    rag = _rag(ribs)
    neck = body["neck"]
    way = (neck.b - neck.a) / np.linalg.norm(neck.b - neck.a)
    under = np.cross(way, V(0, 1, 0))
    under = under if under @ (body["ribs"] @ V(1, 0, -1)) > 0 else -under
    throat = (kinds == "neck") & ((p - neck.a) @ under > 0.010 + rag) & (np.abs(p[:, 1]) < 0.030 + rag)
    bib = np.isin(kinds, ("chest", "body")) & (ribs @ V(0.80, 0, -0.60) > 0.050 + rag) & (np.abs(ribs[:, 1]) < 0.030 + rag)
    white = throat | bib | np.isin(kinds, ("front paw", "hind paw")) | ((kinds == "belly") & (np.abs(p[:, 1]) < 0.018 + rag)) | (along > 0.88)
    return np.clip(np.where(white, -1.0, dark) * 3 + 0.5, 0, 1), kinds


def flesh(p):
    """The skin around a pose: corners, triangles, the triangles' normals (as long as they are big), and the bones."""
    shapes, body = bones(p)
    ends = np.array([q for s in shapes for q in ((s.a, s.a) if s.ra is None else (s.a, s.b))])
    low, high, step = ends.min(0) - 0.085, ends.max(0) + 0.085, 0.0036
    axes = [np.arange(l, h, step) for l, h in zip(low, high)]
    skin = np.full([len(a) for a in axes], 1.0)
    for s in shapes:
        # Only where this shape can matter.
        pts = s.a[None] if s.ra is None else np.stack([s.a, s.b])
        lo = np.maximum(((pts.min(0) - s.reach - 0.03 - low) / step).astype(int), 0)
        hi = ((pts.max(0) + s.reach + 0.03 - low) / step).astype(int) + 1
        box = tuple(slice(i, j) for i, j in zip(lo, hi))
        here = skin[box]
        d = s.far(np.stack(np.meshgrid(*(a[b] for a, b in zip(axes, box)), indexing="ij"), -1))
        h = np.clip(0.5 + 0.5 * (here - d) / s.melt, 0, 1)
        skin[box] = here * (1 - h) + d * h - s.melt * h * (1 - h)
    verts, faces, _, _ = measure.marching_cubes(skin, 0.0, spacing=(step,) * 3)
    verts += low
    a, b, c = (verts[faces[:, i]] for i in range(3))
    normals = np.cross(b - a, c - a)
    # Which way is out? Volume knows.
    if np.einsum("ij,ij->", a, np.cross(b, c)) < 0:
        faces, normals = faces[:, ::-1], -normals
    return verts, faces, normals, shapes, body


def cat(place, p, hairs=HAIRS, only=None):
    """
    Puts the cat into the scene at the matrix `place`, in pose `p`. `only` is
    "tail" or "rest": the page moves the tail of a sitting cat on its own.
    """
    luck = np.random.default_rng(3)
    verts, faces, normals, shapes, body = flesh(p)
    is_tail = np.array([s.part.startswith("tail") for s in shapes])

    def near(q):
        """Whose skin this is, and what hair does here."""
        d = np.array([s.far(q) for s in shapes])
        w = np.exp(-(d - d.min(0)) / 0.006)
        w /= w.sum(0)
        flow = w.T @ np.array([s.flow / np.linalg.norm(s.flow) for s in shapes])
        return d.argmin(0), flow, w.T @ np.array([s.hair for s in shapes]), w.T @ np.array([s.lean for s in shapes])

    def tint(q, part, vary):
        k, kinds = _coat(q, shapes, body, part)
        k = k[:, None]
        rgb = (np.array([[0.74, 0.71, 0.66]]) * (1 - k) + np.array([[0.0055, 0.0047, 0.0045]]) * k) * vary
        return np.where((kinds == "ear")[:, None] & (k < 0.5), rgb * [[1, 0.86, 0.82]], rgb)

    made = []

    def keep(name, data, mat, group="amb"):
        data.materials.append(mat)
        ob = bpy.data.objects.new(name, data)
        ob.matrix_world, ob.lightgroup = place, group
        scene.collection.objects.link(ob)
        made.append(ob)
        return ob

    whose = near(verts)[0]
    if only:
        wanted = is_tail[whose[faces]].mean(1) > 0.5 if only == "tail" else is_tail[whose[faces]].mean(1) <= 0.5
        faces, normals = faces[wanted], normals[wanted]
    mesh = bpy.data.meshes.new("skin")
    mesh.from_pydata(verts.tolist(), [], faces.tolist())
    mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
    under = np.ones((len(verts), 4), np.float32)
    under[:, :3] = tint(verts, whose, 0.8)
    mesh.attributes.new("coat", "FLOAT_COLOR", "POINT").data.foreach_set("color", under.ravel())
    keep("skin", mesh, PELT)

    # The coat.
    if only == "tail":
        hairs = hairs // 5
    a, b, c = (verts[faces[:, i]] for i in range(3))
    area = np.linalg.norm(normals, axis=1)
    pick = luck.choice(len(faces), hairs, p=area / area.sum())
    u, v = luck.random((2, hairs, 1))
    flip = u + v > 1
    u, v = np.where(flip, 1 - u, u), np.where(flip, 1 - v, v)
    root = a[pick] + (b[pick] - a[pick]) * u + (c[pick] - a[pick]) * v
    out = normals[pick] / np.maximum(area[pick], 1e-12)[:, None]
    part, flow, length, lean = near(root)
    lie = flow - (flow * out).sum(1, keepdims=True) * out
    lie /= np.maximum(np.linalg.norm(lie, axis=1, keepdims=True), 1e-6)
    # Hairs stick together in little locks that all lean a bit differently.
    lock = np.stack([np.sin(root @ V(*d) + o) for d, o in (((310, 120, 210), 0), ((-170, 330, 140), 2), ((130, -210, 340), 4))], 1)
    way = lie + out * lean[:, None] + luck.normal(size=(hairs, 3)) * 0.13 + lock * 0.08
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    length = (length * luck.uniform(0.7, 1.15, hairs))[:, None]
    start = way * 0.7 + out * 0.5
    first = root + start * length * 0.34
    points = np.stack([root - out * 0.0008, first, first + way * length * 0.36, first + way * length * 0.36 + (way - out * 0.22) * length * 0.36], 1)
    coat = bpy.data.hair_curves.new("coat")
    coat.add_curves([4] * hairs)
    coat.attributes["position"].data.foreach_set("vector", points.astype(np.float32).ravel())
    thick = math.sqrt(90000 / max(hairs * (5 if only == "tail" else 1), 1))
    coat.attributes.new("radius", "FLOAT", "POINT").data.foreach_set("value", np.tile(np.array([0.00042, 0.00038, 0.00027, 0.00006], np.float32) * thick, hairs))
    colour = np.ones((hairs, 4), np.float32)
    colour[:, :3] = tint(root, part, luck.uniform(0.78, 1.08, (hairs, 1)))
    coat.attributes.new("coat", "FLOAT_COLOR", "CURVE").data.foreach_set("color", colour.ravel())
    keep("coat", coat, PELT)
    if only == "tail":
        return made, verts[np.unique(faces)]

    # Eyes, nose and whiskers.
    head, turn, wide = body["head"], body["turn"], max(0.10, body["eye"])
    on = lambda *q: head + turn @ V(*q)

    def ball(mat, q, size, group="amb"):
        i, j = np.meshgrid(np.arange(13), np.arange(18), indexing="ij")
        th, ph = i.ravel() * math.pi / 12, j.ravel() * math.pi / 9
        at = np.stack([np.sin(th) * np.cos(ph) * size[0], np.sin(th) * np.sin(ph) * size[1], np.cos(th) * size[2]], 1) + V(*q)
        data = bpy.data.meshes.new("ball")
        data.from_pydata((head + at @ turn.T).tolist(), [], [(r * 18 + k, r * 18 + (k + 1) % 18, (r + 1) * 18 + (k + 1) % 18, (r + 1) * 18 + k) for r in range(12) for k in range(18)])
        data.polygons.foreach_set("use_smooth", [True] * len(data.polygons))
        keep("ball", data, mat, group)

    for side in (-1, 1):
        x, y, z = 0.0335, side * 0.0178, 0.0060
        ball(WET, (x, y, z), (0.0092, 0.0106, 0.0098 * wide))
        if wide > 0.15:
            ball(IRIS, (x + 0.0012, y + side * 0.0004, z), (0.0088, 0.0092, 0.0086 * wide), "neon" if NIGHT else "amb")
            ball(WET, (x + 0.0065, y + side * 0.0016, z), (0.0040, 0.0046 if NIGHT else 0.0022, 0.0074 * wide))
    ball(PINK, (0.0475, 0, -0.0055), (0.0034, 0.0050, 0.0034))
    data = bpy.data.curves.new("whiskers", "CURVE")
    data.dimensions, data.bevel_depth, data.bevel_resolution = "3D", 0.00035, 1
    for side in (-1, 1):
        for k in range(5):
            line = data.splines.new("POLY")
            line.points.add(5)
            for i in range(6):
                t = i / 5
                line.points[i].co = (*on(0.040 - 0.018 * t - 0.012 * t * t, side * (0.010 + 0.050 * t), -0.011 + (k - 2) * (0.0016 + 0.009 * t) - 0.010 * t * t), 1)
    keep("whiskers", data, WHISKER)
    return made, verts
