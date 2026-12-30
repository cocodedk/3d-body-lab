"""What the Blender probes share: the axes of a glTF file, the one skinned character of a scene, and keying a joint."""

import bpy  # type: ignore[import-not-found]  # only exists inside Blender
from mathutils import Matrix, Quaternion  # type: ignore[import-not-found]

CLIP = "LimbPose"
FRAMES_PER_SECOND = 30
# The clip of the studio holds one pose over these frames.
CLIP_FRAMES = (0, 1)
# glTF has Y up, Blender has Z up.
FROM_BLENDER = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0)))
TO_BLENDER = FROM_BLENDER.transposed()


def begin():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = FRAMES_PER_SECOND
    bpy.context.scene.frame_start, bpy.context.scene.frame_end = CLIP_FRAMES


def show_clip():
    """Blender shows the first clip of a file; this shows the pose of the studio."""
    held = character()[0].animation_data
    held.action = bpy.data.actions[CLIP]
    held.action_slot = held.action.slots[0]


def open_glb(path):
    bpy.ops.import_scene.gltf(filepath=str(path))
    show_clip()


def character():
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    return arm, next(o for o in bpy.data.objects if o.type == "MESH" and o.parent == arm)


def measure(position="POSE", keys_off=False):
    """Every joint and every point of the skin and the hair as Blender shows them then, in the axes of the file."""
    arm, _skin = character()
    skins = [o for o in bpy.data.objects if o.type == "MESH" and o.parent == arm]
    arm.data.pose_position = position
    for skin in skins:
        for key in skin.data.shape_keys.key_blocks[1:] if skin.data.shape_keys else []:
            key.mute = keys_off
    bpy.context.view_layer.update()
    seen = [skin.evaluated_get(bpy.context.evaluated_depsgraph_get()) for skin in skins]
    joints = {}
    for b in arm.pose.bones:
        turn = (b.matrix @ b.bone.matrix_local.inverted()).to_3x3()
        w, x, y, z = (FROM_BLENDER @ turn @ TO_BLENDER).to_quaternion()
        joints[b.name] = [*(FROM_BLENDER @ (arm.matrix_world @ b.head)), x, y, z, w]
    points = [n for shown in seen for v in shown.data.vertices for n in FROM_BLENDER @ (shown.matrix_world @ v.co)]
    return {"joints": joints, "points": points}


def key_as_it_stands(bone):
    for frame in CLIP_FRAMES:
        bone.keyframe_insert("rotation_quaternion", frame=frame)


def key_turn(name, numbers):
    """Turns a joint against the one before it, as an artist does. The turn is x, y, z, w in the axes of the file."""
    x, y, z, w = numbers
    bone = character()[0].pose.bones[name]
    own = bone.bone.matrix_local.to_3x3()
    turn = own.inverted() @ TO_BLENDER @ Quaternion((w, x, y, z)).to_matrix() @ FROM_BLENDER @ own
    bone.rotation_mode = "QUATERNION"
    bone.rotation_quaternion = turn.to_quaternion()
    key_as_it_stands(bone)


def save_and_reopen(path):
    bpy.ops.wm.save_as_mainfile(filepath=str(path))
    bpy.ops.wm.open_mainfile(filepath=str(path))
