"""Run with Blender in background mode on a saved bedroom scene. Never save the source."""
import sys
from pathlib import Path

import bpy

if not bpy.app.background or not bpy.data.filepath or '--' not in sys.argv:
    raise RuntimeError('Use blender -b -Y source.blend -P scripts/export-bedroom.py -- output.glb')
output = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
if output.suffix.lower() != '.glb' or output.exists():
    raise ValueError('Choose a new .glb filename')

scene = bpy.context.scene
camera = scene.objects.get('Illustrasjon')
if not camera or camera.type != 'CAMERA' or camera.data.type != 'ORTHO':
    raise ValueError('Missing orthographic camera Illustrasjon')
scene.camera = camera
bpy.ops.object.select_all(action='DESELECT')
for obj in scene.objects:
    if obj.name not in bpy.context.view_layer.objects:
        continue
    if obj == camera:
        obj.hide_set(False)
        obj.select_set(True)
        continue
    if obj.type not in {'MESH', 'CURVE'} or obj.hide_render or obj.hide_viewport:
        continue
    if any(c.name.startswith('90 Original') for c in obj.users_collection):
        continue
    if obj.name == 'Dyne • Klassisk' and scene.objects.get('Dyne • Fluffy'):
        continue
    obj.hide_set(False)
    obj.select_set(True)
    if obj.type == 'CURVE':
        obj.data.bevel_resolution = min(1, obj.data.bevel_resolution)
        obj.data.resolution_u = min(5, obj.data.resolution_u)
        for spline in obj.data.splines:
            spline.resolution_u = min(5, spline.resolution_u)
        continue
    # Retain the curved silhouettes of small control cages, especially the ears.
    for mod in obj.modifiers:
        if mod.type == 'SUBSURF' and not obj.name.startswith(('Kaninøre', 'Pote', 'Trekkule')):
            count = len(obj.data.vertices)
            limit = 0 if count > 1000 and not obj.name.startswith('Dyne') else 1 if count > 80 else 2
            mod.levels = min(mod.levels, limit)
        if mod.type == 'BEVEL':
            mod.segments = min(2, mod.segments)
    if obj.name.startswith(('Dyne', 'Tøffeltå', 'Blomst.001', 'Hodegavl', 'Fotgavl', 'Håndkle', 'Vegglampeskjerm')):
        mod = obj.modifiers.new('Web', 'DECIMATE')
        mod.ratio = .36 if obj.name.startswith('Dyne') else .55

if camera not in bpy.context.selected_objects or len(bpy.context.selected_objects) < 2:
    raise RuntimeError('Check camera and mesh visibility')
result = bpy.ops.export_scene.gltf(filepath=str(output), use_selection=True,
                                   export_cameras=True, export_apply=True)
if 'FINISHED' not in result:
    raise RuntimeError('GLB export failed')
