"""blender --background FILE.blend --python-exit-code 1 --python render_preview.py -- OUT_PREFIX
Writes OUT_PREFIX_{game,front,side,top}.png (Cycles CPU)."""
import bpy, sys, math, time
from mathutils import Vector

prefix = sys.argv[sys.argv.index('--') + 1]
sc = bpy.context.scene
meshes = [o for o in sc.collection.all_objects if o.type == 'MESH']
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo, hi = Vector(map(min, zip(*pts))), Vector(map(max, zip(*pts)))
center, size = (lo + hi) / 2, max(hi - lo)

cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = size * 1.6
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.5
so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
so.rotation_euler = (math.radians(40), math.radians(-25), 0)
sc.world = bpy.data.worlds.new('w')
bg = sc.world.node_tree.nodes['Background']
bg.inputs['Color'].default_value = (0.8, 0.8, 0.85, 1); bg.inputs['Strength'].default_value = 0.6

sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = 16; sc.cycles.use_denoising = False
sc.view_settings.view_transform = 'Standard'          # default AgX shifts palette colours
sc.render.resolution_x = sc.render.resolution_y = 512

VIEWS = {'game': (0, -0.259, 0.966), 'front': (0, -1, 0), 'side': (1, 0, 0), 'top': (0, -0.001, 1)}
t = time.time()
for name, d in VIEWS.items():
    d = Vector(d).normalized()
    co.location = center + d * 10
    co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{prefix}_{name}.png'
    bpy.ops.render.render(write_still=True)
print(f'OK rendered {len(VIEWS)} views in {time.time() - t:.2f}s')
