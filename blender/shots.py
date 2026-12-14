"""Capture Blender UI screenshots for the guide. Needs a real window (not -b):

  blender --factory-startup --enable-event-simulate --window-geometry 0 0 2400 1340 --python shots.py
GUIDE_SHOTS="4,5" limits the steps (default: all). Writes web/public/shots/<sub-step key>.png, then quits.
Each sub-step's Sub.shot says what to capture right after it ran (see guide_lib.Sub).
"""
import bpy, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guide_lib as G

OUT = os.path.join(G.PUB, "shots")
os.makedirs(OUT, exist_ok=True)
ONLY = os.environ.get("GUIDE_SHOTS")
CM_HEADER_FROM_TOP = int(os.environ.get("GUIDE_CM_Y", "535"))


def win():
    return bpy.context.window_manager.windows[0]


def area(kind):
    return max((a for a in win().screen.areas if a.type == kind), key=lambda a: a.width * a.height)


def main_region(a):
    return next(r for r in a.regions if r.type == "WINDOW")


def redraw():
    bpy.ops.wm.redraw_timer(type="DRAW_WIN_SWAP", iterations=1)


def shoot(a, name):
    redraw()
    with bpy.context.temp_override(window=win(), area=a, region=main_region(a)):
        bpy.ops.screen.screenshot_area(filepath=os.path.join(OUT, name + ".png"))
    print("## shot", name, a.width, a.height)


def ev(type, value, x, y):
    win().event_simulate(type, value, x=int(x), y=int(y))


def click(x, y):
    ev("MOUSEMOVE", "NOTHING", x, y)
    ev("LEFTMOUSE", "PRESS", x, y)
    ev("LEFTMOUSE", "RELEASE", x, y)


def editor(a, tree, shader_type="OBJECT"):
    """Show `tree` in area a's Shader Editor, pinned. shader_type: OBJECT (a material) or WORLD."""
    a.ui_type = "ShaderNodeTree"
    sp = a.spaces.active
    sp.shader_type = shader_type
    sp.show_region_ui = False
    sp.show_region_toolbar = False
    sp.pin = True
    sp.node_tree = tree
    return sp


def select(tree, names):
    for nd in tree.nodes:
        nd.select = nd.name in names
    if names:
        tree.nodes.active = tree.nodes[sorted(names)[0]]


def frame(a, selected):
    with bpy.context.temp_override(window=win(), area=a, region=main_region(a)):
        if selected:
            bpy.ops.node.view_selected()
            bpy.ops.view2d.zoom_out()  # leave a margin so the wires into the framed nodes show
        else:
            bpy.ops.node.view_all()


def activate(obj):
    ob = bpy.data.objects[obj]
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.view_layer.objects:
        o.select_set(o == ob)


def props(ctx, search):
    """Properties tab ctx. The tabs that exist depend on the active object, so activate() and redraw first."""
    a = area("PROPERTIES")
    sp = a.spaces.active
    sp.context = ctx
    if search:
        sp.search_filter = search
    a.tag_redraw()
    return a


def gen():
    bpy.context.preferences.view.ui_scale = 1.25
    bpy.context.preferences.view.smooth_view = 0  # no zoom animation in the shots
    big = area("VIEW_3D")
    yield 0.5
    # widen the right-hand column (Outliner + Properties) so labels are not cut off
    a = area("PROPERTIES")
    x0, ym = a.x - 1, a.y + a.height // 2
    ev("MOUSEMOVE", "NOTHING", x0, ym)
    ev("LEFTMOUSE", "PRESS", x0, ym)
    ev("MOUSEMOVE", "NOTHING", x0 - 160, ym)
    ev("LEFTMOUSE", "RELEASE", x0 - 160, ym)
    yield 0.6
    steps = [int(s) for s in ONLY.split(",")] if ONLY else list(range(0, G.LAST + 1))
    for n in steps:
        if sys.platform == "darwin":
            bpy.context.preferences.view.ui_scale = 0.8 if n in (4, 5) else 1.25
        big.ui_type = "VIEW_3D"  # a node editor left open on a deleted tree can crash Blender during the rebuild
        yield 0.2
        G.build_to(n - 1)
        yield 0.3
        for sub, touched in G.iter_step(n):
            spec = sub.shot
            if spec == "auto":
                spec = ("nodes", "Skin")
            if spec is None:
                continue
            kind = spec[0]
            if kind == "props":
                _, ctx, obj, search, how = spec
                if obj:
                    activate(obj)
                    yield 0.4
                # searching for a property opens the panel it is in, a redraw or two later
                a = props(ctx, search)
                yield 0.6
                redraw()
                yield 0.6
                if how == "CM":
                    click(a.x + 120, a.y + a.height - CM_HEADER_FROM_TOP)
                    yield 0.6
                shoot(a, sub.key)
                a.spaces.active.search_filter = ""
                continue
            if kind == "nodes":
                mat = bpy.data.materials[spec[1]]
                # The editor header shows the active object's material: make that this one.
                user = next((o for o in bpy.context.view_layer.objects if o.type == "MESH" and mat.name in o.data.materials), None)
                if user is None:  # no object uses it yet (Outline): a temporary one, removed after the shot
                    user = bpy.data.objects.new("_shot_tmp", bpy.data.meshes.new("_shot_tmp"))
                    user.data.materials.append(mat)
                    bpy.context.scene.collection.objects.link(user)
                activate(user.name)
                user.active_material_index = list(user.data.materials).index(mat)
                yield 0.2
                tree = mat.node_tree
                editor(big, tree)
            else:  # world
                tree = bpy.context.scene.world.node_tree
                editor(big, tree, "WORLD")
            select(tree, touched)
            # The final ramp spans the full height of the tree. Fit the entire chain on smaller screens.
            selected = bool(touched) and sub.key != "s5_rim"
            yield 0.3
            redraw()  # new nodes have no size until they are drawn once; framing needs it
            frame(big, selected)
            yield 0.5
            redraw()
            frame(big, selected)  # again, once every new node has been drawn and has its real size
            yield 0.8
            shoot(big, sub.key)
            select(tree, set())
            big.spaces.active.pin = False
            tmp = bpy.data.objects.get("_shot_tmp")
            if tmp:
                me = tmp.data
                bpy.data.objects.remove(tmp)
                bpy.data.meshes.remove(me)
    bpy.ops.wm.quit_blender()

g = gen()


def tick():
    try:
        return next(g)
    except StopIteration:
        return None
    except Exception:
        import traceback
        traceback.print_exc()
        bpy.ops.wm.quit_blender()
        return None


bpy.app.timers.register(tick, first_interval=2.0)
