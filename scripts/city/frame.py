"""
The frame of my photo: machined steel, thin, with a plate under it to write on.
Seen straight on and with a hole where the photo goes, so the page can move it.

    blender -b --factory-startup -P scripts/city/frame.py -- <work> frame night desk <pixels wide> <samples>
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scene as street  # noqa: E402
from kit import *  # noqa: E402,F403

# Hundredths of its width. app/globals.css knows where the hole and the plate are.
WIDE_, TALL = 100, 119
UNIT = 0.004
ROOM = 6  # Around it, for the clamps that stick out.
street.HANG = Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Diagonal((UNIT, -UNIT, UNIT, 1)) @ Matrix.Translation((-WIDE_ / 2, -TALL / 2, 0))
cut, bolt = street.cut, street.bolt


def eight(x0, y0, x1, y1, c):
    return [(x0 + c, y0), (x1 - c, y0), (x1, y0 + c), (x1, y1 - c), (x1 - c, y1), (x0 + c, y1), (x0, y1 - c), (x0, y0 + c)]


dark = gunmetal("frame dark", "#3b3d41", 0.38, 0.0022)
mid = gunmetal("frame mid", "#74777c", 0.33, 0.0022)
pale = gunmetal("frame pale", "#b0b2b5", 0.27, 0.0015)

hole = eight(3.6, 3.6, 96.4, 96.4, 3)
cut("back", [eight(0, 0, 100, TALL, 5), hole], dark, -5, -1, bevel=0.6)
cut("ring", [eight(0.6, 0.6, 99.4, TALL - 0.6, 4.8), hole, eight(3.6, 99.6, 96.4, TALL - 3.4, 2.6)], mid, -2, 1.6, bevel=0.55)
cut("lip", [eight(2.5, 2.5, 97.5, 97.5, 3.4), eight(3.4, 3.4, 96.6, 96.6, 3)], pale, 0, 2.3, bevel=0.3)
cut("plate", [eight(4.1, 100.1, 95.9, TALL - 3.9, 2.4)], dark, -3, 0.3, bevel=0.35)
# Clamps left and right, a latch on top.
for side in (0, 1):
    flip = lambda x: 100 - x if side else x
    cut("clamp", [[(flip(x), y) for x, y in ((-1.8, 40), (2.4, 38), (2.4, 60), (-1.8, 58))]], mid, -4, 3, bevel=0.5)
    for k in range(5):
        cut("rib", [[(flip(x), y) for x, y in ((-1.2, 42.6 + k * 3), (1.7, 42.6 + k * 3), (1.7, 43.9 + k * 3), (-1.2, 43.9 + k * 3))]], black_ := plain("frame black", "#08090b", 0.5), 2.6, 3.1)
cut("latch", [[(40, -2.2), (60, -2.2), (62, 0), (62, 3), (60, 4.6), (40, 4.6), (38, 3), (38, 0)]], mid, -4, 3.4, bevel=0.6)
cut("slot", [eight(44, 0.2, 56, 2.2, 0.8)], black_, 3.0, 3.5)
for x, y in ((4.4, 4.4), (95.6, 4.4), (3.0, 98.2), (97.0, 98.2), (4.6, TALL - 4.4), (95.4, TALL - 4.4)):
    bolt(x, y, 1.6, 0.95, pale)

# What the steel mirrors: a big soft light above, a cool one and a pink one at the sides.
at = lambda x, y, z: street.HANG @ Vector((x, y, z))
turn = street.HANG.to_3x3().normalized()
for spot_, aim, shape, colour, power in (
    ((50, -90, 130), (0, 1, -0.95), (0.7, 0.16), "#fff8ee", 12), ((-110, 40, 90), (1, 0.05, -0.6), (0.12, 0.6), "#9fdcff", 4),
    ((210, 60, 90), (-1, 0, -0.6), (0.12, 0.6), "#ff9ec4", 4), ((50, 60, 420), (0, 0, -1), (1.6, 0.7), "#d5dbe2", 11),
):
    ob = lamp("AREA", at(*spot_), colour, power, aim=turn @ Vector(aim), shape=shape)
    ob.lightgroup = ""

build_heaps()
world = bpy.data.worlds.new("studio")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.1, 0.1, 0.11, 1)
cam = bpy.data.cameras.new("eye")
cam.type, cam.ortho_scale = "ORTHO", (TALL + 2 * ROOM) * UNIT
ob = bpy.data.objects.new("eye", cam)
ob.location, ob.rotation_euler = (0, -3, 0), (math.pi / 2, 0, 0)
scene.collection.objects.link(ob)
scene.camera = ob
r = scene.render
r.resolution_x = round(SCALE)
r.resolution_y = round(SCALE * (TALL + 2 * ROOM) / (WIDE_ + 2 * ROOM))
setup(False, clear=True)
scene.cycles.use_denoising = True
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.color_depth = "PNG", "RGBA", "8"
r.filepath = os.path.join(WORK, "frame.png")
bpy.ops.render.render(write_still=True)
