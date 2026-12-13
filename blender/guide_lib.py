"""Scene and node-tree builders for the toon-shading course.

A step is a list of sub-steps (Sub). Each one edits the scene or the materials and records the
nodes it touched, so shots.py can replay a step one sub-step at a time and frame what changed.

The design: a white Diffuse BSDF measures the light (Shader to RGB, x pi = how directly a lamp hits).
Each lamp has its own colour channel (red, green, blue), so Separate Color gives one measurement per lamp.
Each material turns each measurement into colours with a Color Ramp: the Key's ramp gives the base
(shadow colour -> lit colour); every other lamp's ramp gives one layer (its colour, and its Alpha says how
much it covers), stacked with Mix Color. Lamps and stop positions decide shapes; stop colours decide colours.
"""
import bpy, json, math, os
from mathutils import Vector, Euler, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
GUIDE = os.path.dirname(HERE)
SR = os.path.dirname(GUIDE)
WEB = os.path.join(GUIDE, "web")
# Keep the mesh source and its destination paired. Vite copies web/public into every public build.
if os.environ.get("GUIDE_TOONRAIN") == "1":
    EXP = os.path.join(SR, "blender", "export")
    PUB = os.path.join(SR, "blender", "guide-private")
else:
    EXP = os.path.join(SR, "blender", "practice", "blender", "export")
    PUB = os.path.join(WEB, "public")

RES = (960, 1080)
# Thighs up (the model is 1.19 m tall, without a head), from the front right: the side the Unity camera looks from.
CAM = dict(pos=Vector((0.75, -1.52, 1.05)), target=Vector((0.0, -0.03, 0.85)), fov_y=30.0)
# The Unity shot (close-up, long lens), for the comparison image in step 0.
_LJ = json.load(open(os.path.join(EXP, "lights_final.json")))
_SJ = json.load(open(os.path.join(EXP, "scene.json")))
SHOT = dict(pos=Vector((-_LJ["camera"]["posU"][0], -_LJ["camera"]["posU"][2], _LJ["camera"]["posU"][1])),
            fwd=Vector((-_LJ["camera"]["fwdU"][0], -_LJ["camera"]["fwdU"][2], _LJ["camera"]["fwdU"][1])).normalized(),
            up=Vector((-_LJ["camera"]["upU"][0], -_LJ["camera"]["upU"][2], _LJ["camera"]["upU"][1])).normalized(),
            fov_y=_LJ["camera"]["fovV"], res=(_SJ["camera"]["pixelW"], _SJ["camera"]["pixelH"]))
# A second view, for the check in step 6: from the model's right, a little higher.
CAM2 = dict(pos=Vector((-1.30, -1.02, 1.30)), target=Vector((0.0, -0.03, 0.85)), fov_y=30.0)

# ------------------------------------------------------------------ the values this page uses
# Every value below is a design choice that the course explains; the web view reads them from scene.json.
# Colours are hex codes as typed into the Hex field of Blender's colour picker (sRGB, like any paint program).
# With View Transform Standard and an Emission of Strength 1, a pixel shows exactly that code.
BACKGROUND = "#33363D"
# Rotation in degrees as typed in Blender (X, Y, Z); channel = the lamp's colour from step 3 on.
# Each sun shines from where the matching Unity spot light sits, toward the chest (0, -0.05, 1.0):
# Key = Spot Light (3) in front, Edge = Spot Light (1) behind on the left, Side = Spot Light (2) on the right.
LAMPS = [
    dict(name="Key", channel=(1.0, 0.0, 0.0), rot=(83.0, 0.0, -32.0)),
    dict(name="Edge", channel=(0.0, 1.0, 0.0), rot=(87.0, 0.0, 138.0)),
    dict(name="Side", channel=(0.0, 0.0, 1.0), rot=(70.0, 0.0, -98.0)),
]
# key: the Key ramp's stop positions (shadow, band, lit); the step 2 sub-steps build it up to this.
# edge/side/rim: one layer each: at = (from, to), where its ramp goes from no cover to full cover;
# color = what it paints; cover = the Alpha of its second stop (how much it hides what is below).
# Only the Sweater gets a rim (step 5), as in ToonRain, whose skin material has its rim switched off.
MATS = {
    "Skin": dict(
        shadow="#A9577A", band="#E2475C", lit="#FAC4A6", key=(0.04, 0.12, 0.30),
        edge=dict(at=(0.25, 0.45), color="#A6E1FF", cover=0.9),
        side=dict(at=(0.0, 0.5), color="#D63BB8", cover=0.45)),
    "Sweater": dict(
        shadow="#5D5279", band="#7E6C9A", lit="#C9C9D2", key=(0.04, 0.12, 0.30),
        edge=dict(at=(0.25, 0.45), color="#B8E6FF", cover=0.9),
        side=dict(at=(0.0, 0.5), color="#9A4CC0", cover=0.45),
        rim=dict(at=(0.6, 0.85), color="#F4F0FF", cover=0.7)),
}
OUTLINE = dict(thickness=0.0015, color="#1A0F1A")
PI = math.pi  # a white surface facing a Strength-1 sun measures 1/pi; x pi makes it 1


def hexc(h):
    """A hex code, as the colour picker's Hex field reads it -> the linear RGB that Blender stores."""
    h = h.lstrip("#")
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))


def lamp_dir(rot):
    """Unit vector from a surface toward a sun with this rotation (degrees). A sun shines along its -Z."""
    return (Euler([math.radians(a) for a in rot], "XYZ").to_matrix() @ Vector((0, 0, 1))).normalized()


def cv(v):
    """Unity world (left-handed, Y up) -> Blender world (right-handed, Z up)."""
    return Vector((-v[0], -v[2], v[1]))


def to_three(v):
    """Blender (Z up) -> three.js / glTF (Y up)."""
    return [v[0], v[2], -v[1]]


# ------------------------------------------------------------------ scene
def reset():
    for coll in (bpy.data.objects, bpy.data.collections, bpy.data.materials, bpy.data.lights,
                 bpy.data.cameras, bpy.data.node_groups, bpy.data.meshes):
        for x in list(coll):
            coll.remove(x)
    for im in list(bpy.data.images):
        if im.type == "IMAGE":
            bpy.data.images.remove(im)


def build_mesh(fname, objname):
    """Weld the mesh so the outline shell (step 4) has no gaps."""
    import bmesh
    d = json.load(open(os.path.join(EXP, fname)))
    pos, tris = d["pos"], d["tris"]
    n = len(pos) // 3
    verts = [cv(pos[3 * i:3 * i + 3]) for i in range(n)]
    faces = [(tris[i], tris[i + 2], tris[i + 1]) for i in range(0, len(tris), 3)]
    me = bpy.data.meshes.new(objname)
    me.from_pydata(verts, [], faces)
    uv = d["uv"]
    if uv:
        lay = me.uv_layers.new(name="UVMap")
        lv = [0] * len(me.loops)
        me.loops.foreach_get("vertex_index", lv)
        flat = []
        for vi in lv:
            flat += (uv[2 * vi], uv[2 * vi + 1])
        lay.data.foreach_set("uv", flat)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    ob = bpy.data.objects.new(objname, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def add_sun(cfg, color=None):
    """A sun as Shift A → Light → Sun makes it: Strength 1, Angle 0.526°."""
    ld = bpy.data.lights.new(cfg["name"], "SUN")
    ld.energy = 1.0
    ld.angle = math.radians(0.526)
    ld.color = color if color is not None else cfg["channel"]
    ob = bpy.data.objects.new(cfg["name"], ld)
    bpy.context.scene.collection.objects.link(ob)
    ob.rotation_euler = [math.radians(a) for a in cfg["rot"]]
    ob.location = lamp_dir(cfg["rot"]) * 2.2 + Vector((0, 0, 0.8))  # suns ignore position; this keeps the icon in view
    return ob


def make_camera(name, cfg):
    cd = bpy.data.cameras.new(name)
    cd.sensor_fit = "VERTICAL"
    cd.angle_y = math.radians(cfg["fov_y"])
    cd.clip_start, cd.clip_end = 0.05, 200
    cam = bpy.data.objects.new(name, cd)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = cfg["pos"]
    cam.rotation_euler = (cfg["target"] - cfg["pos"]).to_track_quat("-Z", "Y").to_euler()
    return cam


def make_shot_camera():
    cd = bpy.data.cameras.new("Unity Shot")
    cd.sensor_fit = "VERTICAL"
    cd.angle_y = math.radians(SHOT["fov_y"])
    cd.clip_start, cd.clip_end = 0.05, 200
    cam = bpy.data.objects.new("Unity Shot", cd)
    bpy.context.scene.collection.objects.link(cam)
    f, up = SHOT["fwd"], SHOT["up"]
    right = f.cross(up).normalized()
    up = right.cross(f).normalized()
    cam.matrix_world = Matrix.Translation(SHOT["pos"]) @ Matrix((right, up, -f)).transposed().to_4x4()
    return cam


def base_scene():
    """Before step 0: the two meshes with Blender's default material, a camera, Blender's default world."""
    reset()
    sc = bpy.context.scene
    sc.name = "Guide"
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = RES
    sc.render.resolution_percentage = 100
    sc.eevee.taa_render_samples = 16
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "None"
    sc.render.use_compositing = False
    sc.compositing_node_group = None
    if not sc.world:
        sc.world = bpy.data.worlds.new("World")
    w = sc.world
    w.use_nodes = True
    wt = w.node_tree
    for nd in list(wt.nodes):
        wt.nodes.remove(nd)
    bg = wt.nodes.new("ShaderNodeBackground")
    bg.location = (100, 0)
    bg.inputs["Color"].default_value = (0.05, 0.05, 0.05, 1)  # Blender's default world
    wo = wt.nodes.new("ShaderNodeOutputWorld")
    wo.location = (320, 0)
    wt.links.new(bg.outputs[0], wo.inputs["Surface"])
    for scr in bpy.data.screens:
        for area in scr.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.shading.use_compositor = "DISABLED"
    body = build_mesh("mesh_Body.json", "Body")
    sweater = build_mesh("mesh_Sweater.json", "Sweater")
    for ob, nm in ((body, "Skin"), (sweater, "Sweater")):
        m = bpy.data.materials.new(nm)
        m.use_nodes = True
        ob.data.materials.append(m)
    sc.camera = make_camera("Camera", CAM)
    return body, sweater


# ------------------------------------------------------------------ node building
# Final positions of the material tree. Each sub-step adds a few nodes; shots.py frames only those.
# Internal node names only (the editor shows each node's own title, never these).
LAYOUT = {
    "Diffuse BSDF": (-920, 120), "Shader to RGB": (-720, 120), "x pi": (-530, 120), "Separate Color": (-340, 120),
    "Key Ramp": (-150, 220), "Edge Ramp": (-150, -60), "Side Ramp": (-150, -340),
    "Layer Weight": (-340, -620), "Rim Ramp": (-150, -620),
    "Edge Mix": (150, 160), "Side Mix": (350, 160), "Rim Mix": (550, 160),
    "Emission": (0, 120), "Material Output": (220, 120),  # arrange() keeps both just right of the newest node
}


def arrange(k):
    """Keep Emission and Material Output just right of the rest of the tree, as you would by hand."""
    if not k.has("Emission"):
        return
    rest = [nd for nd in k.t.nodes if nd.name not in ("Emission", "Material Output")]
    x = max((nd.location.x + nd.width for nd in rest), default=LAYOUT["Emission"][0] - 80) + 80
    k.get("Emission").location = (x, LAYOUT["Emission"][1])
    k.out().location = (x + 220, LAYOUT["Material Output"][1])


class Kit:
    """Adds named, positioned nodes to one node tree and records what changed."""

    def __init__(self, tree, name=""):
        self.t = tree.node_tree if hasattr(tree, "node_tree") else tree
        self.name = name or getattr(tree, "name", "")
        self.touched = set()

    def clear(self):
        for nd in list(self.t.nodes):
            if nd.bl_idname != "ShaderNodeOutputMaterial":
                self.t.nodes.remove(nd)
        out = self.out()
        out.name = "Material Output"
        out.location = LAYOUT["Material Output"]
        out.target = "ALL"

    def out(self):
        return next(nd for nd in self.t.nodes if nd.bl_idname == "ShaderNodeOutputMaterial")

    def get(self, name):
        return self.t.nodes[name]

    def has(self, name):
        return name in self.t.nodes

    def rm(self, name):
        if name in self.t.nodes:
            self.t.nodes.remove(self.t.nodes[name])

    def node(self, typ, name, loc=None, **props):
        self.rm(name)
        nd = self.t.nodes.new(typ)
        nd.name = name
        nd.location = loc if loc is not None else LAYOUT.get(name, (0, 0))
        for k, v in props.items():
            setattr(nd, k, v)
        self.touched.add(nd.name)
        return nd

    def link(self, a, b):
        self.t.links.new(a, b)
        self.touched.add(a.node.name)
        self.touched.add(b.node.name)

    def take(self):
        t, self.touched = self.touched, set()
        return t


# Mix node sockets by identifier: its RGBA A/B inputs share the name "A"/"B" with the float ones.
def sock(sockets, ident):
    return next(s for s in sockets if s.identifier == ident)


def mix_color(k, name, blend="MIX", a=None, b=None, fac=1.0):
    """a, b: hex codes."""
    m = k.node("ShaderNodeMix", name, data_type="RGBA", blend_type=blend)
    m.inputs[0].default_value = fac
    if a is not None:
        sock(m.inputs, "A_Color").default_value = hexc(a) + (1,)
    if b is not None:
        sock(m.inputs, "B_Color").default_value = hexc(b) + (1,)
    return m


def A(m):
    return sock(m.inputs, "A_Color")


def B(m):
    return sock(m.inputs, "B_Color")


def R(m):
    return sock(m.outputs, "Result_Color")


def set_stops(cr, stops, interpolation="EASE"):
    """cr: a Color Ramp node. stops: [(position, hex, alpha), ...] from left to right."""
    ramp = cr.color_ramp
    ramp.interpolation = interpolation
    els = ramp.elements
    while len(els) > 1:
        els.remove(els[-1])
    pos, col, alpha = stops[0]
    els[0].position, els[0].color = pos, hexc(col) + (alpha,)
    for pos, col, alpha in stops[1:]:  # each new stop lands right of the others, so nothing re-sorts
        e = els.new(pos)
        e.color = hexc(col) + (alpha,)


def layer_stops(cfg):
    """A layer's ramp: its colour everywhere; Alpha 0 at `from`, `cover` at `to`."""
    lo, hi = cfg["at"]
    return [(lo, cfg["color"], 0.0), (hi, cfg["color"], cfg["cover"])]


def top_layer(k):
    """The node whose colour output feeds the Emission (the top paint layer so far)."""
    return k.get("Emission").inputs["Color"].links[0].from_socket


class Sub:
    """One sub-step. on: 'mats' (Skin then Sweater), 'skin', 'sweater' or 'scene'.
    shot: None, ('nodes', material), ('world',), ('props', context, object, search, how)
    or 'auto' (= nodes of the first material it ran on). how: None or 'CM' (click the View Transform
    field open)."""

    def __init__(self, key, fn, on="mats", shot="auto"):
        self.key, self.fn, self.on, self.shot = key, fn, on, shot


# ================================================================== step 0: the colour you pick is the pixel
def s0_view():
    bpy.context.scene.view_settings.view_transform = "Standard"


def s0_flat(k, cfg):
    k.clear()
    e = k.node("ShaderNodeEmission", "Emission")
    e.inputs["Color"].default_value = hexc(cfg["lit"]) + (1,)
    e.inputs["Strength"].default_value = 1.0
    k.link(e.outputs["Emission"], k.out().inputs["Surface"])


# ================================================================== step 1: measure the light
WLAYOUT = {"Light Path": (-560, 80), "Mix": (-300, 40), "Background": (-60, 40), "World Output": (160, 40)}


def s1_measure(k, cfg):
    """A white matte surface, turned into a colour: the light that reaches each point."""
    d = k.node("ShaderNodeBsdfDiffuse", "Diffuse BSDF")
    d.inputs["Color"].default_value = (1, 1, 1, 1)
    s = k.node("ShaderNodeShaderToRGB", "Shader to RGB")
    k.link(d.outputs["BSDF"], s.inputs["Shader"])
    k.link(s.outputs["Color"], k.get("Emission").inputs["Color"])


def s1_sun():
    add_sun(LAMPS[0], color=(1.0, 1.0, 1.0))  # white until step 3 gives each lamp its own channel


def s1_world():
    """Black to every surface, BACKGROUND to the camera: the world's light would raise every measurement."""
    wt = bpy.context.scene.world.node_tree
    for nd in list(wt.nodes):
        wt.nodes.remove(nd)
    k = Kit(wt, "World")
    lp = k.node("ShaderNodeLightPath", "Light Path", WLAYOUT["Light Path"])
    m = mix_color(k, "Mix", a="#000000", b=BACKGROUND)
    m.location = WLAYOUT["Mix"]
    bg = k.node("ShaderNodeBackground", "Background", WLAYOUT["Background"])
    bg.inputs["Strength"].default_value = 1.0
    wo = k.node("ShaderNodeOutputWorld", "World Output", WLAYOUT["World Output"])
    k.link(lp.outputs["Is Camera Ray"], m.inputs[0])
    k.link(R(m), bg.inputs["Color"])
    k.link(bg.outputs["Background"], wo.inputs["Surface"])
    return k.take()


def s1_pi(k, cfg):
    p = k.node("ShaderNodeVectorMath", "x pi", operation="SCALE")
    p.inputs["Scale"].default_value = PI
    k.link(k.get("Shader to RGB").outputs["Color"], p.inputs[0])
    k.link(p.outputs["Vector"], k.get("Emission").inputs["Color"])


# ================================================================== step 2: two colours from one number
def key_ramp(k):
    return k.get("Key Ramp")


def s2_ramp(k, cfg):
    """A Color Ramp as Blender adds it: black at 0, white at 1, Linear. It changes nothing yet."""
    cr = k.node("ShaderNodeValToRGB", "Key Ramp")
    k.link(k.get("x pi").outputs["Vector"], cr.inputs["Fac"])
    k.link(cr.outputs["Color"], k.get("Emission").inputs["Color"])


def s2_hard(k, cfg):
    """Constant: one threshold. Below the white stop black, from it on white."""
    set_stops(key_ramp(k), [(0.0, "#000000", 1.0), (cfg["key"][1], "#FFFFFF", 1.0)], "CONSTANT")
    k.touched.add("Key Ramp")


def s2_colors(k, cfg):
    set_stops(key_ramp(k), [(0.0, cfg["shadow"], 1.0), (cfg["key"][1], cfg["lit"], 1.0)], "CONSTANT")
    k.touched.add("Key Ramp")


def s2_soft(k, cfg):
    lo, _, hi = cfg["key"]
    set_stops(key_ramp(k), [(lo, cfg["shadow"], 1.0), (hi, cfg["lit"], 1.0)], "EASE")
    k.touched.add("Key Ramp")


def s2_band(k, cfg):
    lo, mid, hi = cfg["key"]
    set_stops(key_ramp(k), [(lo, cfg["shadow"], 1.0), (mid, cfg["band"], 1.0), (hi, cfg["lit"], 1.0)], "EASE")
    k.touched.add("Key Ramp")


# ================================================================== step 3: one channel per lamp
def s3_second():
    add_sun(LAMPS[1], color=(1.0, 1.0, 1.0))  # white for now: its light lands in the Key's ramp too


def s3_separate(k, cfg):
    sp = k.node("ShaderNodeSeparateColor", "Separate Color")
    k.link(k.get("x pi").outputs["Vector"], sp.inputs["Color"])
    k.link(sp.outputs["Red"], key_ramp(k).inputs["Fac"])


def s3_channels():
    for cfg in LAMPS[:2]:
        bpy.data.objects[cfg["name"]].data.color = cfg["channel"]


def layer(k, name, value, cfg):
    """One layer on top of the others: a ramp turns `value` into its Color (what it paints) and its Alpha
    (how much it covers); Mix Color stacks that on top of what reached the Emission so far."""
    cr = k.node("ShaderNodeValToRGB", name + " Ramp")
    set_stops(cr, layer_stops(cfg))
    k.link(value, cr.inputs["Fac"])
    m = mix_color(k, name + " Mix")
    below = top_layer(k)
    k.link(cr.outputs["Alpha"], m.inputs[0])
    k.link(below, A(m))
    k.link(cr.outputs["Color"], B(m))
    k.link(R(m), k.get("Emission").inputs["Color"])


def s3_edge(k, cfg):
    layer(k, "Edge", k.get("Separate Color").outputs["Green"], cfg["edge"])


def s3_third():
    add_sun(LAMPS[2])


def s3_side(k, cfg):
    layer(k, "Side", k.get("Separate Color").outputs["Blue"], cfg["side"])


# ================================================================== step 4: outline
def outline_material():
    m = bpy.data.materials.get("Outline") or bpy.data.materials.new("Outline")
    m.use_nodes = True  # culling stays off until 4.2, so 4.1 shows the shell covering the model
    k = Kit(m, "Outline")
    k.clear()
    e = k.node("ShaderNodeEmission", "Emission")
    e.inputs["Color"].default_value = hexc(OUTLINE["color"]) + (1,)
    k.link(e.outputs["Emission"], k.out().inputs["Surface"])
    return m


def s4_material():
    outline_material()


def s4_slot():
    for nm in ("Body", "Sweater"):
        ob = bpy.data.objects[nm]
        ob.data.materials.append(bpy.data.materials["Outline"])
        ob.active_material_index = len(ob.data.materials) - 1
    bpy.context.view_layer.objects.active = bpy.data.objects["Body"]


def s4_solidify():
    for nm in ("Body", "Sweater"):
        ob = bpy.data.objects[nm]
        mod = ob.modifiers.new("Solidify", "SOLIDIFY")
        mod.thickness = OUTLINE["thickness"]  # Offset stays at its default, -1: +1 draws the same line
        mod.use_flip_normals = True  # the shell faces inward, so culling hides its near side
        mod.material_offset = 1  # shell faces use slot 0 + 1 = Outline
    bpy.context.view_layer.objects.active = bpy.data.objects["Body"]


def s4_cull():
    m = bpy.data.materials["Outline"]
    m.use_backface_culling = True  # skip the shell's near side, which faces away from the camera
    m.use_backface_culling_shadow = True  # and keep the shell out of the shadows, or it speckles the skin under it


# ================================================================== step 5: a rim that follows the camera
def s5_rim(k, cfg):
    """Layer Weight's Facing: 0 where the surface faces the camera, 1 where it turns edge-on."""
    lw = k.node("ShaderNodeLayerWeight", "Layer Weight")
    layer(k, "Rim", lw.outputs["Facing"], cfg["rim"])


# ================================================================== step 6: check from another view
def s6_camera():
    make_camera("Camera 2", CAM2)


# ================================================================== step table
S = Sub
STEPS = {
    0: [S("s0_flat", s0_flat),
        S("s0_viewtransform", s0_view, "scene", ("props", "RENDER", None, "View Transform", "CM"))],
    1: [S("s1_measure", s1_measure),
        S("s1_sun", s1_sun, "scene", ("props", "OBJECT", "Key", "Rotation", None)),
        S("s1_world", s1_world, "scene", ("world",)),
        S("s1_pi", s1_pi)],
    2: [S("s2_ramp", s2_ramp), S("s2_hard", s2_hard), S("s2_colors", s2_colors),
        S("s2_soft", s2_soft), S("s2_band", s2_band)],
    3: [S("s3_second", s3_second, "scene", ("props", "OBJECT", "Edge", "Rotation", None)),
        S("s3_separate", s3_separate),
        S("s3_channels", s3_channels, "scene", ("props", "DATA", "Key", "Color", None)),
        S("s3_edge", s3_edge),
        S("s3_third", s3_third, "scene", ("props", "OBJECT", "Side", "Rotation", None)),
        S("s3_side", s3_side)],
    4: [S("s4_material", s4_material, "scene", ("nodes", "Outline")),
        S("s4_slot", s4_slot, "scene", ("props", "MATERIAL", "Body", "", None)),
        S("s4_solidify", s4_solidify, "scene", ("props", "MODIFIER", "Body", "", None)),
        # two more views of the same modifier: its Normals and Materials panels start closed
        S("s4_flip", lambda: set(), "scene", ("props", "MODIFIER", "Body", "Flip", None)),
        S("s4_matoffset", lambda: set(), "scene", ("props", "MODIFIER", "Body", "Material Offset", None)),
        S("s4_culling", s4_cull, "scene", ("props", "MATERIAL", "Body", "Backface", None))],
    5: [S("s5_rim", s5_rim, "sweater")],
    6: [S("s6_camera", s6_camera, "scene", None)],
}
LAST = max(STEPS)


def iter_step(n):
    """Apply step n one sub-step at a time; yield (sub, touched node names on the shot target)."""
    for sub in STEPS[n]:
        touched = set()
        names = {"mats": ("Skin", "Sweater"), "skin": ("Skin",), "sweater": ("Sweater",)}.get(sub.on)
        if names:
            for nm in names:
                k = Kit(bpy.data.materials[nm], nm)
                sub.fn(k, MATS[nm])
                arrange(k)
                t = k.take()
                if nm == names[0]:
                    touched = t
        else:
            touched = sub.fn() or set()
        yield sub, touched


def run_step(n):
    for _ in iter_step(n):
        pass


def build_to(n):
    """The scene at the end of step n (n = -1: before step 0)."""
    base_scene()
    for i in range(0, n + 1):
        run_step(i)
