# python exporter.py <rame.blend> <sortie.glb>
import bpy,sys
bpy.ops.wm.open_mainfile(filepath=sys.argv[1]);bpy.context.scene.frame_set(1)
bpy.ops.export_scene.gltf(filepath=sys.argv[2],export_apply=True,export_morph_animation=False,export_image_format="AUTO",export_animation_mode="SCENE",export_anim_scene_split_object=False)
