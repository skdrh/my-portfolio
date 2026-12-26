"""
Who works in the street: tiny robots. (The cats are in cats.py.) Posed in code, so that scene.py
can take a picture of every step. All of them look along +x when `turn` is 0,
stand on `at`, and `phase` goes from 0 to 1 over one round of what they do.
"""
from kit import *  # noqa: F403


SHELL = [paint(f"robot {k}", c, 0.3, 0.05) for k, c in enumerate(("#d9dcdd", "#e2a13a", "#7fb3ae", "#c9ccd0", "#d8674a"))]
JOINT = paint("robot joint", "#24282d", 0.4, 0.5)
VISOR = plain("visor", "#07090c", 0.08)
EYES = light("robot eyes", "#7eeaff", 6, AWAKE)
BLINK = light("robot light", "#ff5a4a", 8, AWAKE)


class Body:
    """Collects the parts of one creature, each placed in its own space."""

    def __init__(self, at, turn, scale):
        self.place = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Scale(scale, 4)
        self.parts = []

    def keep(self, name, data, mat, group="amb", turn=None):
        data.materials.append(mat)
        ob = bpy.data.objects.new(name, data)
        ob.matrix_world, ob.lightgroup = self.place @ (turn or Matrix()), group
        scene.collection.objects.link(ob)
        self.parts.append(ob)
        return ob

    def ball(self, mat, c, size, turn=None, group="amb"):
        rings, sides = 12, 18
        size = size if isinstance(size, tuple) else (size,) * 3
        verts = [(math.cos(2 * math.pi * i / sides) * math.sin(math.pi * r / rings) * size[0], math.sin(2 * math.pi * i / sides) * math.sin(math.pi * r / rings) * size[1], math.cos(math.pi * r / rings) * size[2]) for r in range(rings + 1) for i in range(sides)]
        faces = [(r * sides + i, r * sides + (i + 1) % sides, (r + 1) * sides + (i + 1) % sides, (r + 1) * sides + i) for r in range(rings) for i in range(sides)]
        mesh = bpy.data.meshes.new("ball")
        mesh.from_pydata(verts, [], faces)
        mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
        self.keep("ball", mesh, mat, group, (turn or Matrix()) @ Matrix.Translation(c))

    def block(self, mat, c, size, soft, turn=None):
        """A box with round edges."""
        x, y, z = (v / 2 for v in size)
        mesh = bpy.data.meshes.new("block")
        mesh.from_pydata([(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)], [], CUBE)
        mesh.polygons.foreach_set("use_smooth", [True] * 6)
        ob = self.keep("block", mesh, mat, "amb", (turn or Matrix()) @ Matrix.Translation(c))
        bevel = ob.modifiers.new("soft", "BEVEL")
        bevel.width, bevel.segments = soft, 5

    def bar(self, mat, a, b, r, turn=None, group="amb"):
        data = bpy.data.curves.new("bar", "CURVE")
        data.dimensions, data.bevel_depth, data.bevel_resolution, data.use_fill_caps = "3D", r, 4, True
        s = data.splines.new("POLY")
        s.points.add(1)
        s.points[0].co, s.points[1].co = (*a, 1), (*b, 1)
        self.keep("bar", data, mat, group, turn)


def robot(at, turn=0.0, pose="stand", phase=0.0, seed=0, tall=0.75, umbrella=False):
    """A small machine on two legs with a big head. It is one metre high before `tall`."""
    luck = random.Random(seed)
    me, shell, accent = Body(at, turn, tall), SHELL[0 if seed % 3 else 3], SHELL[(1, 2, 4)[seed % 3]]
    swing = 2 * math.pi * phase
    lift = 0.0
    if pose == "sit":
        lift = 0.50 / tall - 0.36
    walking = pose == "walk"
    bob = 0.014 * math.cos(2 * swing) if walking else 0.0
    for side in (-1, 1):
        t = swing + (math.pi if side > 0 else 0)
        y = side * 0.085
        if pose == "sit":
            knee, foot = (0.2, y, lift + 0.33), (0.22, y, lift + 0.12)
            pitch = 0.0
        else:
            step, up = (0.13 * math.sin(t), 0.07 * max(0.0, math.cos(t))) if walking else (0.0, 0.0)
            foot, knee, pitch = (step, y, 0.05 + up), (step * 0.5 + 0.035 + up * 0.5, y, 0.20 + up * 0.5), (-0.25 * math.cos(t) * math.sin(t) if walking else 0.0)
        me.bar(JOINT, (0, y, lift + 0.36 + bob), knee, 0.030)
        me.bar(JOINT, knee, foot, 0.026)
        me.ball(JOINT, knee, 0.036)
        me.block(accent, (0.025, 0, 0), (0.17, 0.10, 0.065), 0.025, Matrix.Translation(foot) @ Matrix.Rotation(pitch, 4, "Y"))
    sway = Matrix.Translation((0, 0, lift + bob)) @ Matrix.Rotation(0.05 * math.sin(swing) if walking else 0.0, 4, "X")
    me.block(shell, (0, 0, 0.485), (0.25, 0.31, 0.29), 0.07, sway)
    me.block(JOINT, (0, 0, 0.36), (0.20, 0.25, 0.06), 0.02, sway)
    me.block(JOINT, (-0.125, 0, 0.51), (0.03, 0.17, 0.15), 0.012, sway)
    me.ball(EYES, (-0.142, 0.045, 0.545), (0.004, 0.012, 0.012), sway, "neon")
    me.ball(BLINK, (-0.142, -0.045, 0.545), (0.004, 0.012, 0.012), sway, "neon")
    me.bar(JOINT, (0, 0, 0.6), (0, 0, 0.68), 0.045, sway)
    top = sway @ Matrix.Translation((0, 0, 0.80)) @ Matrix.Rotation((0.10 * math.sin(swing) if walking else luck.uniform(-0.3, 0.3)), 4, "Z")
    me.block(shell, (0, 0, 0), (0.27, 0.37, 0.25), 0.09, top)
    me.block(VISOR, (0.105, 0, -0.005), (0.07, 0.29, 0.165), 0.032, top)
    shut = 0.25 if walking and 0.46 < phase < 0.54 else 1.0
    for side in (-1, 1):
        me.ball(EYES, (0.140, side * 0.066, 0.0), (0.006, 0.022, 0.030 * shut), top, "neon")
        me.bar(accent, (0, side * 0.18, 0), (0, side * 0.205, 0), 0.055, top)
    me.bar(JOINT, (-0.04, 0.11, 0.11), (-0.05, 0.12, 0.24), 0.006, top)
    me.ball(BLINK, (-0.05, 0.12, 0.245), 0.014, top, "neon")
    for side in (-1, 1):
        t = swing + (0 if side > 0 else math.pi)
        a = 0.5 * math.sin(t) if walking else (1.05 if pose == "sit" else 0.1)
        root = (0, side * 0.175, 0.56)
        elbow = (math.sin(a) * 0.12, side * 0.205, 0.56 - math.cos(a) * 0.12)
        k = a + (0.5 if walking or pose != "sit" else 0.7)
        if umbrella and side > 0:
            elbow, k = (0.07, side * 0.21, 0.47), 2.7
        hand = (elbow[0] + math.sin(k) * 0.12, side * 0.20, elbow[2] - math.cos(k) * 0.12)
        me.ball(accent, root, 0.045, sway)
        me.bar(JOINT, root, elbow, 0.022, sway)
        me.bar(shell, elbow, hand, 0.034, sway)
        me.ball(JOINT, hand, 0.036, sway)
        if umbrella and side > 0:
            whole, me.place = me.place, me.place @ sway
            shelter(me, hand)
            me.place = whole
    return me.parts


def shelter(me, hand):
    """An umbrella: eight panels between bent ribs. It is raining, and it is electric."""
    (x, y, z), wide, m, rows = (hand[0] - 0.06, hand[1] - 0.12, hand[2] + 0.66), 0.44, 16, 6
    verts, faces = [(x, y, z)], [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)]
    for r in range(1, rows + 1):
        a = r / rows * 1.1
        for i in range(m):
            t, pull = 2 * math.pi * i / m, wide * math.sin(a) / math.sin(1.1) * (1.0 if i % 2 == 0 else 0.955)
            verts.append((x + math.cos(t) * pull, y + math.sin(t) * pull, z - (1 - math.cos(a)) * 0.36))
    faces += [(1 + r * m + i, 1 + (r + 1) * m + i, 1 + (r + 1) * m + (i + 1) % m, 1 + r * m + (i + 1) % m) for r in range(rows - 1) for i in range(m)]
    mesh = bpy.data.meshes.new("umbrella")
    mesh.from_pydata(verts, [], faces)
    me.keep("umbrella", mesh, cloth("umbrella", "#d8a33a"))
    me.bar(JOINT, hand, (x, y, z + 0.03), 0.009)


def rover(at, turn=0.0, phase=0.0, big=1.0):
    """A cooler box that learned to drive: six wheels, a lid, and a flag so that nobody trips over it."""
    me = Body(at, turn, big)
    shake = 0.006 * math.sin(4 * math.pi * phase)
    for x in (-0.2, 0.0, 0.2):
        for side in (-1, 1):
            hub = Matrix.Translation((x, side * 0.215, 0.075)) @ Matrix.Rotation(2 * math.pi * phase / 5, 4, "Y")
            me.bar(JOINT, (0, -0.03, 0), (0, 0.03, 0), 0.075, hub)
            me.bar(SHELL[3], (0, side * 0.028, 0), (0, side * 0.036, 0), 0.04, hub)
            for k in range(5):
                a = 2 * math.pi * k / 5
                me.bar(JOINT, (0, side * 0.037, 0), (math.cos(a) * 0.04, side * 0.037, math.sin(a) * 0.04), 0.007, hub)
    up = Matrix.Translation((0, 0, shake))
    me.block(JOINT, (0, 0, 0.13), (0.52, 0.34, 0.08), 0.03, up)
    me.block(SHELL[0], (0, 0, 0.27), (0.58, 0.42, 0.24), 0.075, up)
    me.block(SHELL[1], (-0.02, 0, 0.405), (0.50, 0.38, 0.05), 0.022, up)
    me.block(VISOR, (0.268, 0, 0.275), (0.06, 0.31, 0.12), 0.028, up)
    for side in (-1, 1):
        me.ball(EYES, (0.297, side * 0.075, 0.28), (0.006, 0.026, 0.026), up, "neon")
        me.ball(BLINK, (-0.29, side * 0.15, 0.25), (0.005, 0.03, 0.012), up, "neon")
    tip = (-0.27 + 0.015 * math.sin(2 * math.pi * phase), -0.15, 0.86)
    me.bar(JOINT, (-0.23, -0.15, 0.4), tip, 0.005, up)
    mesh = bpy.data.meshes.new("flag")
    wave = 0.02 * math.sin(2 * math.pi * phase)
    mesh.from_pydata([tip, (tip[0] - 0.15, tip[1] + wave, tip[2] - 0.045), (tip[0] + 0.01, tip[1], tip[2] - 0.1)], [], [(0, 1, 2)])
    me.keep("flag", mesh, SHELL[4])
    return me.parts


def drone(at, turn=0.0, phase=0.0, big=1.0):
    """Four rotors, one eye, and always on its way somewhere."""
    me = Body(at, turn, big)
    tilt = Matrix.Rotation(0.12, 4, "Y")
    me.block(SHELL[0], (0, 0, 0), (0.26, 0.18, 0.09), 0.04, tilt)
    me.block(JOINT, (0, 0, -0.05), (0.16, 0.12, 0.04), 0.015, tilt)
    me.ball(VISOR, (0.12, 0, -0.03), 0.04, tilt)
    me.ball(EYES, (0.155, 0, -0.03), 0.012, tilt, "neon")
    blur = material("rotor", lambda n: _smoke(n))
    for k, (x, y) in enumerate(((0.2, 0.2), (0.2, -0.2), (-0.2, 0.2), (-0.2, -0.2))):
        me.bar(JOINT, (0, 0, 0), (x, y, 0.03), 0.013, tilt)
        me.bar(JOINT, (x, y, 0.0), (x, y, 0.06), 0.024, tilt)
        me.bar(blur, (x, y, 0.066), (x, y, 0.070), 0.13, tilt)
        a = phase * math.pi + k
        me.bar(JOINT, (x - math.cos(a) * 0.12, y - math.sin(a) * 0.12, 0.068), (x + math.cos(a) * 0.12, y + math.sin(a) * 0.12, 0.068), 0.005, tilt)
        me.ball(BLINK if x < 0 else EYES, (x, y, -0.008), 0.014, tilt, "neon")
    return me.parts


def _smoke(n):
    """What a turning rotor looks like: nearly nothing."""
    both = n.add("ShaderNodeMixShader", {0: 0.16})
    n.tree.links.new(n.add("ShaderNodeBsdfTransparent").outputs[0], both.inputs[1])
    n.tree.links.new(n.add("ShaderNodeBsdfDiffuse", {0: [0.2, 0.22, 0.24]}).outputs[0], both.inputs[2])
    n.tree.links.new(both.outputs[0], n.out.inputs[0])
    return n.mat
