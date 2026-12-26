"""
Fetches the scanned surfaces the city is made of. All of them
come from polyhaven.com and are CC0: free for anything, no credit needed.

    python scripts/city/assets.py <work>
"""
import hashlib
import json
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

WORK = sys.argv[1]
MODELS = {
    "exterior_aircon_unit": "2k", "potted_plant_01": "1k", "potted_plant_02": "1k", "modern_arm_chair_01": "1k", "utility_box_02": "1k",
    "metal_trash_can": "1k", "water_manhole_cover": "1k", "trashbag": "1k", "security_camera_01": "1k", "modular_street_seating": "1k", "industrial_wall_lamp": "1k", "power_box_01": "1k",
    "wooden_crate_01": "1k", "wooden_crate_02": "1k", "plastic_crate_01": "1k", "plastic_crate_03": "1k", "cardboard_box_01": "1k", "CoffeeCart_01": "1k", "outdoor_table_chair_set_01": "1k", "covered_car": "1k", "fire_hydrant": "1k",
    "utility_box_01": "1k", "planter_box_02": "1k", "WetFloorSign_01": "1k", "hand_truck": "1k", "korean_public_payphone_01": "1k", "standing_chalkboard_01": "1k",
    "modern_coffee_table_01": "1k", "potted_plant_04": "1k", "wall_clock": "1k", "wooden_display_shelves_01": "1k", "book_encyclopedia_set_01": "1k", "modern_ceiling_lamp_01": "1k",
}
SURFACES = ["concrete_slab_wall", "dirty_concrete", "concrete_floor_worn_001", "worn_asphalt", "oak_veneer_01", "concrete_wall_008", "worn_plaster_wall", "brick_wall_10"]
AGENT = {"User-Agent": "scene-bake/1.0"}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60).read()


def info(name):
    return json.loads(get(f"https://api.polyhaven.com/files/{name}"))


def fetch(job):
    path, url, md5 = job
    if os.path.exists(path) and hashlib.md5(open(path, "rb").read()).hexdigest() == md5:
        return 0
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for _ in range(4):
        data = get(url)
        if hashlib.md5(data).hexdigest() == md5:
            open(path, "wb").write(data)
            return len(data)
    raise SystemExit(f"bad checksum: {url}")


def model(item):
    name, size = item
    main = info(name)["gltf"][size]["gltf"]
    root = os.path.join(WORK, "models", name)
    jobs = [(os.path.join(root, f"{name}.gltf"), main["url"], main["md5"])]
    return jobs + [(os.path.join(root, *k.split("/")), v["url"], v["md5"]) for k, v in main["include"].items()]


def surface(name):
    files = info(name)
    root = os.path.join(WORK, "surfaces")
    picks = {"color": files["Diffuse"], "rough": files["Rough"], "normal": files["nor_gl"]}
    return [(os.path.join(root, f"{name}-{k}.jpg"), v["2k"]["jpg"]["url"], v["2k"]["jpg"]["md5"]) for k, v in picks.items()]


with ThreadPoolExecutor(12) as pool:
    jobs = [j for part in pool.map(model, MODELS.items()) for j in part] + [j for part in pool.map(surface, SURFACES) for j in part]
    got = sum(pool.map(fetch, jobs))
    sizes = json.loads(get("https://api.polyhaven.com/assets?t=textures"))
json.dump({n: sizes[n]["dimensions"][0] / 1000 for n in SURFACES}, open(os.path.join(WORK, "surfaces", "sizes.json"), "w"))
print(f"{len(jobs)} files, {got / 1e6:.0f} MB fetched")
