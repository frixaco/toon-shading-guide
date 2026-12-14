"""Build the guide's Blender files, web assets and reference renders.

  blender -b --factory-startup --python build_guide.py
Writes web/public/blend/stepN.blend, web/public/assets/character.glb, web/public/ref/*.png,
web/public/goal/blender_final.png and web/src/generated/scene.json.
GUIDE_POPREQ=1 builds from private/v10.blend into private/guide instead of web/public.
GUIDE_ONLY_REF=1 skips assets and .blend files; GUIDE_STEPS="2,3" limits which steps are rebuilt.
"""
import bpy, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guide_lib as G

BLEND = os.path.join(G.PUB, "blend")
ASSETS = os.path.join(G.PUB, "assets")
REF = os.path.join(G.PUB, "ref")
GOAL = os.path.join(G.PUB, "goal")
GEN = os.path.join(G.WEB, "src", "generated")
for d in (BLEND, ASSETS, REF, GOAL, GEN):
    os.makedirs(d, exist_ok=True)
ONLY_REF = os.environ.get("GUIDE_ONLY_REF") == "1"
ONLY = [int(s) for s in os.environ["GUIDE_STEPS"].split(",")] if os.environ.get("GUIDE_STEPS") else None


def add_showcase(*, export=False):
    """S6 has its own topology. Keep the lesson mesh intact for steps 0–6."""
    if not G.PRIVATE:
        return
    path = os.path.join(G.GUIDE, "private", "S6.blend")
    with bpy.data.libraries.load(path) as (_, dst):
        dst.collections = ["Showcase"]
        dst.objects = ["Body"]
    collection = dst.collections[0]
    bpy.context.scene.collection.children.link(collection)
    painted = dst.objects[0]
    painted.name = "ShowcaseBody"
    bpy.context.scene.collection.objects.link(painted)
    body = bpy.data.objects["Body"]
    hair = collection.all_objects["Hair"]
    if not export:
        body.hide_render = True
        x, z = hair["look"]["key"]
        bpy.data.objects["Key"].rotation_euler = math.radians(x), 0, math.radians(z)
        return

    # Three.js draws the outline itself. Preserve the variable width around the eyes and lips.
    shell = painted.modifiers["Solidify"]
    group = painted.vertex_groups[shell.vertex_group].index
    inset = painted.data.attributes.new("_INSET", "FLOAT", "POINT")
    for v in painted.data.vertices:
        inset.data[v.index].value = 1 - next((g.weight for g in v.groups if g.group == group), 0)
    painted.modifiers.remove(shell)
    painted.data.materials.clear()
    bpy.ops.object.select_all(action="DESELECT")
    for ob in collection.all_objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = hair
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    bpy.context.object.name = "Showcase"
    painted.select_set(True)
    body.select_set(True)


# ---------------------------------------------------------------- web asset: keep Body independently selectable
if not ONLY_REF:
    G.base_scene()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND, "start.blend"))  # what step 0 starts from
    add_showcase(export=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ASSETS, "character.glb"), export_format="GLB",
                              use_selection=True, export_materials="VIEWPORT" if G.PRIVATE else "NONE",
                              export_vertex_color="NAME" if G.PRIVATE else "MATERIAL", export_vertex_color_name="Wash",
                              export_all_vertex_colors=False, export_extras=G.PRIVATE, export_normals=True,
                              export_texcoords=False, export_tangents=False, export_yup=True, export_morph=False,
                              export_cameras=False, export_lights=False, export_attributes=G.PRIVATE)

# ---------------------------------------------------------------- step files + reference renders
# Keys are sub-step keys (render right after it) or "end". Each entry: (render name, camera, key rotation).
TURNED = (83.0, 0.0, 32.0)  # step 6: the Key swung round to the model's other side
REFS = {
    0: {"end": [("s0_flat", None, None)]},
    1: {"s1_measure": [("s1_world_light", None, None)], "s1_sun": [("s1_sun", None, None)],
        "s1_world": [("s1_black", None, None)], "end": [("s1_pi", None, None)]},
    2: {"s2_hard": [("s2_hard", None, None)], "s2_colors": [("s2_colors", None, None)],
        "s2_soft": [("s2_soft", None, None)], "end": [("s2_band", None, None)]},
    3: {"s3_second": [("s3_merged", None, None)], "s3_channels": [("s3_key", None, None)],
        "s3_edge": [("s3_edge", None, None)], "end": [("s3_layers", None, None)]},
    4: {"s4_matoffset": [("s4_shell", None, None)], "end": [("s4_outline", None, None)]},
    5: {"end": [("s5_rim", None, None)]},
    6: {"end": [("s6_view2", "Camera 2", None), ("s6_turned", None, TURNED)]},
}


def render(name, cam=None, key_rot=None, path=None):
    sc = bpy.context.scene
    old_cam, key = sc.camera, bpy.data.objects.get("Key")
    old_rot = tuple(key.rotation_euler) if key else None
    if cam:
        sc.camera = bpy.data.objects[cam]
    if key_rot:
        key.rotation_euler = [math.radians(a) for a in key_rot]
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.filepath = path or os.path.join(REF, name + ".png")
    bpy.ops.render.render(write_still=True)
    print("## ref", name)
    sc.camera = old_cam
    if key_rot:
        key.rotation_euler = old_rot


def outline_cases():
    """Step 4's proofs, close up: one setting undone, in the state where the reader tries it.
    4.1 (culling not yet ticked): Flip off, Material Offset 0. 4.2: as built, and Shadow culling off."""
    sc = bpy.context.scene
    cam = G.make_camera("Detail", dict(G.CAM, fov_y=14.0, target=G.Vector((0, 0, 1.34))))
    mods = [bpy.data.objects["Body"].modifiers["Solidify"]]
    ol = bpy.data.materials["Outline"]
    for name, things, attr, undone, culled in (("s4_noflip", mods, "use_flip_normals", False, False),
                                               ("s4_nooffset", mods, "material_offset", 0, False),
                                               ("s4_ok", [], None, None, True),
                                               ("s4_noshadow", [ol], "use_backface_culling_shadow", False, True)):
        ol.use_backface_culling = ol.use_backface_culling_shadow = culled
        old = [getattr(t, attr) for t in things]
        for t in things:
            setattr(t, attr, undone)
        render(name, cam=cam.name)
        for t, v in zip(things, old):
            setattr(t, attr, v)
    ol.use_backface_culling = ol.use_backface_culling_shadow = True
    bpy.data.objects.remove(cam)


steps = ONLY or list(range(0, G.LAST + 1))
for step in steps:
    G.build_to(step - 1)
    for sub, _ in G.iter_step(step):
        for args in REFS[step].get(sub.key, []):
            render(*args)
    if not ONLY_REF:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND, f"step{step}.blend"))
        print("## saved step", step)
    for args in REFS[step]["end"]:
        render(*args)
    if step == 4:
        outline_cases()
    if step == G.LAST:
        add_showcase()
        cam = G.make_camera("Overview", G.SHOT)
        bpy.context.scene.eevee.taa_render_samples = 64
        render("blender_final", cam=cam.name, path=os.path.join(GOAL, "blender_final.png"))
for f in os.listdir(BLEND):
    if f.endswith(".blend1"):
        os.remove(os.path.join(BLEND, f))

# ---------------------------------------------------------------- shared numbers for the website
T = G.to_three


def cam(c):
    return dict(pos=T(c["pos"]), target=T(c["target"]), fovY=c["fov_y"], width=G.RES[0], height=G.RES[1])


data = dict(
    camera=cam(G.CAM), camera2=cam(G.CAM2), shot=cam(G.SHOT),
    background=G.BACKGROUND, worldDefault=0.05,
    lamps=[dict(name=l["name"], channel=list(l["channel"]), rot=list(l["rot"]), dir=T(G.lamp_dir(l["rot"])))
           for l in G.LAMPS],
    mats=G.MATS, outline=G.OUTLINE,
    turnedKey=dict(rot=list(TURNED), dir=T(G.lamp_dir(TURNED))),
)
json.dump(data, open(os.path.join(GEN, "scene.json"), "w"), indent=1)
print("## wrote scene.json")
