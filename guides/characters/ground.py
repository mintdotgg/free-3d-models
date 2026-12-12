"""Scale one of the eight character GLBs in Blender and put its feet on the floor."""
from pathlib import Path
import math
import sys

import bpy
from mathutils import Vector


def bounds(obj):
    bpy.context.view_layer.update()
    heights = [(obj.matrix_world @ Vector(corner)).z for corner in obj.bound_box]
    return min(heights), max(heights)


def import_character(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    objects = list(bpy.context.scene.objects)
    if len(objects) != 1 or objects[0].type != "MESH" or objects[0].animation_data:
        raise ValueError("Expected one static character mesh")
    return objects[0]


if not bpy.app.background:
    raise RuntimeError("Run in a separate Blender background process")
source, destination, requested = sys.argv[sys.argv.index("--") + 1:]
src, dst = Path(source).resolve(), Path(destination).resolve()
height = float(requested)
if not math.isfinite(height) or height <= 0:
    raise ValueError("Height in meters must be positive and finite")
if not src.is_file() or src.suffix.lower() != ".glb" or dst.suffix != ".glb":
    raise ValueError("Supply an existing GLB input and a new .glb output")
if dst.exists() or dst == src:
    raise FileExistsError(dst)

model = import_character(src)
low, high = bounds(model)
model.scale *= height / (high - low)
model.location.z -= bounds(model)[0]
bpy.ops.export_scene.gltf(filepath=str(dst), export_format="GLB", export_animations=False)
bottom, top = bounds(import_character(dst))
if abs(bottom) > 0.0001 or abs(top - height) > 0.0001:
    raise ValueError(f"Unexpected bounds after export: {bottom}, {top}")
print(f"Checked {dst.name} from {bottom:.5f} m to {top:.5f} m")
