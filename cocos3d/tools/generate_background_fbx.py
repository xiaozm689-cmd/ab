import bpy
import os

# Produce a real FBX mesh using Blender's maintained FBX exporter.
# Geometry is a front-facing rectangle after Blender's Z-up -> FBX Y-up conversion.
project = os.environ.get("GITHUB_WORKSPACE", os.getcwd())
out_dir = os.path.join(project, "cocos3d", "creator", "assets", "resources", "background")
os.makedirs(out_dir, exist_ok=True)
out_path = os.path.join(out_dir, "Background.fbx")

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

mesh = bpy.data.meshes.new("WarmWhiteBackgroundMesh")
# Face the camera along the Cocos Creator -Z viewing direction.
# The previous XZ plane was edge-on to the camera and appeared as a dark strip.
verts = [
    (-50.0, -30.0, 0.0),
    ( 50.0, -30.0, 0.0),
    ( 50.0,  30.0, 0.0),
    (-50.0,  30.0, 0.0),
]
mesh.from_pydata(verts, [], [(0, 1, 2, 3)])
mesh.update()

uv_layer = mesh.uv_layers.new(name="UVChannel_1")
uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
for loop in mesh.loops:
    uv_layer.data[loop.index].uv = uvs[loop.vertex_index]

obj = bpy.data.objects.new("WarmWhiteBackground", mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)

mat = bpy.data.materials.new("WarmWhite")
mat.diffuse_color = (0.97, 0.97, 0.97, 1.0)
mat.use_nodes = True
bsdf = mat.node_tree.nodes.get("Principled BSDF")
if bsdf:
    bsdf.inputs["Base Color"].default_value = (0.96, 0.94, 0.90, 1.0)
    bsdf.inputs["Roughness"].default_value = 1.0
obj.data.materials.append(mat)

bpy.ops.export_scene.fbx(
    filepath=out_path,
    use_selection=True,
    object_types={"MESH"},
    apply_scale_options="FBX_SCALE_ALL",
    axis_forward="-Z",
    axis_up="Y",
    mesh_smooth_type="FACE",
    use_mesh_modifiers=True,
    path_mode="AUTO",
    embed_textures=False,
    add_leaf_bones=False,
)
print("EXPORTED_BACKGROUND_FBX", out_path, os.path.getsize(out_path))


# Round-trip validation: re-import the exported FBX and verify actual mesh data.
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.fbx(filepath=out_path, use_custom_normals=True)
imported_meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
if len(imported_meshes) != 1:
    raise RuntimeError("FBX round-trip failed: expected exactly one mesh, got %d" % len(imported_meshes))
imported = imported_meshes[0]
if len(imported.data.vertices) != 4 or len(imported.data.polygons) != 1:
    raise RuntimeError("FBX round-trip failed: unexpected geometry (%d vertices, %d polygons)" % (len(imported.data.vertices), len(imported.data.polygons)))
if len(imported.data.uv_layers) < 1:
    raise RuntimeError("FBX round-trip failed: UV layer missing")
if len(imported.data.materials) < 1:
    raise RuntimeError("FBX round-trip failed: material missing")
print("FBX_ROUNDTRIP_VALIDATED", len(imported.data.vertices), "vertices", len(imported.data.polygons), "polygons", len(imported.data.uv_layers), "UV layers", len(imported.data.materials), "materials")
