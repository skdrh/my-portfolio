"""
Turns what scene.py rendered into pictures: wet air, glow, then film.

    <blender>/4.5/python/bin/python.exe scripts/city/grade.py <work> <street|letters|live|alive> <night|day> <desk|phone>

Night comes out as a stack. `dark` is the city with the power out; `city`,
`rose` and `blue` are what each light adds to the ones before it, so laying
them over each other with `plus-lighter` gives exactly the full picture.
"""
import glob
import os
import sys

import numpy as np
import OpenImageIO as oiio

WORK, PART, MODE, FORMAT = sys.argv[1:5]
NIGHT = MODE == "night"
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)
# The same numbers as in kit.py.
FOCAL, HORIZON = {"desk": (0.72, 0.61), "phone": (1.1, 0.56)}[FORMAT]
FOG, CEILING, REACH = 0.0075 if NIGHT else 0.0026, 108.0, 420.0
GAIN = {"amb": 1.1, "city": 1.15, "rose": 1.15, "blue": 1.25}


def srgb(code):
    c = np.array([int(code[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)


def load(name, last):
    # Blender 4 numbers the frame, Blender 5 does not.
    path = max((p for end in ("", "0*") for p in glob.glob(os.path.join(WORK, f"{name}-{end}.exr"))), key=os.path.getmtime)
    image = oiio.ImageInput.open(path)
    found, sub = {}, 0
    while image.seek_subimage(sub, 0):  # Blender 5 gives every light a part of its own.
        spec = image.spec()
        data = np.asarray(image.read_image(sub, 0, 0, spec.nchannels, "float")).reshape(spec.height, spec.width, -1)
        for i, channel in enumerate(spec.channelnames):
            layer, part = channel.rsplit(".", 1)
            found.setdefault(layer.split(".")[0], {})[part] = data[..., i]
        sub += 1
    image.close()
    extra = next(iter(found.pop(last).values()))
    return {k: np.maximum(np.stack([v["R"], v["G"], v["B"]], -1), 0) for k, v in found.items()}, extra


def blur(image, radius):
    """Three box blurs, close enough to a Gaussian, at any size for the same price."""
    size = max(1, int(round(radius * 0.94)))
    for _ in range(3):
        for axis in (0, 1):
            pad = [(0, 0)] * 3
            pad[axis] = (size + 1, size)
            total = np.cumsum(np.pad(image, pad, mode="edge"), axis=axis, dtype=np.float64)
            n = image.shape[axis]
            top = np.take(total, np.arange(2 * size + 1, n + 2 * size + 1), axis=axis)
            low = np.take(total, np.arange(0, n), axis=axis)
            image = ((top - low) / (2 * size + 1)).astype(np.float32)
    return image


def film(x):
    """Bright colour runs into white the way it does on film, then a soft shoulder."""
    x = x @ np.array([[0.86, 0.07, 0.07], [0.07, 0.86, 0.07], [0.07, 0.07, 0.86]], np.float32)
    y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)
    y = np.clip(y, 0, 1)
    return np.where(y <= 0.0031308, y * 12.92, 1.055 * np.power(np.maximum(y, 1e-6), 1 / 2.4) - 0.055)


def save(name, image):
    data = (np.clip(image, 0, 1) * 65535 + 0.5).astype(np.uint16)
    path = os.path.join(WORK, f"{FORMAT}-{name}.png")
    out = oiio.ImageOutput.create(path)
    out.open(path, oiio.ImageSpec(data.shape[1], data.shape[0], data.shape[2], "uint16"))
    out.write_image(data)
    out.close()


def bloom(image, unit, near=0.10, mid=0.045, far=0.02):
    """Glass, eye and wet air each spread a bright spot a little further."""
    hot = np.minimum(image, 30)
    return near * blur(hot, 5 * unit) + mid * blur(hot, 24 * unit) + far * blur(hot, 110 * unit)


def rays(high, wide):
    """How long the way to each pixel is per metre of depth, and how fast it climbs."""
    x = ((np.arange(wide) + 0.5) / wide - 0.5) / FOCAL
    y = (HORIZON - (np.arange(high) + 0.5) / high) * high / wide / FOCAL
    x, y = np.meshgrid(x, y)
    return np.sqrt(1 + x * x + y * y).astype(np.float32), y.astype(np.float32)


def enlarge(small, near, far):
    """Fog is soft but the things in front of it are not: mix its pixels by who is at the same distance."""
    (h, w), (sh, sw) = far.shape, near.shape
    y = np.clip((np.arange(h) + 0.5) * sh / h - 0.5, 0, sh - 1)
    x = np.clip((np.arange(w) + 0.5) * sw / w - 0.5, 0, sw - 1)
    y0, x0 = np.floor(y).astype(int), np.floor(x).astype(int)
    fy, fx = (y - y0)[:, None].astype(np.float32), (x - x0)[None, :].astype(np.float32)
    here, there = np.log(far), np.log(near)
    total = {k: np.zeros((h, w, 3), np.float32) for k in small}
    weights = np.zeros((h, w), np.float32)
    for dy in (0, 1):
        for dx in (0, 1):
            at = np.ix_(np.minimum(y0 + dy, sh - 1), np.minimum(x0 + dx, sw - 1))
            weight = (fy if dy else 1 - fy) * (fx if dx else 1 - fx) * np.exp(-np.abs(there[at] - here) * 9) + 1e-5
            weights += weight
            for k in small:
                total[k] += small[k][at] * weight[..., None]
    return {k: v / weights[..., None] for k, v in total.items()}


def dusk(light):
    """
    One mood for everything that is not our sign: the street lamps and windows
    lean into teal, and what is dim falls away, so the few bright things count.
    """
    grey = (light @ LUMA)[..., None]
    teal = grey * np.array([0.30, 1.02, 1.12], np.float32)
    warm = np.clip((light[..., :1] - light[..., 2:]) / np.maximum(light[..., :1], 1e-4) - 0.3, 0, 0.45) / 0.45
    keep = 0.32 + 0.62 * warm * np.clip(grey * 3.0, 0, 1)  # Lit windows stay warm.
    return (teal + (light - teal) * keep) * (0.42 + 0.58 * grey / (grey + 0.16))


def tone(look):
    """The night is teal down in the shadows, and never quite black."""
    grey = (look @ LUMA)[..., None]
    look = look + (1 - grey) ** 3 * np.array([-0.004, 0.008, 0.010], np.float32)
    return look * 0.982 + np.array([0.008, 0.019, 0.022], np.float32)


def street():
    light, depth = load(f"{FORMAT}-{MODE}", "depth")
    finish(light, depth, save)


def live():
    """The same picture with the second take of the office set into it, and then only that part of it."""
    light, depth = load(f"{FORMAT}-{MODE}", "depth")
    again, _ = load(f"{FORMAT}-{MODE}-live", "depth")
    (h, w), (high, wide) = again["amb"].shape[:2], depth.shape
    left, _, _, top = {"desk": (0.5, 0.75, 0.325, 1.0), "phone": (0.1, 0.575, 0.4, 0.74)}[FORMAT]  # OFFICE in scene.py.
    x, y = round(left * wide), round((1 - top) * high)
    for k in light:
        light[k][y:y + h, x:x + w] = again[k]
    keep = lambda name, image: name in ("day", "night") and save(f"live-{name}", image[y:y + h, x:x + w])
    finish(light, depth, keep)


def alive():
    """Cats and robots, each step cut out of the street, with the air between them and you in front."""
    air, _ = load(f"{FORMAT}-{MODE}-fog", "depth")
    haze = {k: v[int(v.shape[0] * 0.58):int(v.shape[0] * 0.66), int(v.shape[1] * 0.55):int(v.shape[1] * 0.7)].mean((0, 1)) for k, v in air.items()}
    far = {"cat": 14.0, "robot": 19.0, "rover": 24.0, "drone": 22.0, "bench": 11.9}  # ALIVE in scene.py.
    for path in sorted(glob.glob(os.path.join(WORK, f"{FORMAT}-{MODE}-alive-*.exr"))):
        name = os.path.basename(path).split(f"{MODE}-")[1].rsplit("-", 1)[0]
        light, alpha = load(f"{FORMAT}-{MODE}-{name}", "alpha")
        clear = np.exp(-FOG * far[name.split("-")[1]])
        cats = "cat" in name or "bench" in name
        veil = 0.12 if cats and NIGHT else 0.8  # Fog turns black fur grey.
        solid = np.clip(alpha, 0, 1)[..., None]
        seen = {k: v / np.maximum(solid, 1e-3) * clear + haze[k] * (1 - clear) / (1 - np.exp(-FOG * 34)) * veil for k, v in light.items()}
        if NIGHT:  # They keep more of their own colour than the walls do: small things have to be found.
            own = {k: dusk(v) * 0.45 + v * 0.55 for k, v in seen.items()}
            look = tone(film((own["amb"] * GAIN["amb"] + (own["city"] + seen["neon"]) * GAIN["city"] + seen["rose"] * GAIN["rose"] + seen["blue"] * GAIN["blue"]) * (3.0 if cats else 1.25)))
        else:
            # The bench is in the sun. The road is in the blue shade, where a white cat still has to look white.
            look = film(seen["amb"] * (0.7 if "bench" in name else np.array([1.3, 1.1, 0.88]) if "cat" in name else 0.95))
        save(f"{name[:-3]}-{MODE}-{name[-2:]}", np.concatenate([look, solid], -1))


def finish(light, depth, save):
    high, wide = depth.shape
    unit = wide / 2560 if FORMAT == "desk" else wide / 1080 * 0.8
    depth = np.clip(depth, 0.5, 900)
    long, climb = rays(high, wide)
    air, near = load(f"{FORMAT}-{MODE}-fog", "depth")
    air = enlarge(air, np.clip(near, 0.5, 900), depth)
    way = np.minimum(np.minimum(depth, REACH), CEILING / np.maximum(climb, 1e-3)) * long
    clear = np.exp(-FOG * way)[..., None]
    if not NIGHT:
        lit = light["amb"] * clear + air["amb"]
        look = film((lit + bloom(lit, unit)) * 0.76)
        look = look + 0.35 * look * (1 - look) * (2 * look - 1)
        grey = (look @ LUMA)[..., None]
        return save("day", grey + (look - grey) * 1.1)
    so_far = np.zeros((high, wide, 3), np.float32)
    seen = so_far
    for name in ("amb", "city", "rose", "blue"):
        lit = light[name] * clear + air[name] * (0.8 if name in ("amb", "city") else 1.3)
        if name in ("amb", "city"):
            lit = dusk(lit)
        if name == "city":  # Neon keeps its own colours, and comes on with the rest of the city.
            lit = lit + light["neon"] * clear + air["neon"] * 0.8
        so_far = so_far + (lit + (0 if name == "amb" else bloom(lit, unit))) * GAIN[name]
        look = tone(film(so_far))
        save("dark" if name == "amb" else name, np.maximum(look - seen, 0))
        seen = np.maximum(look, seen)
    save("night", seen)


def letters():
    for path in sorted(glob.glob(os.path.join(WORK, f"{FORMAT}-{MODE}-letter-*.exr"))):
        char = os.path.basename(path).split("-letter-")[1][0]
        light, alpha = load(f"{FORMAT}-{MODE}-letter-{char}", "alpha")
        solid = np.clip(alpha, 0, 1)[..., None]
        whole = lambda x: x / np.maximum(solid, 1e-3)
        if not NIGHT:
            look = whole(light["amb"])
            save(f"letter-{char}-day", np.concatenate([film((look + bloom(look * solid, alpha.shape[0] / 256, 0.05, 0.03, 0)) * 0.86), solid], -1))
            continue
        off = whole(sum(light[k] * GAIN[k] for k in ("amb", "city", "rose")) * 0.91)
        save(f"letter-{char}-off", np.concatenate([tone(film(off)), solid], -1))
        # Its own light spills over its edge: outside the letter that is a thin layer of colour.
        high, wide = alpha.shape
        unit = high / 256
        glow = bloom(light["blue"], unit, 0.10, 0.10, 0.0) * np.array([0.3, 0.62, 1.15], np.float32)
        spill = film(glow)
        thin = spill.max(-1, keepdims=True)
        # Faded out before the picture ends.
        ends = lambda n: np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (high * 0.2), 0, 1)
        soft = lambda t: t * t * (3 - 2 * t)
        fade = (soft(ends(high))[:, None] * soft(ends(wide))[None, :])[..., None]
        thin, spill = thin * fade, spill * fade
        body = tone(film(off + whole(light["blue"]) * GAIN["blue"] * 0.91 + glow))
        full = solid + (1 - solid) * thin
        save(f"letter-{char}-lit", np.concatenate([(body * solid + spill * (1 - solid)) / np.maximum(full, 1e-4), full], -1))


{"letters": letters, "live": live, "alive": alive}.get(PART, street)()
print("graded", PART, FORMAT, MODE)
