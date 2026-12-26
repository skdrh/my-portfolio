"""
Tools for scene.py: materials, shapes, scanned objects, lamps and the renderer.
Metres, x to the right, y away from you, z up.
"""
import json
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

WORK, PART, MODE, FORMAT, SCALE, SAMPLES = sys.argv[sys.argv.index("--") + 1:][:6]
SCALE, SAMPLES = float(SCALE), int(SAMPLES)
NIGHT = MODE == "night"
HERE = os.path.dirname(os.path.abspath(__file__))
rnd = random.Random(47)

for item in list(bpy.data.objects):
    bpy.data.objects.remove(item)
scene = bpy.context.scene
layer = bpy.context.view_layer


def srgb(code):
    """A hex colour as linear light."""
    c = [int(code[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]


# ── Materials ────────────────────────────────────────────────────────────────

class Nodes:
    """Shorthand for a node tree."""

    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.tree = self.mat.node_tree
        self.tree.nodes.clear()
        self.out = self.add("ShaderNodeOutputMaterial")
        self.at = self.add("ShaderNodeNewGeometry").outputs["Position"]

    def add(self, kind, inputs=None, **props):
        node = self.tree.nodes.new(kind)
        for key, value in props.items():
            setattr(node, key, value)
        for key, value in (inputs or {}).items():
            self.put(node.inputs[key], value)
        return node

    def put(self, socket, value):
        if isinstance(value, bpy.types.NodeSocket):
            self.tree.links.new(value, socket)
        elif isinstance(value, (list, tuple)) and socket.type == "RGBA" and len(value) == 3:
            socket.default_value = (*value, 1)
        else:
            socket.default_value = value

    def noise(self, scale, stretch=(1, 1, 1), detail=5, rough=0.6, shift=0.0):
        place = self.add("ShaderNodeMapping", {"Vector": self.at, "Scale": stretch, "Location": (shift, shift * 0.7, shift * 1.3)})
        return self.add("ShaderNodeTexNoise", {"Vector": place.outputs[0], "Scale": scale, "Detail": detail, "Roughness": rough}).outputs["Fac"]

    def ramp(self, value, low, high, to_low=0.0, to_high=1.0):
        return self.add("ShaderNodeMapRange", {0: value, 1: low, 2: high, 3: to_low, 4: to_high}, interpolation_type="SMOOTHSTEP").outputs[0]

    def math(self, op, a, b=0.0):
        return self.add("ShaderNodeMath", {0: a, 1: b}, operation=op).outputs[0]

    def mix(self, factor, a, b, how="MIX"):
        node = self.add("ShaderNodeMix", data_type="RGBA", blend_type=how, clamp_factor=True)
        self.put(node.inputs[0], factor)
        self.put(node.inputs[6], a)
        self.put(node.inputs[7], b)
        return node.outputs[2]

    def bump(self, height, strength, distance=0.02, normal=None):
        node = self.add("ShaderNodeBump", {"Height": height, "Strength": strength, "Distance": distance})
        if normal:
            self.put(node.inputs["Normal"], normal)
        return node.outputs[0]

    def surface(self, **inputs):
        names = {"color": "Base Color", "rough": "Roughness", "metal": "Metallic", "normal": "Normal", "glow": "Emission Color", "power": "Emission Strength", "spec": "Specular IOR Level"}
        shader = self.add("ShaderNodeBsdfPrincipled", {names[k]: v for k, v in inputs.items()})
        self.tree.links.new(shader.outputs[0], self.out.inputs[0])
        return self.mat


made = {}


def material(name, build):
    if name not in made:
        made[name] = build(Nodes(name))
    return made[name]


SIZES = json.load(open(os.path.join(WORK, "surfaces", "sizes.json")))


def scan(name, key, tint="#ffffff", rough=1.0, wet=0.0, dirt=0.5, bump=1.0, shine=0.0, size=None, pools=0.5):
    """
    A scanned surface, in its real size. `tint` paints it, `dirt` lets rain
    streak it, `wet` lays a film of water on it, and puddles where it is flat
    (the lower `pools`, the more of them).
    """
    def build(n):
        size_ = size or SIZES[key]
        uv = n.add("ShaderNodeMapping", {"Vector": n.add("ShaderNodeTexCoord").outputs["UV"], "Scale": (1 / size_,) * 3}).outputs[0]

        def load(kind, space="Non-Color"):
            image = bpy.data.images.load(os.path.join(WORK, "surfaces", f"{key}-{kind}.jpg"), check_existing=True)
            image.colorspace_settings.name = space
            return n.add("ShaderNodeTexImage", {"Vector": uv}, image=image).outputs[0]

        color = n.mix(1.0, load("color", "sRGB"), srgb(tint), "MULTIPLY")
        streak = n.ramp(n.noise(2.6, (1, 1, 0.07), detail=6, shift=9), 0.42, 0.75)
        blotch = n.ramp(n.noise(0.55, detail=7), 0.32, 0.72)
        color = n.mix(n.math("MULTIPLY", streak, dirt), color, n.mix(1.0, color, [0.24, 0.27, 0.28], "MULTIPLY"))
        color = n.mix(n.math("MULTIPLY", blotch, dirt * 0.7), color, n.mix(1.0, color, [0.5, 0.52, 0.52], "MULTIPLY"))
        normal = n.add("ShaderNodeNormalMap", {"Strength": bump, "Color": load("normal")}).outputs[0]
        dull = n.math("MULTIPLY", load("rough"), rough)
        if wet:
            flat = n.math("ABSOLUTE", n.add("ShaderNodeSeparateXYZ", {0: n.add("ShaderNodeNewGeometry").outputs["True Normal"]}).outputs[2])
            low = n.math("MULTIPLY", n.ramp(n.noise(0.42, (1, 0.6, 1), detail=6, rough=0.55, shift=11), pools, pools + 0.1), n.math("GREATER_THAN", flat, 0.7))
            pool = n.math("MULTIPLY", low, wet)
            color = n.mix(n.math("ADD", 0.45 * wet, n.math("MULTIPLY", pool, 0.35)), color, n.mix(1.0, color, [0.3, 0.32, 0.33], "MULTIPLY"))
            dull = n.math("MULTIPLY", dull, 1 - 0.55 * wet)
            dull = n.math("ADD", n.math("MULTIPLY", dull, n.math("SUBTRACT", 1, pool)), n.math("MULTIPLY", pool, 0.045))
            still = n.bump(n.noise(7, detail=2, shift=6), 0.05, 0.01)
            normal = n.mix(n.math("MULTIPLY", pool, 0.93), normal, still)
        return n.surface(color=color, rough=dull, metal=shine, normal=normal)
    return material(name, build)


def weathered(name, tint, peel=0.5, joint=1.62, foot=0.42, crack=1.0):
    """
    A wall that has stood outside for forty years. Two scans: cast concrete, and
    old plaster that shows through where the first has let go (`peel`). Then what
    weather does: water runs down from every `joint`, the foot of the wall is damp
    up to `foot` metres and a little green, edges are chipped, and it cracks.
    """
    def build(n):
        uv = n.add("ShaderNodeTexCoord").outputs["UV"]

        def load(key, kind, size, space="Non-Color"):
            image = bpy.data.images.load(os.path.join(WORK, "surfaces", f"{key}-{kind}.jpg"), check_existing=True)
            image.colorspace_settings.name = space
            return n.add("ShaderNodeTexImage", {"Vector": n.add("ShaderNodeMapping", {"Vector": uv, "Scale": (1 / size,) * 3}).outputs[0]}, image=image).outputs[0]

        def grey(color, much):
            return n.add("ShaderNodeHueSaturation", {"Saturation": 1 - much, "Color": color}).outputs[0]

        key, under = "concrete_wall_008", "worn_plaster_wall"
        a, b = SIZES[key], SIZES[under]
        high = n.add("ShaderNodeSeparateXYZ", {0: n.at}).outputs[2]
        # Where the skin has come off. The edge of a patch is ragged, and stands a few millimetres proud.
        rag = n.math("ADD", n.noise(0.75, detail=3, shift=21), n.math("MULTIPLY", n.math("SUBTRACT", n.noise(7, detail=8, rough=0.7, shift=2), 0.5), 0.16))
        gone = n.ramp(rag, 0.66 - 0.12 * peel, 0.675 - 0.12 * peel)
        color = n.mix(gone, grey(load(key, "color", a, "sRGB"), 0.75), n.mix(1.0, grey(load(under, "color", b, "sRGB"), 0.35), [0.92, 0.88, 0.84], "MULTIPLY"))
        color = n.mix(1.0, color, [v * 2.1 for v in srgb(tint)], "MULTIPLY")
        # Big soft differences in tone: no two casts dry the same.
        color = n.mix(n.ramp(n.noise(0.9, detail=6, shift=5), 0.36, 0.62, 0.0, 0.75), color, n.mix(1.0, color, [0.52, 0.53, 0.54], "MULTIPLY"))
        # Water: thin lines that start at a joint and lose heart on the way down.
        way = n.math("FRACT", n.math("DIVIDE", n.math("SUBTRACT", high, 0.42), joint))
        lines = n.ramp(n.noise(9, (1, 1, 0.025), detail=4, rough=0.55, shift=13), 0.45, 0.62)
        where = n.ramp(n.noise(1.3, (1, 1, 0.05), detail=2, shift=17), 0.36, 0.56)
        run = n.math("MULTIPLY", n.math("MULTIPLY", lines, where), n.ramp(way, 0.0, 1.0, 0.12, 1.0))
        color = n.mix(n.math("MULTIPLY", run, 0.9), color, n.mix(1.0, color, [0.27, 0.26, 0.245], "MULTIPLY"))
        chalk = n.math("MULTIPLY", n.ramp(n.noise(11, (1, 1, 0.03), detail=3, shift=31), 0.66, 0.78), n.ramp(way, 0.55, 1.0, 0.0, 0.4))
        color = n.mix(chalk, color, [0.62, 0.62, 0.6])
        rust = n.math("MULTIPLY", n.ramp(n.noise(5, (1, 1, 0.04), detail=4, shift=41), 0.6, 0.72), n.ramp(way, 0.35, 1.0, 0.0, 0.55))
        color = n.mix(rust, color, n.mix(1.0, color, [0.62, 0.36, 0.2], "MULTIPLY"))
        # The foot of the wall drinks from the pavement.
        wet = n.math("SUBTRACT", 1, n.ramp(n.math("ADD", high, n.math("MULTIPLY", n.math("SUBTRACT", n.noise(2.4, detail=6, shift=7), 0.5), 0.9)), foot, foot + 0.55))
        color = n.mix(n.math("MULTIPLY", wet, 0.75), color, n.mix(1.0, color, [0.36, 0.39, 0.34], "MULTIPLY"))
        # Cracks, fine as hair, and only here and there.
        bent = n.add("ShaderNodeVectorMath", {0: n.at, 1: n.add("ShaderNodeVectorMath", {0: n.add("ShaderNodeTexNoise", {"Vector": n.at, "Scale": 3.0, "Detail": 5}).outputs["Color"], 1: (0.45, 0.45, 0.45)}, operation="MULTIPLY").outputs[0]}, operation="ADD").outputs[0]
        cell = n.add("ShaderNodeTexVoronoi", {"Vector": bent, "Scale": 1.15}, feature="DISTANCE_TO_EDGE").outputs["Distance"]
        split = n.math("MULTIPLY", n.math("SUBTRACT", 1, n.ramp(cell, 0.0, n.math("ADD", 0.0008, n.math("MULTIPLY", n.noise(6, detail=4, shift=12), 0.006)))), n.ramp(n.noise(0.8, detail=2, shift=27), 0.55, 0.62, 0.0, 0.8 * crack))
        color = n.mix(split, color, [0.03, 0.03, 0.03])
        # Edges: knocked off, and pale where that happened lately.
        true = n.add("ShaderNodeNewGeometry").outputs["Normal"]
        soft = n.add("ShaderNodeBevel", {"Radius": 0.014}, samples=6).outputs[0]
        away = n.math("SUBTRACT", 1, n.add("ShaderNodeVectorMath", {0: soft, 1: true}, operation="DOT_PRODUCT").outputs["Value"])
        chip = n.math("MULTIPLY", n.ramp(away, 0.01, 0.1), n.ramp(n.noise(22, detail=5, shift=3), 0.45, 0.6))
        color = n.mix(n.math("MULTIPLY", chip, 0.55), color, [0.5, 0.49, 0.47])
        bumps = n.mix(gone, load(key, "normal", a), load(under, "normal", b))
        normal = n.add("ShaderNodeNormalMap", {"Strength": 1.5, "Color": bumps}).outputs[0]
        normal = n.bump(n.math("SUBTRACT", 1, gone), 0.9, 0.006, normal)
        normal = n.bump(n.math("SUBTRACT", 1, split), 0.8, 0.006, normal)
        normal = n.bump(n.noise(170, detail=4, rough=0.8), 0.22, 0.0015, normal)
        dull = n.mix(gone, load(key, "rough", a), load(under, "rough", b))
        rough = n.math("SUBTRACT", n.math("ADD", n.math("MULTIPLY", dull, 0.45), 0.5), n.math("MULTIPLY", wet, 0.3))
        return n.surface(color=color, rough=rough, normal=n.mix(n.math("MULTIPLY", chip, 0.7), normal, soft))
    return material(name, build)


def galvanised(name, colour, rusty=0.5):
    """Steel pipe: zinc flowers, scratches, and rust that starts at the clamps and runs."""
    def build(n):
        c = srgb(colour)
        flowers = n.add("ShaderNodeTexVoronoi", {"Vector": n.at, "Scale": 60.0}).outputs["Color"]
        tone = n.add("ShaderNodeSeparateColor", {0: flowers}).outputs[0]
        color = n.mix(n.ramp(tone, 0.0, 1.0), [v * 0.72 for v in c], [min(1, v * 1.2) for v in c])
        bad = n.math("MULTIPLY", n.ramp(n.noise(3.2, (1, 1, 0.35), detail=8, rough=0.75, shift=4), 0.60 - 0.1 * rusty, 0.70 - 0.1 * rusty), 0.95)
        orange = n.mix(n.noise(30, detail=5), [0.22, 0.075, 0.02], [0.07, 0.028, 0.014])
        dust = n.ramp(n.noise(1.6, (1, 1, 0.1), detail=6, shift=8), 0.4, 0.7, 0.0, 0.5)
        color = n.mix(dust, color, [0.12, 0.115, 0.105])
        return n.surface(
            color=n.mix(bad, color, orange), metal=n.math("MULTIPLY", n.math("SUBTRACT", 1, bad), 0.75),
            rough=n.math("ADD", n.math("MULTIPLY", bad, 0.4), n.ramp(tone, 0, 1, 0.34, 0.5)), normal=n.bump(n.math("ADD", bad, n.math("MULTIPLY", n.noise(120, detail=4), 0.3)), 0.35, 0.003),
        )
    return material(name, build)


def paint(name, colour, rough=0.38, shine=0.35):
    """Clean painted steel: a little uneven, a little scuffed, no rust."""
    def build(n):
        c = srgb(colour)
        tone = n.noise(3, detail=7, rough=0.7)
        streak = n.ramp(n.noise(4, (1, 1, 0.05), detail=5, shift=3), 0.45, 0.8)
        return n.surface(
            color=n.mix(n.math("MULTIPLY", streak, 0.5), c, [v * 0.5 for v in c]),
            rough=n.ramp(tone, 0.25, 0.75, rough - 0.12, rough + 0.14), metal=shine,
            normal=n.bump(n.noise(40, detail=3), 0.05, 0.004),
        )
    return material(name, build)


def gunmetal(name, colour, rough=0.34, edge=0.008, wear=0.75):
    """
    Machined steel. What makes it look real is its edges: they are rounded by
    `edge` metres so each one catches a line of light, and rubbed bright there.
    The flats are dark, a little rough, and never quite even.
    """
    def build(n):
        # Metal shows the sky. Under a bright one it has to be darker to stay the same sign.
        c = [v * (1.0 if NIGHT else 0.3) for v in srgb(colour)]
        bare = [0.55, 0.58, 0.62] if NIGHT else [0.3, 0.32, 0.35]
        true = n.add("ShaderNodeNewGeometry").outputs["Normal"]
        soft = n.add("ShaderNodeBevel", {"Radius": edge}, samples=6).outputs[0]
        away = n.math("SUBTRACT", 1, n.add("ShaderNodeVectorMath", {0: soft, 1: true}, operation="DOT_PRODUCT").outputs["Value"])
        grit = n.noise(90, detail=6, rough=0.75)
        cloud = n.noise(5, detail=6, rough=0.65, shift=4)
        rubbed = n.math("MULTIPLY", n.ramp(n.math("ADD", away, n.math("MULTIPLY", n.math("SUBTRACT", grit, 0.5), 0.12)), 0.015, 0.12), wear)
        scratch = n.ramp(n.noise(60, (1, 0.03, 1), detail=3, shift=8), 0.66, 0.72, 0.0, 0.35)
        body = n.mix(n.ramp(cloud, 0.3, 0.7), [v * 0.75 for v in c], [v * 1.25 for v in c])
        bright = n.math("MAXIMUM", rubbed, n.math("MULTIPLY", scratch, 0.4))
        return n.surface(
            color=n.mix(bright, body, bare), metal=0.96,
            rough=n.math("SUBTRACT", n.ramp(cloud, 0.25, 0.75, rough - 0.06, rough + 0.1), n.math("MULTIPLY", rubbed, 0.1)),
            normal=n.bump(grit, 0.09, 0.0015, soft),
        )
    return material(name, build)


def plain(name, colour, rough=0.5, shine=0.0):
    return material(name, lambda n: n.surface(color=srgb(colour), rough=rough, metal=shine))


# By day the neon is nearly off, and so is every lamp.
SUNLIT = 1.0 if NIGHT else 0.16
INDOORS = 1.0 if NIGHT else 0.012
# The office and the neon down the street never close. By day they only burn a little lower.
AWAKE = 1.0 if NIGHT else 0.55


def light(name, colour, power, dim=SUNLIT):
    """A lamp, a tube or a lit pane."""
    c = srgb(colour)
    return material(name, lambda n: n.surface(color=[v * 0.4 for v in c], rough=0.3, glow=c, power=power * dim))


def glazing(name, tint="#c9d6dc"):
    """A pane you can look through, that mirrors the street the flatter you look at it."""
    def build(n):
        clear = n.add("ShaderNodeBsdfTransparent", {0: srgb(tint)})
        shine = n.add("ShaderNodeBsdfGlossy", {"Color": [1, 1, 1], "Roughness": 0.03})
        both = n.add("ShaderNodeMixShader", {0: n.math("ADD", n.add("ShaderNodeFresnel", {0: 1.5}).outputs[0], 0.03)})
        n.tree.links.new(clear.outputs[0], both.inputs[1])
        n.tree.links.new(shine.outputs[0], both.inputs[2])
        n.tree.links.new(both.outputs[0], n.out.inputs[0])
        return n.mat
    return material(name, build)


def cloth(name, colour):
    """A curtain: it glows softly when the lamp is behind it."""
    def build(n):
        front, back = n.add("ShaderNodeBsdfDiffuse", {0: srgb(colour)}), n.add("ShaderNodeBsdfTranslucent", {0: srgb(colour)})
        both = n.add("ShaderNodeMixShader", {0: 0.5})
        n.tree.links.new(front.outputs[0], both.inputs[1])
        n.tree.links.new(back.outputs[0], both.inputs[2])
        n.tree.links.new(both.outputs[0], n.out.inputs[0])
        return n.mat
    return material(name, build)


def face(name, power):
    """A screen or a sign drawn by signs.mjs."""
    def build(n):
        path = os.path.join(WORK, "signs", f"{name}.png")
        image = n.add("ShaderNodeTexImage", image=bpy.data.images.load(path, check_existing=True), extension="EXTEND").outputs[0]
        return n.surface(color=n.mix(0.9, image, [0, 0, 0]), rough=0.16, glow=image, power=power * SUNLIT)
    return material(f"face {name} {power}", build)


def screen(name, power, see_through=False):
    """A picture from signs.mjs that shines at any hour. A hologram also lets you see what is behind it."""
    def build(n):
        path = os.path.join(WORK, "signs", f"{name}.png")
        image = n.add("ShaderNodeTexImage", image=bpy.data.images.load(path, check_existing=True), extension="EXTEND").outputs[0]
        if not see_through:
            return n.surface(color=[0.01, 0.012, 0.016], rough=0.18, glow=image, power=power * AWAKE)
        both = n.add("ShaderNodeAddShader")
        n.tree.links.new(n.add("ShaderNodeEmission", {0: image, 1: power * AWAKE}).outputs[0], both.inputs[0])
        n.tree.links.new(n.add("ShaderNodeBsdfTransparent").outputs[0], both.inputs[1])
        n.tree.links.new(both.outputs[0], n.out.inputs[0])
        return n.mat
    return material(f"screen {name} {power}", build)


def windows(name, concrete, w=1.5, h=3.2, lit=0.3, cold=0.3, power=1.6):
    """
    A tower too far away to model its rooms, worked out per window: few are
    bright, most are dim, some have their blinds half down, and now and then a
    whole floor is still at work.
    """
    def build(n):
        split = n.add("ShaderNodeSeparateXYZ", {0: n.at}).outputs
        turn = n.add("ShaderNodeSeparateXYZ", {0: n.add("ShaderNodeNewGeometry").outputs["True Normal"]}).outputs
        side = n.math("ABSOLUTE", turn[0])
        along = n.math("ADD", n.math("MULTIPLY", split[0], n.math("SUBTRACT", 1, side)), n.math("MULTIPLY", split[1], side))
        u, v = n.math("DIVIDE", along, w), n.math("DIVIDE", split[2], h)
        row = n.math("FLOOR", v)
        dice = lambda a, b: n.add("ShaderNodeTexWhiteNoise", {0: n.add("ShaderNodeCombineXYZ", {0: a, 1: b, 2: n.math("MULTIPLY", side, 7)}).outputs[0]}, noise_dimensions="3D")
        one, level, flat_ = dice(n.math("FLOOR", u), row), dice(row, 3.0), dice(n.math("FLOOR", n.math("DIVIDE", u, 3)), row)
        parts = n.add("ShaderNodeSeparateColor", {0: one.outputs[1]}).outputs
        fu, fv = n.math("FRACT", u), n.math("FRACT", v)
        inside = lambda f, a, b: n.math("MULTIPLY", n.math("GREATER_THAN", f, a), n.math("LESS_THAN", f, b))
        pane = n.math("MULTIPLY", inside(fu, 0.1, 0.9), inside(fv, 0.26, 0.82))
        pane = n.math("MULTIPLY", pane, n.math("GREATER_THAN", n.math("ABSOLUTE", n.math("SUBTRACT", fu, 0.5)), 0.025))
        pane = n.math("MULTIPLY", pane, n.math("LESS_THAN", n.math("ABSOLUTE", turn[2]), 0.5))
        # Neighbours share a flat, and a flat is either in or out.
        on = n.math("MAXIMUM", n.math("LESS_THAN", flat_.outputs[0], lit), n.math("GREATER_THAN", level.outputs[0], 0.95))
        shut = n.ramp(n.math("SUBTRACT", n.math("ADD", fv, n.math("MULTIPLY", parts[2], 0.5)), 0.82), -0.02, 0.02, 1.0, 0.45)
        shine = n.math("ADD", 0.1, n.math("POWER", parts[1], 3.0))
        shine = n.math("MULTIPLY", n.math("MULTIPLY", shine, shut), n.ramp(fv, 0.2, 0.82, 0.45, 1.0))
        tint = n.mix(n.math("LESS_THAN", parts[0], cold), n.mix(parts[2], srgb("#ff9d4d"), srgb("#ffd09a")), srgb("#cfe4f2"))
        c = srgb(concrete) if NIGHT else [min(1, k * 4.0) for k in srgb(concrete)]
        dirt = n.ramp(n.noise(0.35, (1, 1, 0.15), detail=8, rough=0.7), 0.3, 0.75)
        body = n.mix(dirt, [k * 1.1 for k in c], [k * 0.5 for k in c])
        return n.surface(
            color=n.mix(pane, body, [0.012, 0.016, 0.02]), rough=n.ramp(pane, 0, 1, 0.85, 0.12), glow=tint,
            power=n.math("MULTIPLY", n.math("MULTIPLY", pane, on), n.math("MULTIPLY", shine, power * INDOORS)),
            normal=n.bump(n.math("SUBTRACT", 1, pane), 0.6, 0.15),
        )
    return material(name, build)


# ── Shapes: everything of one material becomes one mesh ──────────────────────

class Heap:
    def __init__(self):
        self.verts, self.faces = [], []


heaps = {}


def heap(mat, group="amb", hidden=False):
    return heaps.setdefault((mat.name, group, hidden), Heap())


def add(mat, verts, faces, group="amb", hidden=False):
    h = heap(mat, group, hidden)
    base = len(h.verts)
    h.verts += [tuple(v) for v in verts]
    h.faces += [tuple(base + i for i in f) for f in faces]


CUBE = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def box(mat, x0, x1, y0, y1, z0, z1, group="amb", spin=0.0, tip=0.0):
    c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    turn = Matrix.Rotation(spin, 3, "Z") @ Matrix.Rotation(tip, 3, "Y")
    pts = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    add(mat, [c + turn @ (Vector(p) - c) for p in pts], CUBE, group)


def rod(mat, a, b, r, sides=10, group="amb", hidden=False):
    a, b = Vector(a), Vector(b)
    way = (b - a).normalized()
    u = way.orthogonal().normalized()
    v = way.cross(u)
    ring = [u * math.cos(t) * r + v * math.sin(t) * r for t in (2 * math.pi * i / sides for i in range(sides))]
    verts = [a + p for p in ring] + [b + p for p in ring]
    faces = [(i, (i + 1) % sides, sides + (i + 1) % sides, sides + i) for i in range(sides)]
    add(mat, verts, faces + [tuple(range(sides))[::-1], tuple(range(sides, 2 * sides))], group, hidden)


def hose(mat, points, r, sides=6, group="amb", hidden=False):
    for a, b in zip(points, points[1:]):
        rod(mat, a, b, r, sides, group, hidden)


def cable(a, b, sag, r=0.014, steps=22):
    a, b = Vector(a), Vector(b)
    pts = [a.lerp(b, i / steps) - Vector((0, 0, sag * 4 * (i / steps) * (1 - i / steps))) for i in range(steps + 1)]
    hose(plain("rubber", "#0b0c0e", 0.5), pts, r)


def ribs(mat, u, across, up, deep, count, depth, group="amb", wave=4):
    """A rippled sheet: `u` is its corner, `count` ripples run along `across`."""
    u, across, up, deep = map(Vector, (u, across, up, deep))
    verts, faces = [], []
    total = count * wave
    for i in range(total + 1):
        d = (0.5 - 0.5 * math.cos(2 * math.pi * i / wave)) * depth
        p = u + across * (i / total) + deep * d
        verts += [p, p + up]
    for i in range(total):
        faces.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    add(mat, verts, faces, group)


def panel(mat, c, right, up, w, h, group="amb"):
    """A flat picture, `c` its centre. It faces right × up."""
    c, right, up = Vector(c), Vector(right).normalized(), Vector(up).normalized()
    mesh = bpy.data.meshes.new(mat.name)
    pts = [c + right * (sx * w / 2) + up * (sy * h / 2) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    mesh.from_pydata(pts, [], [(0, 1, 2, 3)])
    uv = mesh.uv_layers.new()
    for i, spot in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = spot
    mesh.materials.append(mat)
    ob = bpy.data.objects.new(mat.name, mesh)
    ob.lightgroup = group
    scene.collection.objects.link(ob)
    return ob


def metres(mesh):
    """Unfolds a mesh flat, one metre to the unit, seen from whichever side each face looks at."""
    uv = mesh.uv_layers.new(name="UVMap")
    flat = [0.0] * (2 * len(mesh.loops))
    for face_ in mesh.polygons:
        n = face_.normal
        side = max(range(3), key=lambda i: abs(n[i]))
        a, b = ((1, 2), (0, 2), (0, 1))[side]
        for i in face_.loop_indices:
            p = mesh.vertices[mesh.loops[i].vertex_index].co
            flat[2 * i], flat[2 * i + 1] = p[a], p[b]
    uv.data.foreach_set("uv", flat)


def build_heaps():
    for (name, group, hidden), h in heaps.items():
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(h.verts, [], h.faces)
        mesh.materials.append(bpy.data.materials[name])
        metres(mesh)
        ob = bpy.data.objects.new(name, mesh)
        ob.lightgroup = group
        ob.visible_camera = not hidden
        scene.collection.objects.link(ob)


stock = {}


def prop(name, at, turn=0.0, scale=1.0, part=None, tilt=(0.0, 0.0), look=None, group="amb"):
    """A scanned object, standing on `at`. `part` picks one piece of a set, `look` repaints it."""
    key = (name, part)
    if key not in stock:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(WORK, "models", name, f"{name}.gltf"))
        fresh = [o for o in bpy.data.objects if o not in before]
        meshes = [o for o in fresh if o.type == "MESH" and (part is None or (o.name.split(".")[0] in part if isinstance(part, tuple) else o.name.split(".")[0] == part))]
        pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
        lo, hi = [[f(p[i] for p in pts) for i in range(3)] for f in (min, max)]
        base = Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))
        stock[key] = [(o.data, base @ o.matrix_world) for o in meshes]
        for o in fresh:
            bpy.data.objects.remove(o)
    stand = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(tilt[0], 4, "X") @ Matrix.Rotation(tilt[1], 4, "Y") @ Matrix.Scale(scale, 4)
    for data, own in stock[key]:
        ob = bpy.data.objects.new(name, data)
        ob.matrix_world = stand @ own
        ob.lightgroup = group
        scene.collection.objects.link(ob)
        if look:
            for slot in ob.material_slots:
                slot.link = "OBJECT"
                slot.material = look


def lamp(kind, at, colour, power, size=0.3, group="city", aim=None, shape=None):
    data = bpy.data.lights.new("lamp", kind)
    data.color = srgb(colour)
    data.energy = power
    if kind == "AREA":
        data.size = size
        if shape:
            data.shape, data.size, data.size_y = "RECTANGLE", *shape
    elif kind in ("POINT", "SPOT"):
        data.shadow_soft_size = size
    ob = bpy.data.objects.new("lamp", data)
    ob.location = at
    if aim:
        ob.rotation_euler = Vector(aim).to_track_quat("-Z", "Y").to_euler()
    ob.lightgroup = group
    ob.visible_camera = False
    scene.collection.objects.link(ob)
    return ob


# ── Light and lens ───────────────────────────────────────────────────────────

EYE = Vector((0, 0, 1.75))
FORMATS = {
    # Width, height, focal length in picture widths, how far you turn right, and how low the horizon is.
    "desk": (2560, 1440, 0.72, math.radians(-10), 0.61),
    "phone": (1080, 2200, 1.1, math.radians(8), 0.56),
}
WIDE, HIGH, FOCAL, TURN, HORIZON = FORMATS[FORMAT]
AHEAD = Vector((math.sin(TURN), math.cos(TURN), 0))
ACROSS = Vector((math.cos(TURN), -math.sin(TURN), 0))
FACING = Matrix.Rotation(-TURN, 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "X")


def spot(x, y, depth):
    """The place in the street that shows at `x`, `y` of the picture (0 to 1, from the top left), `depth` metres in."""
    return EYE + AHEAD * depth + ACROSS * ((x - 0.5) * depth / FOCAL) + Vector((0, 0, (HORIZON - y) * HIGH / WIDE * depth / FOCAL))


def sky():
    world = bpy.data.worlds.new("sky")
    scene.world = world
    world.use_nodes = True
    world.lightgroup = "amb"
    t = world.node_tree
    t.nodes.clear()
    out = t.nodes.new("ShaderNodeOutputWorld")
    bg = t.nodes.new("ShaderNodeBackground")
    ramp = t.nodes.new("ShaderNodeValToRGB")
    way = t.nodes.new("ShaderNodeSeparateXYZ")
    coord = t.nodes.new("ShaderNodeTexCoord")
    t.links.new(coord.outputs["Generated"], way.inputs[0])
    t.links.new(way.outputs[2], ramp.inputs[0])
    t.links.new(ramp.outputs[0], bg.inputs[0])
    t.links.new(bg.outputs[0], out.inputs[0])
    stops = ((0.0, "#2c6a7c"), (0.12, "#3a4a78"), (0.35, "#3b2f5c"), (1.0, "#0f1226")) if NIGHT else ((0.0, "#e9eef0"), (0.1, "#cfe0ee"), (0.34, "#8dbbe8"), (1.0, "#3f7fce"))
    marks = ramp.color_ramp.elements
    while len(marks) < len(stops):
        marks.new(0.5)
    for mark, (at, c) in zip(marks, stops):
        mark.position = at
        mark.color = (*srgb(c), 1)
    bg.inputs[1].default_value = 0.6 if NIGHT else 6.0
    if NIGHT:
        return
    # Behind you and to the right, so it falls into the street and on the sign.
    sun = bpy.data.lights.new("sun", "SUN")
    sun.color, sun.energy, sun.angle = srgb("#ffecd2"), 9.5, math.radians(0.6)
    ob = bpy.data.objects.new("sun", sun)
    ob.rotation_euler = Vector((-0.4, 0.7, -0.59)).to_track_quat("-Z", "Y").to_euler()
    ob.lightgroup = "amb"
    scene.collection.objects.link(ob)


def camera():
    cam = bpy.data.cameras.new("eye")
    big = max(WIDE, HIGH)
    cam.sensor_width = 36
    cam.lens = FOCAL * 36 * WIDE / big
    cam.shift_y = (HORIZON - 0.5) * HIGH / big
    cam.clip_end = 2000
    ob = bpy.data.objects.new("eye", cam)
    ob.matrix_world = Matrix.Translation(EYE) @ FACING
    scene.collection.objects.link(ob)
    scene.camera = ob
    r = scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = round(WIDE * SCALE), round(HIGH * SCALE), 100
    if "CROP" in os.environ:
        crop(*map(float, os.environ["CROP"].split(",")))


def crop(left, right, bottom, top):
    """Render only this part of the picture."""
    r = scene.render
    r.use_border = r.use_crop_to_border = True
    r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = left, right, bottom, top


# How much of the light the wet air takes per metre, and how far up and out it reaches.
FOG = 0.0075 if NIGHT else 0.0026
AIR = (-120, 120, -8, 420, -1, 110)


def fog():
    """Only the lit air: everything else turns black for the camera, but still throws light and shadows."""
    for mat in bpy.data.materials:
        if not mat.use_nodes:
            continue
        t = mat.node_tree
        out = next((n for n in t.nodes if n.type == "OUTPUT_MATERIAL" and n.is_active_output), None)
        if not out or not out.inputs[0].links:
            continue
        was = out.inputs[0].links[0].from_socket
        mix, path, black = t.nodes.new("ShaderNodeMixShader"), t.nodes.new("ShaderNodeLightPath"), t.nodes.new("ShaderNodeEmission")
        black.inputs[1].default_value = 0
        t.links.new(path.outputs["Is Camera Ray"], mix.inputs[0])
        t.links.new(was, mix.inputs[1])
        t.links.new(black.outputs[0], mix.inputs[2])
        t.links.new(mix.outputs[0], out.inputs[0])
    scene.world.cycles_visibility.camera = False
    air = bpy.data.materials.new("air")
    air.use_nodes = True
    t = air.node_tree
    t.nodes.clear()
    out, wet = t.nodes.new("ShaderNodeOutputMaterial"), t.nodes.new("ShaderNodeVolumeScatter")
    wet.inputs["Color"].default_value = (0.93, 0.98, 1, 1)
    wet.inputs["Density"].default_value = FOG
    wet.inputs["Anisotropy"].default_value = 0.35
    t.links.new(wet.outputs[0], out.inputs["Volume"])
    x0, x1, y0, y1, z0, z1 = AIR
    mesh = bpy.data.meshes.new("air")
    mesh.from_pydata([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], [], CUBE)
    mesh.materials.append(air)
    scene.collection.objects.link(bpy.data.objects.new("air", mesh))


def setup(apart, clear=False):
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = os.environ.get("CYCLES", "OPTIX")
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == prefs.compute_device_type
    c = scene.cycles
    c.device = "CPU" if prefs.compute_device_type == "NONE" else "GPU"
    c.samples = SAMPLES
    c.use_adaptive_sampling = PART != "fog"
    c.adaptive_threshold = 0.02
    c.use_denoising = False
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 6, 3, 4, 2, 12
    if PART == "fog":
        c.max_bounces = c.diffuse_bounces = c.glossy_bounces = 1
        c.volume_bounces = 0
    c.sample_clamp_indirect = 4
    c.caustics_reflective = c.caustics_refractive = False
    c.blur_glossy = 0.5
    c.use_light_tree = True
    scene.render.film_transparent = clear
    groups = ["amb", "city", "neon", "rose", "blue"] if apart else ["amb"]
    for name in groups:
        layer.lightgroups.add(name=name)
    layer.use_pass_z = True
    layer.cycles.denoising_store_passes = True
    return groups


def render(name, groups, extra="Depth"):
    """Each light is cleaned of noise on its own, then all go into one file."""
    if hasattr(scene, "compositing_node_group"):  # Blender 5
        t = scene.compositing_node_group = bpy.data.node_groups.new("clean", "CompositorNodeTree")
    else:
        scene.use_nodes = True
        t = scene.node_tree
        t.nodes.clear()
    src = t.nodes.new("CompositorNodeRLayers")
    out = t.nodes.new("CompositorNodeOutputFile")
    if hasattr(out, "file_output_items"):
        out.directory, out.file_name = WORK, f"{name}-"
        slot = lambda kind, title: out.file_output_items.new(kind, title)
    else:
        out.base_path = os.path.join(WORK, f"{name}-")
        out.layer_slots.clear()
        slot = lambda kind, title: out.layer_slots.new(title)
    out.format.file_format = "OPEN_EXR_MULTILAYER"
    out.format.color_depth = "32"
    for group in groups:
        clean = t.nodes.new("CompositorNodeDenoise")
        t.links.new(src.outputs[f"Combined_{group}" if len(groups) > 1 else "Image"], clean.inputs["Image"])
        if PART != "fog":
            t.links.new(src.outputs["Denoising Normal"], clean.inputs["Normal"])
            t.links.new(src.outputs["Denoising Albedo"], clean.inputs["Albedo"])
        slot("RGBA", group)
        t.links.new(clean.outputs[0], out.inputs[group])
    slot("FLOAT", extra.lower())
    t.links.new(src.outputs[extra], out.inputs[extra.lower()])
    bpy.ops.render.render(write_still=False)
