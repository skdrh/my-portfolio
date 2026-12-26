"""
What the cat climbs, and everything it does.

A clip is a list of moments: where the cat stands, which way it looks, and its
pose (cat.py). Three things make it an animal and not a picture that slides:
a paw on the ground stays where it is until it is lifted, a jump falls the way
things fall, and before every move the weight goes the other way first. Places
are in metres from you: how far down the street, how far to the side, how high.
"""
import glob
import json

import numpy as np

from kit import *  # noqa: F403

DESK = FORMAT == "desk"
SIDE = math.atan2(ACROSS.y, ACROSS.x)
G = 9.8
BIG = 1.35 if DESK else 1.25  # A grown tom.
# On a wide screen the crates stand to the right of the cabinet, on a phone to its left: where the words leave room.
WAY = 1 if DESK else -1
CABINET = (14.6, 2.55, 1.12) if DESK else (5.75, 0.02, 1.12)
CRATE = (CABINET[0] - 0.02, CABINET[1] + WAY * 0.72, 0.352 + 0.352 * 0.84)
LANDING = (CABINET[0] - 0.05, CRATE[1] + WAY * 0.80, 0.0)
SPOT = (16.4, 5.25, 0.0) if DESK else (7.0, -2.2, 0.0)  # Where it sits when it is down.
# Close to an edge, for the tail.
HOME = (CABINET[0], CABINET[1] + 0.10, CABINET[2]) if DESK else (4.915, 0.86, 3.24)
EDGE = (HOME[0], 0.62, 3.24)  # The end of the wall.


def there(far, side, z=0.0):
    p = EYE + AHEAD * far + ACROSS * side
    return Vector((p.x, p.y, z))


def perch():
    """A street cabinet with two crates next to it: high enough to feel safe, and with steps to get there."""
    far, side, _ = CABINET
    prop("utility_box_01", there(far, side), SIDE)
    prop("wooden_crate_01", there(far - 0.02, CRATE[1] + WAY * 0.03), SIDE + 0.06)
    prop("wooden_crate_01", there(far + 0.02, CRATE[1], 0.352), SIDE - 0.09, 0.84)
    if NIGHT:  # The only lamp in the street that is there for the cat.
        lamp("AREA", there(far - 1.8, side + WAY * 0.4, 5.2), "#ffe3c2", 46 if DESK else 30, 0.8, "city", (AHEAD * 1.5 + Vector((0, 0, -4.2)))[:])


# ── How it moves ─────────────────────────────────────────────────────────────

FPS = 20
ease = lambda t: t * t * (3 - 2 * t)
mix = lambda a, b, t: a + (b - a) * t


class Take:
    """One clip. Every method adds what happens next, starting from how the last one ended."""

    def __init__(self, at, turn, start, fps=FPS):
        from cat import AT, PAWS
        self.AT, self.PAWS = AT, PAWS
        self.at, self.turn, self.p, self.fps = np.array(at, float), turn, start.copy(), fps
        self.moments = []
        self.ground = self.at[2]
        self.keep()

    def keep(self):
        self.moments.append((self.at.copy(), self.turn, self.p.copy(), self.ground))

    def ahead(self, turn=None):
        """Forward for the cat, as (far, side). `turn` 0 looks to your right, a quarter turn less looks at you."""
        turn = self.turn if turn is None else turn
        return np.array([math.sin(turn), math.cos(turn)])

    def world(self, at, turn, paw):
        f = self.ahead(turn)
        left = np.array([f[1], -f[0]])
        return np.array([*(at[:2] + (f * paw[0] + left * paw[1]) * BIG), at[2] + paw[2] * BIG])

    def local(self, at, turn, spot):
        f = self.ahead(turn)
        left = np.array([f[1], -f[0]])
        d = (np.array(spot[:2]) - at[:2]) / BIG
        return np.array([d @ f, d @ left, (spot[2] - at[2]) / BIG])

    def paw(self, p, name):
        i = self.AT[name + ".x"]
        return p[i:i + 3]

    def go(self, seconds, target, lift=0.022, slip=0.0, quick=False):
        """Into another pose on the same spot. Paws that have to go somewhere else are lifted. The tail is always a bit late."""
        a, start, n = self.p.copy(), self.at.copy(), max(1, round(seconds * self.fps))
        for k in range(1, n + 1):
            t = k / n
            e = t if quick else ease(t)
            p = mix(a, target, e)
            late = ease(max(0.0, min(1.0, t * 1.0 if k == n else t * 1.15 - 0.15)))
            for name in ("tail.up", "tail.curl", "tail.side"):
                p[self.AT[name]] = mix(a[self.AT[name]], target[self.AT[name]], late)
            for i, name in enumerate(self.PAWS):
                far = np.linalg.norm(self.paw(target, name) - self.paw(a, name))
                if far > 0.02 and lift and self.paw(target, name)[2] < 0.03 and self.paw(a, name)[2] < 0.03:
                    # One after the other, the left ones first.
                    own = ease(max(0.0, min(1.0, t * 1.5 - (i % 2) * 0.5)))
                    at = mix(self.paw(a, name), self.paw(target, name), own)
                    self.paw(p, name)[:] = at + [0, 0, math.sin(own * math.pi) * min(lift, far * 0.3)]
            self.at[:2] = start[:2] + self.ahead() * slip * BIG * e
            self.p = p
            self.keep()
        return self

    def hold(self, seconds, **drift):
        for _ in range(round(seconds * self.fps)):
            self.keep()
        return self

    def walk(self, to, turn, seconds, steps=None):
        """
        To another spot, looking another way when it gets there. Left hind, left front, right hind, right front,
        each a quarter later than the last, and most of the time three of them on the ground.
        """
        from cat import STAND
        a, b, t0, t1 = self.at.copy(), np.array(to, float), self.turn, turn
        t1 = t0 + math.atan2(math.sin(t1 - t0), math.cos(t1 - t0))
        way = b[:2] - a[:2]
        far = np.linalg.norm(way)
        course = math.atan2(way[0], way[1]) if far > 0.05 else t1
        course = t0 + math.atan2(math.sin(course - t0), math.cos(course - t0))
        t1 = course + math.atan2(math.sin(t1 - course), math.cos(t1 - course))
        n = round(seconds * self.fps)
        steps = steps or max(1, round(far / BIG / 0.33))

        def body(t):
            t = max(0.0, min(1.0, t))
            s = t if far < 0.05 else ease(t) * 0.5 + t * 0.5
            if far > 0.05:  # Turn into the way, go, turn out of it.
                turn = mix(t0, course, ease(min(1, t / 0.3))) if t < 0.5 else mix(course, t1, ease(max(0, (t - 0.72) / 0.28)))
            else:
                turn = mix(t0, t1, ease(t))
            return np.array([*mix(a[:2], b[:2], s), mix(a[2], b[2], s)]), turn

        order = {"hl": 0.0, "fl": 0.25, "hr": 0.5, "fr": 0.75}
        air = 0.36  # How long a paw is off the ground, in steps. Every paw is lifted `steps` times.
        whole = steps - 1 + 0.75 + air
        first = self.p.copy()
        # Where a paw stands after it was put down for the i-th time: under the shoulder, halfway through its time on the ground.
        plants = {}
        for name in self.PAWS:
            rest = self.paw(STAND, name)
            spots = [self.world(*body((i + order[name] + (1 + air) / 2) / whole), rest) for i in range(steps - 1)]
            plants[name] = [self.world(a, t0, self.paw(first, name)), *spots, self.world(b, t1, rest)]
        for k in range(1, n + 1):
            t = k / n
            at, turn = body(t)
            p = STAND.copy()
            soft = min(1.0, t * 5, (1 - t) * 5)
            for name in self.PAWS:
                g = t * whole - order[name]
                i = max(0, min(steps - 1, math.floor(g)))
                part = max(0.0, min(1.0, (g - i) / air))
                spot = mix(plants[name][i], plants[name][i + 1], ease(part))
                up = math.sin(part * math.pi)
                spot[2] += max(up, 0) ** 0.8 * 0.030 * BIG
                if name in ("fl", "fr"):
                    p[self.AT["curl." + name]] = 0.55 * max(up, 0)
                self.paw(p, name)[:] = self.local(at, turn, spot)
            beat = t * steps * 2 * math.pi
            p[self.AT["hip.z"]] += (0.005 * math.sin(beat * 2) - 0.004) * soft
            p[self.AT["chest.z"]] += (0.004 * math.sin(beat * 2 + 1.9) - 0.006) * soft
            p[self.AT["sway"]] = 0.010 * math.sin(beat) * soft
            p[self.AT["head.z"]] += (0.004 * math.sin(beat * 2 + 0.6) - 0.018) * soft
            p[self.AT["head.x"]] += 0.012 * soft
            p[self.AT["tail.up"]] += 0.25 * soft
            p[self.AT["tail.wave"]] = 0.35 * math.sin(beat * 0.5) * soft
            # The first moments still hold on to the pose it had.
            e = ease(min(1.0, t * steps / 0.6))
            keep = [i for name, i in self.AT.items() if name[:2] not in ("fl", "fr", "hl", "hr")]
            p[keep] = mix(first[keep], p[keep], e)
            self.at, self.turn, self.p = at, turn, p
            self.keep()
        self.p = STAND.copy()
        self.moments[-1] = (self.at.copy(), self.turn, self.p.copy(), self.ground)
        return self

    def jump(self, to, wait=0.4, high=0.10):
        """Crouch, aim, push off with the hind legs, fly, take the ground with the front paws, and give in the knees."""
        from cat import CROUCH, FALL, LAND, LEAP, RISE, STAND, pose
        to = np.array(to, float)
        rise = to[2] - self.at[2]
        aim = pose(CROUCH, nod=-0.45 if rise > 0.1 else 0.55)
        self.go(0.30, aim)
        # It moves its behind a little, and looks how far it is.
        for k in range(round(wait * self.fps)):
            self.p = aim.copy()
            self.p[self.AT["sway"]] = 0.007 * math.sin(k * 1.6)
            self.p[self.AT["hip.z"]] += 0.004 * math.sin(k * 3.2)
            self.keep()
        off = RISE if rise > 0.1 else LEAP
        self.go(0.125, off, 0, slip=CROUCH[self.AT["hl.x"]] - off[self.AT["hl.x"]])
        a, b = self.at.copy(), to
        apex = max(a[2], b[2]) + high * (1.6 if rise > 0.1 else 0.6)
        up, down = math.sqrt(2 * (apex - a[2]) / G), math.sqrt(2 * (apex - b[2]) / G)
        n = max(4, round((up + down) * self.fps))
        tuck = pose(off, hl=(-0.120, 0.026, 0.055), hr=(-0.135, -0.026, 0.065), fl=(0.150, 0.026, 0.120), fr=(0.140, -0.026, 0.105), hip_z=0.215, chest_z=0.215 if rise < 0.1 else 0.245, arch=0.012, nod=0.15)
        for k in range(1, n + 1):
            t = k / n
            s = t * (up + down) - up
            at = np.array([*mix(a[:2], b[:2] - self.ahead() * 0.035 * BIG, t), apex - G * s * s / 2])
            p = mix(off, tuck, ease(min(1, t / 0.45))) if t < 0.45 else mix(tuck, FALL, ease((t - 0.45) / 0.55))
            self.at, self.p = at, p
            if t > 0.4:
                self.ground = b[2]
            self.keep()
        self.at[2] = self.ground = b[2]
        self.go(0.15, LAND, 0, slip=0.035)
        self.go(0.34, STAND)
        self.at[:2] = to[:2]
        self.moments[-1] = (self.at.copy(), self.turn, self.p.copy(), self.ground)
        return self


def clips():
    """Everything it can do. app/globals.css and components/cat.tsx decide when."""
    from cat import BOW, DOZE, LICK, LIE, SIT, STAND, WIPE, pose
    ground = SIT
    # Up there the tail hangs over the edge: on the cabinet next to it, on the wall in front of it.
    SIT, LIE, DOZE, LICK, WIPE = (pose(p, tail_hang=1.0, tail_edge=4.5, tail_side=0.20 if DESK else 0.16, tail_turn=0.2 if DESK else 1.4) for p in (SIT, LIE, DOZE, LICK, WIPE))
    q = math.pi / 2
    here = -q - (0.55 if DESK else 1.20)  # At home it sits half turned to you, and half to the street. On the wall, along the wall.
    there_ = -q - WAY * 0.50  # Down there it looks back.
    along, back = (0.0, math.pi) if WAY > 0 else (math.pi, 0.0)
    out = {}
    tail = lambda t: 0.9 * math.sin(2 * math.pi * t) ** 3 * (0.6 + 0.4 * math.cos(2 * math.pi * t))

    for name, at, turn, sits in (("home", HOME, here, SIT), ("spot", SPOT, there_, ground)):
        # Sitting: the head on its own, and the tail on its own, so that both can do what they want.
        looks = []
        for yaw in np.linspace(-1.05, 1.05, 11):
            looks.append((at, turn, pose(sits, yaw=float(yaw), roll=float(-yaw * 0.10), nod=0.06 - 0.03 * abs(float(yaw))), at[2]))
        for shut in (0.45, 0.0):
            looks.append((at, turn, pose(sits, eye=shut), at[2]))
        looks.append((at, turn, pose(sits, ear=0.45, nod=0.02), at[2]))
        looks.append((at, turn, pose(sits, nod=0.42, head_x=0.060), at[2]))
        out[name + "-look"] = (0, looks, "rest")
        out[name + "-tail"] = (12, [(at, turn, pose(sits, tail_wave=tail(k / 24)), at[2]) for k in range(24)], "tail")

    # Washing: three licks of the paw, then over the ear with it, twice.
    t = Take(HOME, here, SIT, 12)
    t.go(0.6, LICK, 0)
    for _ in range(3):
        t.go(0.17, pose(LICK, nod=0.72, head_z=0.112), 0).go(0.25, pose(LICK, nod=0.46, head_z=0.126), 0)
    for _ in range(2):
        t.go(0.33, WIPE, 0).go(0.33, pose(WIPE, fr=(0.118, -0.024, 0.285), nod=0.62, roll=0.22, yaw=-0.18), 0)
    t.go(0.25, LICK, 0).go(0.6, SIT, 0)
    out["wash"] = (12, t.moments, None)

    # Down for a nap. Awake again it comes up the way it went down.
    t = Take(HOME, here, SIT, 12).go(1.0, LIE)
    out["lie"] = (12, t.moments, None)
    t = Take(HOME, here, LIE, 12).go(0.5, pose(LIE, eye=0.45, nod=0.16)).go(0.9, DOZE)
    out["doze"] = (12, t.moments, None)
    breath = lambda k: (1 - math.cos(2 * math.pi * k / 10)) / 2
    out["sleep"] = (4, [(HOME, here, pose(DOZE, chest_z=DOZE[Take(HOME, 0, SIT).AT["chest.z"]] + 0.004 * breath(k), arch=0.022 + 0.005 * breath(k)), HOME[2]) for k in range(10)], None)

    # Up, the long stretch, and down again.
    t = Take(HOME, here, SIT, 16).go(0.6, STAND).go(0.8, BOW).hold(0.3).go(0.6, STAND).go(0.7, SIT)
    out["stretch"] = (16, t.moments, None)

    # Down into the street.
    t = Take(HOME, here, SIT).go(0.42, STAND)
    if DESK:
        t.walk(HOME, along, 0.95, 2)
    else:
        t.walk(EDGE, along, 1.0, 2)
        t.jump(CABINET, 0.6)
    t.jump(CRATE, 0.15).jump(LANDING, 0.1)
    t.walk(SPOT, there_, 2.6 if DESK else 2.1).go(0.6, ground)
    out["down"] = (FPS, t.moments, None)

    # And back.
    t = Take(SPOT, there_, ground).go(0.42, STAND).walk(LANDING, back, 2.7 if DESK else 2.2)
    t.jump(CRATE, 0.2).jump(CABINET, 0.25)
    if not DESK:
        t.jump(EDGE, 0.7)
    t.walk(HOME, here, 1.0, 2).go(0.6, SIT)
    out["up"] = (FPS, t.moments, None)
    return out


# ── The camera ───────────────────────────────────────────────────────────────

def seen(points):
    """Where points of the world are in the picture, from its top left corner, both in picture widths."""
    d = np.asarray(points) - np.array(EYE)
    far = d @ np.array(AHEAD)
    return np.stack([0.5 + d @ np.array(ACROSS) * FOCAL / far, HORIZON * HIGH / WIDE - d[:, 2] * FOCAL / far], 1)


def film(name, take):
    """
    A picture for every moment, just big enough for the cat. Everything else in the street is there, but only
    cuts holes: what stands in front of the cat hides it. `ONLY` picks clips, `EVERY` skips moments.
    """
    from cat import cat
    for ob in scene.objects:
        ob.is_holdout = True
    r = scene.render
    r.use_persistent_data = True
    wide, high = r.resolution_x, r.resolution_y
    only, every = os.environ.get("ONLY"), int(os.environ.get("EVERY", 1))
    for clip, (fps, moments, part) in clips().items():
        if only and clip not in only.split(","):
            continue
        notes = []
        for k, (at, turn, p, ground) in enumerate(moments):
            if k % every:
                continue
            place = Matrix.Translation(there(*at)) @ Matrix.Rotation(SIDE + turn, 4, "Z") @ Matrix.Scale(BIG, 4)
            made, skin = cat(place, p, only=part)
            m = np.array(place)
            box = seen(skin @ m[:3, :3].T + m[:3, 3])
            pad = 0.024 * BIG * FOCAL / at[0]
            x0, y0 = np.floor((box.min(0) - pad) * wide).astype(int)
            x1, y1 = np.ceil((box.max(0) + pad) * wide).astype(int)
            crop((x0 + 0.01) / wide, (x1 + 0.01) / wide, (high - y1 + 0.01) / high, (high - y0 + 0.01) / high)
            out = f"{name}-cat-{clip}-{k:03d}"
            if not glob.glob(os.path.join(WORK, f"{out}-*.exr")):  # Stopped halfway? Then it goes on where it was.
                take(out)
            foot = seen([there(at[0], at[1], ground)[:]])[0]
            notes.append([x0 / wide, y0 / wide, (x1 - x0) / wide, (y1 - y0) / wide, *foot, float(max(0, at[2] - ground)), BIG * FOCAL / at[0]])
            for ob in made:
                data = ob.data
                bpy.data.objects.remove(ob)
                bpy.data.batch_remove([data])
        json.dump({"fps": fps, "frames": notes}, open(os.path.join(WORK, f"{FORMAT}-cat-{clip}.json"), "w"))
        print(f"CLIP {clip}: {len(notes)}")
