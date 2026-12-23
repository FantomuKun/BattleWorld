"""Shared helpers for headless asset scripts (tested with Blender 5.2.6 LTS)."""
import bpy, bmesh, math, os
from mathutils import Matrix, Vector

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'   # 1 BU = 1 m
    bpy.context.scene.render.fps = 30

def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def hex_lin(h):
    """'#RRGGBB' (sRGB) -> linear RGBA, which is what Blender sockets/attributes expect."""
    h = h.lstrip('#')
    return tuple(srgb_to_linear(int(h[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1.0,)

def material(name, hex_color=None, vertex_color=False):
    m = bpy.data.materials.new(name)          # node tree exists already; no use_nodes in 5.x
    m.use_backface_culling = True             # -> glTF doubleSided=false
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = 1.0
    bsdf.inputs['Metallic'].default_value = 0.0
    if hex_color:
        bsdf.inputs['Base Color'].default_value = hex_lin(hex_color)
        m.diffuse_color = hex_lin(hex_color)  # Workbench 'MATERIAL' colour
    if vertex_color:
        attr = m.node_tree.nodes.new('ShaderNodeVertexColor')
        attr.layer_name = 'Col'
        m.node_tree.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
    return m

def part(bm, kind, mat_index, loc=(0,0,0), scale=(1,1,1), rot=(0,0,0), **kw):
    """Append one primitive to bm, transform baked into vertex coords."""
    M = Matrix.LocRotScale(Vector(loc), __import__('mathutils').Euler(rot), Vector(scale))
    if kind == 'ico':
        r = bmesh.ops.create_icosphere(bm, subdivisions=kw.get('sub', 2), radius=kw.get('r', 1), matrix=M)
    elif kind == 'cube':
        r = bmesh.ops.create_cube(bm, size=kw.get('size', 1), matrix=M)
    elif kind == 'cone':   # cylinder: radius1 == radius2
        r = bmesh.ops.create_cone(bm, cap_ends=True, segments=kw.get('seg', 8), radius1=kw.get('r1', 1),
                                  radius2=kw.get('r2', 0), depth=kw.get('depth', 1), matrix=M)
    verts = r['verts']
    for f in {f for v in verts for f in v.link_faces}:
        f.material_index = mat_index
        f.smooth = False
    return verts

def finish_mesh(name, bm, materials):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    for m in materials: me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def colors_to_attribute(ob, hex_by_slot, single_material):
    """Bake per-face-slot colours into one corner colour attribute + one material."""
    me = ob.data
    col = me.color_attributes.new(name='Col', type='BYTE_COLOR', domain='CORNER')
    for poly in me.polygons:
        c = hex_lin(hex_by_slot[poly.material_index])
        for li in poly.loop_indices:
            col.data[li].color = c        # .color = linear, .color_srgb = sRGB
    me.color_attributes.active_color = me.color_attributes['Col']
    me.materials.clear(); me.materials.append(single_material)
    for poly in me.polygons: poly.material_index = 0

def apply_and_ground(ob):
    """Apply loc/rot/scale into the mesh, then put the lowest vertex on Z=0.
    X/Y stay where the artist modelled them (origin = body axis, not bbox centre)."""
    ob.data.transform(ob.matrix_basis); ob.matrix_basis = Matrix.Identity(4)
    zmin = min(v.co.z for v in ob.data.vertices)
    ob.data.transform(Matrix.Translation((0, 0, -zmin)))
    ob.data.update()

def tri_count(ob):
    ob.data.calc_loop_triangles(); return len(ob.data.loop_triangles)

def export_glb(path, objects, animations=False):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects: o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=path, export_format='GLB', use_selection=True,
        export_yup=True, export_apply=False,         # export_apply=True would drop shape keys
        export_materials='EXPORT', export_vertex_color='MATERIAL',
        export_texcoords=False, export_normals=True,   # MeshToonMaterial needs normals
        export_animations=animations, export_animation_mode='ACTIONS',
        export_skins=True, export_morph=True,
        export_cameras=False, export_lights=False, export_extras=True)
