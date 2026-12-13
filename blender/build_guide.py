"""Build the guide's Blender files, web assets and reference renders.

  blender -b --factory-startup --python build_guide.py
Writes web/public/blend/stepN.blend, web/public/assets/character.glb, web/public/ref/*.png,
web/public/goal/blender_final.png and web/src/generated/scene.json.
GUIDE_TOONRAIN=1 builds from the Unity export into ../blender/guide-private instead of web/public.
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

# ---------------------------------------------------------------- web asset: the welded, posed mesh
if not ONLY_REF:
    G.base_scene()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND, "start.blend"))  # what step 0 starts from
    bpy.ops.object.select_all(action="DESELECT")
    for nm in ("Body", "Sweater"):
        bpy.data.objects[nm].select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ASSETS, "character.glb"), export_format="GLB",
                              use_selection=True, export_materials="NONE", export_normals=True,
                              export_texcoords=False, export_tangents=False, export_yup=True, export_morph=False,
                              export_cameras=False, export_lights=False, export_attributes=False)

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
    cam = G.make_shot_camera()
    old_res = sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage
    sc.render.resolution_x, sc.render.resolution_y = G.SHOT["res"]
    sc.render.resolution_percentage = 50
    mods = [bpy.data.objects[n].modifiers["Solidify"] for n in ("Body", "Sweater")]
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
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = old_res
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
    if step == G.LAST:  # the finished look through the Unity camera, next to Unity's own picture in step 0
        sc = bpy.context.scene
        cam = G.make_shot_camera()
        sc.eevee.taa_render_samples = 64
        res = sc.render.resolution_x, sc.render.resolution_y
        sc.render.resolution_x, sc.render.resolution_y = G.SHOT["res"]
        render("blender_final", cam=cam.name, path=os.path.join(GOAL, "blender_final.png"))
        sc.render.resolution_x, sc.render.resolution_y = res
for f in os.listdir(BLEND):
    if f.endswith(".blend1"):
        os.remove(os.path.join(BLEND, f))

# ---------------------------------------------------------------- shared numbers for the website
T = G.to_three


def cam(c):
    return dict(pos=T(c["pos"]), target=T(c["target"]), fovY=c["fov_y"], width=G.RES[0], height=G.RES[1])


S = G.SHOT
data = dict(
    camera=cam(G.CAM), camera2=cam(G.CAM2),
    shot=dict(pos=T(S["pos"]), target=T(S["pos"] + S["fwd"] * 1.6), up=T(S["up"]), fovY=S["fov_y"],
              width=S["res"][0], height=S["res"][1]),
    background=G.BACKGROUND, worldDefault=0.05,
    lamps=[dict(name=l["name"], channel=list(l["channel"]), rot=list(l["rot"]), dir=T(G.lamp_dir(l["rot"])))
           for l in G.LAMPS],
    mats=G.MATS, outline=G.OUTLINE,
    turnedKey=dict(rot=list(TURNED), dir=T(G.lamp_dir(TURNED))),
)
json.dump(data, open(os.path.join(GEN, "scene.json"), "w"), indent=1)
print("## wrote scene.json")
