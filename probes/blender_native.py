"""I05: a character made in Blender itself, from Blender's own human skeleton, that owes nothing to the studio.

Its main bones have names that say nothing, so they have to be matched by hand. It has a skin of its own and a shape key that
fills the left elbow as it bends. Run by scripts/check-native.mjs, which says how the character stands.
"""

import json
import sys
from math import cos, pi, radians, sin
from pathlib import Path

import addon_utils  # type: ignore[import-not-found]  # only exists inside Blender
import bpy  # type: ignore[import-not-found]
from mathutils import Matrix, Vector  # type: ignore[import-not-found]

sys.path.insert(0, str(Path(__file__).parent))
from bones import begin, key_as_it_stands, measure

POSE, OUT = (Path(p) for p in sys.argv[sys.argv.index("--") + 1 :])
RENAMED = ["spine.004", "spine.006"] + [f"{b}{s}" for s in (".L", ".R") for b in ("upper_arm", "forearm", "hand", "thigh", "shin", "foot")]
DOWN = Vector((0, 0, -1))
FORWARD = Vector((0, -1, 0))
LEFT = Vector((1, 0, 0))
TIP = "f_index.03.L"
ARM_OUT_DEGREES = 8.5
SPREAD = {"f_index": 0.08, "f_middle": 0.0, "f_ring": -0.08, "f_pinky": -0.16}
KEY = "Elbow filled"
KEY_METRES = 0.01
KEY_REACH_METRES = 0.08
KEY_FULL_DEGREES = 60
THICKNESS = 0.22
END_WIDTH = 0.15
PARENT_SHARE = 0.5
EYE_RADIUS = 0.012
RINGS, SIDES = 9, 12


def skeleton(longer):
    addon_utils.enable("rigify", default_set=True)
    bpy.ops.object.armature_human_metarig_add()
    arm = bpy.context.object
    arm.name = "Native"
    bpy.ops.object.mode_set(mode="EDIT")
    bones = arm.data.edit_bones
    for name, metres in longer.items():
        # A longer bone takes everything that hangs from it along.
        step = (bones[name].tail - bones[name].head).normalized() * metres
        below = bones[name].children_recursive
        bones[name].tail += step
        for bone in below:
            if not bone.use_connect:
                bone.head += step
            bone.tail += step
    bpy.ops.object.mode_set(mode="OBJECT")
    for name in RENAMED:
        arm.data.bones[name].name = named(name)
    return arm


def named(name):
    return f"part_{RENAMED.index(name):02}x" if name in RENAMED else name


def skin(arm):
    """A spindle around every bone of the body; near its head each point goes half with the bone before."""
    places, faces, weights, eyes = [], [], [], []
    for bone in arm.data.bones:
        eye = bone.name.startswith("eye")
        if not eye and (bone.name.startswith("face") or any(b.name == "face" for b in bone.parent_recursive)):
            continue
        first, along = len(places), bone.vector
        wide = EYE_RADIUS if eye else bone.length * THICKNESS
        for ring in range(RINGS):
            t = ring / (RINGS - 1)
            for side in range(SIDES):
                a = 2 * pi * side / SIDES
                off = Vector((cos(a), 0, sin(a))) * wide * (END_WIDTH + (1 - END_WIDTH) * sin(pi * t))
                places.append(bone.head_local + along * t + bone.matrix_local.to_3x3() @ off)
                parent = 0 if eye or not bone.parent else max(0.0, PARENT_SHARE - t)
                weights.append([(bone.name, 1 - parent)] + ([(bone.parent.name, parent)] if parent else []))
        for ring in range(RINGS - 1):
            for side in range(SIDES):
                a, b = first + ring * SIDES + side, first + ring * SIDES + (side + 1) % SIDES
                faces.append((a, a + SIDES, b + SIDES, b))
                eyes.append(eye)
        for cap in (range(first, first + SIDES), reversed(range(first + (RINGS - 1) * SIDES, first + RINGS * SIDES))):
            faces.append(tuple(cap))
            eyes.append(eye)
    mesh = bpy.data.meshes.new("Native skin")
    mesh.from_pydata(places, [], faces)
    for name, colour, rough in (("Clay", (0.6, 0.35, 0.25, 1), 0.7), ("Glass", (0.1, 0.2, 0.5, 1), 0.1)):
        made = bpy.data.materials.new(name)
        shader = next(n for n in made.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        shader.inputs["Base Color"].default_value = colour
        shader.inputs["Roughness"].default_value = rough
        mesh.materials.append(made)
    for polygon, eye in zip(mesh.polygons, eyes, strict=True):
        polygon.material_index = int(eye)
    body = bpy.data.objects.new("Native skin", mesh)
    bpy.context.collection.objects.link(body)
    for i, parts in enumerate(weights):
        for name, weight in parts:
            (body.vertex_groups.get(name) or body.vertex_groups.new(name=name)).add([i], weight, "REPLACE")
    body.parent = arm
    body.modifiers.new("Armature", "ARMATURE").object = arm
    return body


def fill_elbow(arm, body):
    """The character's own correction: the left elbow gets fuller the further it bends, by a driver."""
    elbow = arm.data.bones[named("forearm.L")].head_local
    body.shape_key_add(name="Basis")
    key = body.shape_key_add(name=KEY)
    for point in key.data:
        away = (point.co - elbow).length
        point.co += FORWARD * KEY_METRES * max(0.0, 1 - away / KEY_REACH_METRES)
    driver = key.driver_add("value").driver
    angle = driver.variables.new()
    angle.type = "ROTATION_DIFF"
    for target, name in zip(angle.targets, ("upper_arm.L", "forearm.L"), strict=True):
        target.id = arm
        target.bone_target = named(name)
    driver.expression = f"min(1, {angle.name} / {radians(KEY_FULL_DEGREES)})"


def turn(arm, name, by):
    """Turns a bone about its head, wherever the bones before it stand."""
    bone = arm.pose.bones[named(name)]
    bone.matrix = Matrix.Translation(bone.head) @ by.to_4x4() @ Matrix.Translation(-bone.head) @ bone.matrix
    bpy.context.view_layer.update()


def aim(arm, name, way):
    """Points a bone somewhere by the shortest way."""
    turn(arm, name, arm.pose.bones[named(name)].vector.rotation_difference(way).to_matrix())


def stand(arm, pose):
    """Upright with arms, legs and fingers straight, but for the bends asked for, in degrees."""
    for side, out in ((".L", 1), (".R", -1)):
        for part in ("upper_arm", "forearm", "thigh", "shin"):
            aim(arm, f"{part}{side}", DOWN)
        for finger, spread in SPREAD.items():
            for part in ("01", "02"):
                aim(arm, f"{finger}.{part}{side}", DOWN + FORWARD * spread)
        # First all hangs straight, then each joint bends about its own line, and last the arm swings out to the side.
        turn(arm, f"hand{side}", Matrix.Rotation(radians(pose.get(f"wrist{side}", 0)), 3, LEFT))
        turn(arm, f"hand{side}", Matrix.Rotation(radians(pose.get(f"forearm-turn{side}", 0)), 3, DOWN))
        turn(arm, f"forearm{side}", Matrix.Rotation(radians(pose.get(f"elbow{side}", 0)), 3, -LEFT))
        turn(arm, f"shin{side}", Matrix.Rotation(radians(pose.get(f"knee{side}", 0)), 3, LEFT))
        turn(arm, f"upper_arm{side}", Matrix.Rotation(radians(ARM_OUT_DEGREES * out), 3, FORWARD))
    # A finger of this skeleton bends about its own X.
    tip = arm.pose.bones[TIP]
    turn(arm, TIP, Matrix.Rotation(radians(pose.get("index", 0)), 3, tip.x_axis))
    # Neck and head share the turn, as in the studio. Divided otherwise it is not kept, and the studio says so.
    for part in ("spine.004", "spine.006"):
        turn(arm, part, Matrix.Rotation(radians(pose.get("head", 0) / 2), 3, "Z"))
    head = arm.pose.bones[named("spine.006")]
    stands = (head.matrix @ head.bone.matrix_local.inverted()).to_3x3()
    for side in (".L", ".R"):
        # To the side about the head's own upright, after up about its own line from right to left.
        yaw, up = (radians(a) for a in pose.get(f"eye{side}", (0, 0)))
        turn(arm, f"eye{side}", stands @ Matrix.Rotation(yaw, 3, "Z") @ Matrix.Rotation(-up, 3, "X") @ stands.transposed())
    for bone in arm.pose.bones:
        bone.rotation_mode = "QUATERNION"
        key_as_it_stands(bone)
    arm.animation_data.action.name = "Standing"


begin()
wanted = json.loads(POSE.read_text())
rig = skeleton(wanted.get("longer", {}))
fill_elbow(rig, skin(rig))
stand(rig, wanted)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT.with_suffix(".blend")))
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format="GLB", export_animation_mode="ACTIONS")
OUT.with_suffix(".json").write_text(json.dumps({"rest": measure("REST", keys_off=True), "key off": measure(keys_off=True), "stands": measure()}))
