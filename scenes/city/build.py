"""Run in Blender background mode with an input GLB directory after --."""
from pathlib import Path
import sys

import bpy
from mathutils import Vector

source = Path(sys.argv[sys.argv.index("--") + 1])
out = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
materials = {}


def box(name, center, size, rgb):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    obj = bpy.context.object
    obj.name = name
    obj.scale = size
    if rgb not in materials:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.diffuse_color = (*rgb, 1)
        mat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (*rgb, 1)
        materials[rgb] = mat
    obj.data.materials.append(materials[rgb])


def place(name, span, locations):
    path = source / f"low-poly-{name}.glb"
    bpy.ops.import_scene.gltf(filepath=str(path))
    original, = bpy.context.selected_objects
    assert original.type == 'MESH'
    corners = [Vector(c) for c in original.bound_box]
    origin = sum(corners, Vector()) / 8
    origin.z = min(c.z for c in corners)
    scale = span / max(original.dimensions)
    for i, (x, y, z, yaw) in enumerate(locations):
        obj = original if i == 0 else original.copy()
        if i:
            scene.collection.objects.link(obj)
        obj.name = name + '-' + str(i + 1)
        obj.scale = (scale,) * 3
        obj.rotation_mode = "XYZ"
        obj.rotation_euler = (0, 0, yaw)
        obj.location = Vector((x, y, z)) - obj.rotation_euler.to_matrix() @ (origin * scale)


box("Asphalt", (0, 0, -.25), (32, 23, .5), (.058, .08, .11))
box("Pavement", (0, 4, .1), (32, 15, .2), (.46, .5, .54))
box("Curb", (0, -3.42, .14), (32, .16, .28), (.8, .78, .68))
for x in range(-14, 15, 4):
    if x == 10:
        continue
    box("Lane", (x, -7.5, .009), (2, .12, .018), (1, .8, .32))
for i in range(10):
    box("Crosswalk", (11, -4.05 - .76*i, .012), (2.4, .42, .024), (.95, .95, .9))

place("apartment-building", 14, [(-8, 5.9, .2, 0)])
place("office-building", 16, [(5, 5.7, .2, 0)])
place("city-bus", 7.5, [(-6, -5.5, 0, 1.5708)])
place("taxi", 4.3, [(3, -9.5, 0, -1.5708)])
place("motorcycle", 2, [(5, -5.5, 0, 1.5708)])
place("street-lamp", 3.7, [(x, -2.5, .2, 0) for x in (-14, -1, 14)])
place("tree", 4.6, [(x, .1, .2, 0) for x in (-14, -1.7, 13)])
place("fire-hydrant", .86, [(2, -2.5, .2, 0)])
place("traffic-light", 3.2, [(9, -2.5, .2, 0)])
bpy.ops.export_scene.gltf(filepath=str(out / 'city.glb'), export_format='GLB',
                          export_animations=False, export_image_format='AUTO')

# Render the delivered file to catch any export differences.
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(out / "city.glb"))
assert len(scene.objects) == 33
assert all(obj.type == "MESH" for obj in scene.objects)
bpy.context.view_layer.update()
for name, length in (("city-bus", 7.5), ("taxi", 4.3), ("motorcycle", 2)):
    obj = bpy.data.objects[name + "-1"]
    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    xs = [v.x for v in corners]
    assert abs(max(xs) - min(xs) - length) < .01
    assert abs(min(v.z for v in corners)) < .01

scene.world = bpy.data.worlds.new("Sky")
scene.world.color = (.72, .81, 1)
bpy.ops.object.light_add(type='SUN', rotation=(.55, -.42, -.55))
bpy.context.object.data.energy = 2.8
bpy.context.object.data.angle = .14
bpy.ops.object.camera_add(location=(28, -49, 32))
scene.camera = bpy.context.object
scene.camera.rotation_euler = (Vector((0, 0, 5)) - scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
scene.camera.data.type = 'ORTHO'
scene.camera.data.ortho_scale = 43
scene.render.engine = 'CYCLES'
scene.cycles.samples = 5
scene.cycles.max_bounces = 2
scene.render.resolution_x = 960
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.filepath = str(out / "city.png")
bpy.ops.render.render(write_still=True)
