"""Bake the gallery room lighting with Cycles and export public/room/room.glb.

Run:  blender -b -P blender/bake_room.py -- [--quick] [--half] [--samples N]
  --quick  small textures (1/2 size) and 16 samples
  --half   half-size textures (phone set)
Reads content/works.json. Web (x, y, z) = Blender (x, -z, y); glTF export is Y-up.
Exported objects: Wall_A, Wall_B, Floor, Ceiling, Bench, Strip.
Each has an emissive baked image and a black base colour.
"""
import bpy, bmesh, math, sys, json, os
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
QUICK = "--quick" in argv
HALF = "--half" in argv
SAMPLES = 16 if QUICK else 128
if "--samples" in argv:
    SAMPLES = int(argv[argv.index("--samples") + 1])
SCALE = 0.5 if (QUICK or HALF) else 1.0
POWER = float(argv[argv.index("--power") + 1]) if "--power" in argv else 1.0

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
works = json.load(open(os.path.join(ROOT, "content", "works.json"), encoding="utf-8"))["works"]
OUT = os.path.join(ROOT, "public", "room", "room.glb")
TMP = os.path.join(ROOT, "blender", ".bake")
os.makedirs(TMP, exist_ok=True)
os.makedirs(os.path.dirname(OUT), exist_ok=True)

# layout maths (docs/ARCHITECTURE.md)
N = len(works)
FULL_WALL = round(2 * math.pi * 18.0 / 4.27 - 2.5)
HANGS = N if N >= FULL_WALL else N * max(1, round(FULL_WALL / N))
UNITS = HANGS + 2.5
SPACING = 4.27
R = max(18.0, UNITS * SPACING / (2 * math.pi))
UNIT = 2 * math.pi / UNITS
H, HANG = 5.6, 1.68
SKY_R = 0.28 * R

def bpos(a, r, y):
    return Vector((math.cos(a) * r, -math.sin(a) * r, y))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for t in ("OPTIX", "CUDA"):
        prefs.compute_device_type = t
        prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == t]
        if gpus:
            for d in prefs.devices: d.use = d.type == t
            scene.cycles.device = "GPU"
            print("GPU", t, [d.name for d in gpus])
            break
except Exception as ex:
    print("GPU setup failed, using CPU:", ex)
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
scene.view_settings.view_transform = "Standard"
scene.world = bpy.data.worlds.new("W")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.02, 0.02, 0.025, 1)

def make_obj(name, verts, faces, uvs):
    """uvs: per-vertex (u, v). Normals are flipped to face `inward` later."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    uv = me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        for li in poly.loop_indices:
            uv.data[li].uv = uvs[me.loops[li].vertex_index]
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob

def orient(ob, want):
    """Flip faces so each normal points along want(centroid)."""
    me = ob.data
    for p in me.polygons:
        if p.normal.dot(want(p.center)) < 0:
            p.flip()
    me.update()
    # flip() only flips the stored normal; rebuild properly
    bm = bmesh.new(); bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    bm.normal_update()
    for f in bm.faces:
        if f.normal.dot(want(f.calc_center_median())) < 0:
            f.normal_flip()
    bm.normal_update(); bm.to_mesh(me); bm.free()

def ring_wall(name, a0, a1, y0, y1, r, seg):
    verts, uvs, faces = [], [], []
    for i in range(seg + 1):
        t = i / seg
        a = a0 + (a1 - a0) * t
        verts += [tuple(bpos(a, r, y0)), tuple(bpos(a, r, y1))]
        uvs += [(t, 0), (t, 1)]
    for i in range(seg):
        k = i * 2
        faces.append((k, k + 2, k + 3, k + 1))
    ob = make_obj(name, verts, faces, uvs)
    orient(ob, lambda c: Vector((-c.x, -c.y, 0)))
    return ob

def disc(name, r_in, r_out, z, seg=96, up=True):
    verts, uvs, faces = [], [], []
    def uv(p): return ((p[0] / R + 1) / 2, (p[1] / R + 1) / 2)
    if r_in == 0:
        verts.append((0, 0, z)); uvs.append(uv((0, 0)))
    for i in range(seg):
        a = 2 * math.pi * i / seg
        for rr in ([r_out] if r_in == 0 else [r_in, r_out]):
            p = (math.cos(a) * rr, math.sin(a) * rr, z)
            verts.append(p); uvs.append(uv(p))
    per = 1 if r_in == 0 else 2
    base = 1 if r_in == 0 else 0
    for i in range(seg):
        j = (i + 1) % seg
        if r_in == 0:
            faces.append((0, base + i, base + j))
        else:
            faces.append((i * 2, i * 2 + 1, j * 2 + 1, j * 2))
    ob = make_obj(name, verts, faces, uvs)
    orient(ob, lambda c: Vector((0, 0, 1 if up else -1)))
    return ob

wallA = ring_wall("Wall_A", 0, math.pi, 0, H, R, 192)
wallB = ring_wall("Wall_B", math.pi, 2 * math.pi, 0, H, R, 192)
floor = disc("Floor", 0, R, 0, up=True)
ceil_ = disc("Ceiling", SKY_R, R, H, up=False)
strip = ring_wall("Strip", 0, 2 * math.pi, 0.0, 0.07, R - 0.03, 384)

# bench: round, radius 1.6, height 0.45
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=64, radius1=1.6, radius2=1.6, depth=0.45)
bmesh.ops.translate(bm, vec=(0, 0, 0.225), verts=bm.verts)
me = bpy.data.meshes.new("Bench"); bm.to_mesh(me); bm.free()
bench = bpy.data.objects.new("Bench", me); scene.collection.objects.link(bench)
bpy.context.view_layer.objects.active = bench
bench.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
bpy.ops.object.mode_set(mode="OBJECT")
bench.select_set(False)

def mat_nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL": nt.nodes.remove(n)
    return m, nt, nt.nodes["Material Output"]

def principled(name, color, rough, bump=0.0, scale=60.0, spec=0.3, metallic=0.0):
    m, nt, out = mat_nodes(name)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs: bsdf.inputs["Specular IOR Level"].default_value = spec
    if bump > 0:
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = scale
        noise.inputs["Detail"].default_value = 8
        b = nt.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bump
        b.inputs["Distance"].default_value = 0.02
        nt.links.new(noise.outputs["Fac"], b.inputs["Height"])
        nt.links.new(b.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m

def fabric():
    m = principled("Fabric", (0.42, 0.36, 0.30), 0.95, bump=0.6, scale=250, spec=0.1)
    return m

def strip_mat():
    m, nt, out = mat_nodes("StripBake")
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (1.0, 0.82, 0.55, 1)
    e.inputs["Strength"].default_value = 0.7
    nt.links.new(e.outputs[0], out.inputs["Surface"])
    return m

def assign(ob, m):
    ob.data.materials.clear(); ob.data.materials.append(m)

def tile_floor():
    m, nt, out = mat_nodes("Tiles")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 1.0
    if "Specular IOR Level" in bsdf.inputs: bsdf.inputs["Specular IOR Level"].default_value = 0.0
    tc = nt.nodes.new("ShaderNodeTexCoord")
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.offset = 0.0; br.squash = 1.0
    br.inputs["Scale"].default_value = 1.0 / 0.8
    br.inputs["Brick Width"].default_value = 1.0
    br.inputs["Row Height"].default_value = 1.0
    br.inputs["Mortar Size"].default_value = 0.012
    br.inputs["Mortar Smooth"].default_value = 0.2
    br.inputs["Bias"].default_value = 0.0
    br.inputs["Color1"].default_value = (0.50, 0.485, 0.45, 1)
    br.inputs["Color2"].default_value = (0.48, 0.465, 0.43, 1)
    br.inputs["Mortar"].default_value = (0.30, 0.29, 0.27, 1)
    nt.links.new(tc.outputs["Object"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m

plaster = lambda n: principled(n, (0.93, 0.91, 0.875), 0.9)
assign(wallA, plaster("PlasterA")); assign(wallB, plaster("PlasterB"))
assign(floor, principled("Concrete", (0.024, 0.023, 0.022), 1.0, spec=0.0))
assign(ceil_, principled("Ceil", (0.96, 0.96, 0.95), 1.0, spec=0.0))
assign(bench, fabric())
assign(strip, strip_mat())

# painting occluders (never exported) so they cast shadows
occluders = []
slots = [(i + 1) * UNIT for i in range(HANGS)]
for i in range(HANGS):
    w = works[i % N]
    asp = w["w"] / w["h"]
    ph = 1.9 if asp < 1 else min(1.72, 2.15 / asp)
    pw = ph * asp
    sag = R - math.sqrt(R * R - (pw / 2) ** 2)
    th = 0.04
    rc = R - sag - 0.02 - th / 2
    a = slots[i]
    bpy.ops.mesh.primitive_cube_add(size=1)
    b = bpy.context.active_object
    b.name = "occ_%d" % i
    b.scale = (pw, th, ph)
    b.location = bpos(a, rc, HANG)
    b.rotation_euler = (0, 0, -a + math.pi / 2)
    occluders.append(b)

def _p(flag, d): return float(argv[argv.index(flag) + 1]) if flag in argv else d
SKY_P, FILL_P, SPOT_P, COVE_P = _p("--sky", 500), _p("--fill", 300), _p("--spot", 360), _p("--cove", 8.0)

def add_light(name, kind, loc, target, power, color, size=1.0, shape="DISK"):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = power * POWER
    ld.color = color
    if kind == "AREA":
        ld.shape = shape; ld.size = size
    elif kind == "SPOT":
        ld.spot_size = math.radians(38); ld.spot_blend = 0.6
        ld.shadow_soft_size = 0.04
    ob = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(ob)
    ob.location = loc
    d = Vector(target) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return ob

# skylight: cool disc just above the ceiling opening (weak)
add_light("Sky", "AREA", (0, 0, H + 0.8), (0, 0, 0), SKY_P, (0.82, 0.9, 1.0), size=SKY_R * 2)
add_light("Fill", "AREA", (0, 0, H - 0.4), (0, 0, 0), FILL_P, (1.0, 0.93, 0.82), size=R * 1.2)
SPOT_OFF = (H - 0.35 - HANG) * math.tan(math.radians(30))
for s_ in [0.0] + slots:
    add_light("Spot", "SPOT", bpos(s_, R - SPOT_OFF, 5.25), bpos(s_, R, HANG), SPOT_P, (1.0, 0.76, 0.5))
doorA = (HANGS + 1.25) * UNIT
add_light("Door", "SPOT", bpos(doorA, R - SPOT_OFF, 5.25), bpos(doorA, R, 1.5), SPOT_P, (1.0, 0.76, 0.5))

# cove: one-sided emissive ring under the ceiling, normals toward the wall (not exported)
cove = ring_wall("Cove", 0, 2 * math.pi, H - 0.35, H, R - 2.5, 384)
orient(cove, lambda c: Vector((c.x, c.y, 0)))
cm, cnt, cout = mat_nodes("CoveMat")
ce = cnt.nodes.new("ShaderNodeEmission")
ce.inputs["Color"].default_value = (1.0, 0.9, 0.78, 1); ce.inputs["Strength"].default_value = COVE_P
cnt.links.new(ce.outputs[0], cout.inputs["Surface"])
assign(cove, cm)

# bake
def bake_image(ob, w, h):
    w, h = max(64, int(w * SCALE)), max(16, int(h * SCALE))
    img = bpy.data.images.new(ob.name + "_bake", w, h, alpha=False)
    img.colorspace_settings.name = "sRGB"
    m = ob.data.materials[0]
    nt = m.node_tree
    n = nt.nodes.new("ShaderNodeTexImage"); n.image = img
    nt.nodes.active = n
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type="COMBINED", margin=4, margin_type="EXTEND",
                        pass_filter={"DIRECT", "INDIRECT", "DIFFUSE", "GLOSSY", "EMIT"})
    nt.nodes.remove(n)
    return img

SIZES = {"Wall_A": (8192, 512), "Wall_B": (8192, 512), "Floor": (2048, 2048),
         "Ceiling": (1024, 1024), "Bench": (1024, 1024), "Strip": (1024, 16)}
imgs = {}
for ob in [wallA, wallB, floor, ceil_, bench, strip]:
    imgs[ob.name] = bake_image(ob, *SIZES[ob.name])
    print("baked", ob.name, imgs[ob.name].size[:])

# lighting probes: ambient between works vs pool above each work
import numpy as np
cache = {}
for n in ("Wall_A", "Wall_B"):
    img = imgs[n]; w, h = img.size
    arr = np.empty(len(img.pixels), dtype=np.float32); img.pixels.foreach_get(arr)
    cache[n] = (arr.reshape(h, w, 4)[:, :, :3].mean(axis=2), w, h)
def sample(a, y):
    a = a % (2 * math.pi)
    n = "Wall_A" if a < math.pi else "Wall_B"
    g, w, h = cache[n]
    u = (a if a < math.pi else a - math.pi) / math.pi
    x = int(u * (w - 1)); yy = int(y / H * (h - 1)); r = max(1, int(w * 0.001))
    return float(g[max(0, yy - 4):yy + 5, max(0, x - r):x + r + 1].mean())
amb, pool = [], []
for k in range(HANGS + 1):
    a = k * UNIT
    pool.append(max(sample(a, y) for y in (2.4, 2.6, 2.8, 3.0)))
    amb.append(sample(a + UNIT / 2, 1.68))
print("PROBE R=%.3f ambient=%.3f pool_peak=%.3f ratio=%.2f" % (R, sum(amb) / len(amb), sum(pool) / len(pool), (sum(pool) / len(pool)) / (sum(amb) / len(amb))))

# verify and save
bad = []
for name, img in imgs.items():
    px = np.empty(len(img.pixels), dtype=np.float32); img.pixels.foreach_get(px)
    px = px.reshape(-1, 4)[:, :3]
    print("STAT %s size=%s mean=%.4f max=%.4f" % (name, tuple(img.size), px.mean(), px.max()))
    if px.max() <= 0.001: bad.append(name)
    img.filepath_raw = os.path.join(TMP, name + ".png"); img.file_format = "PNG"; img.save()
if bad:
    raise SystemExit("ALL-BLACK images: %s" % bad)

# final materials: emissive baked image, black base colour
for ob in [wallA, wallB, floor, ceil_, bench, strip]:
    m, nt, out = mat_nodes(ob.name)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
    bsdf.inputs["Roughness"].default_value = 1.0
    tex = nt.nodes.new("ShaderNodeTexImage"); tex.image = imgs[ob.name]
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 1.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    assign(ob, m)
    ob.data.name = ob.name

for o in bpy.context.selected_objects: o.select_set(False)
for ob in [wallA, wallB, floor, ceil_, bench, strip]: ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True,
                          export_image_format="WEBP", export_image_quality=80, export_lights=False,
                          export_cameras=False, export_apply=True)
print("EXPORTED", OUT, os.path.getsize(OUT), "bytes")
