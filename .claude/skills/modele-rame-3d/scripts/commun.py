"""Outils partagés. Repère des fichiers rame.json : celui du glTF (x en travers, y vers le haut, z vers l'arrière, avant à z = 0, mètres).
Dans Blender : (x, y, z) glTF devient (x, -z, y)."""
import bpy,json,math,re
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
B=lambda p:Vector((p[0],-p[2],p[1]))          # glTF -> Blender
def ouvrir(f):
    if f.endswith(".blend"):bpy.ops.wm.open_mainfile(filepath=f)
    else:bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f)
    bpy.context.scene.frame_set(1);bpy.context.view_layer.update()
    for k in bpy.data.shape_keys:
        for c in k.key_blocks[1:]:c.slider_min=-1      # l'import glTF borne à 0 : les courbes dans l'autre sens seraient ignorées
def maillages():return [o for o in bpy.data.objects if o.type=="MESH"]
def config(f):
    c=json.load(open(f));n=[c["articulations"][0]["avant"]]+[x for a in c["articulations"] for x in(a["soufflet"],a["arriere"])]
    c["noeuds"]=n;manque=[x for x in n if x not in bpy.data.objects];assert not manque,f"nœuds absents du modèle : {manque}";return c
def groupe(o,c):
    while o and o.name not in c["noeuds"]:o=o.parent
    return o.name if o else None
def _tour(p,lacet,pente):return Matrix.Translation(p)@Matrix.Rotation(math.radians(lacet),4,"Z")@Matrix.Rotation(math.radians(pente),4,"X")@Matrix.Translation(-p)
def plier(c,lacets,pentes=None):
    """Plie la rame. lacet = rotation (glTF, autour de y) de la voiture de devant moins celle de derrière, en degrés, une valeur par articulation."""
    pentes=pentes or [0]*len(lacets);D=bpy.data.objects
    for n in c["noeuds"]:
        if "repos" not in D[n]:D[n]["repos"]=[x for l in D[n].matrix_world for x in l]
    repos=lambda n:Matrix([D[n]["repos"][i:i+4] for i in(0,4,8,12)])
    T=Matrix.Identity(4);pose={c["noeuds"][0]:T}
    for a,y,t in zip(c["articulations"],lacets,pentes):
        P=Vector((0,-a["z"],0));pose[a["soufflet"]]=T@_tour(P,-y/2,-t/2);T=T@_tour(P,-y,-t);pose[a["arriere"]]=T
    for n in c["noeuds"]:D[n].matrix_world=pose[n]@repos(n)
    for a,y in zip(c["articulations"],lacets):
        for o in maillages():
            k=o.data.shape_keys
            if k and "Courbe" in k.key_blocks and groupe(o,c)==a["soufflet"]:k.key_blocks["Courbe"].value=max(-1,min(1,y/c.get("lacet_forme",24)))
    bpy.context.view_layer.update()
def geometrie(filtre=lambda o:True):
    """Sommets (monde, formes appliquées), faces et (objet, matière) par face."""
    dg=bpy.context.evaluated_depsgraph_get();vs=[];ps=[];nom=[]
    for o in maillages():
        if not filtre(o):continue
        e=o.evaluated_get(dg);m=e.to_mesh();k=len(vs);vs+=[o.matrix_world@v.co for v in m.vertices]
        for p in m.polygons:ps.append([k+i for i in p.vertices]);nom.append((o.name,m.materials[p.material_index].name if m.materials and m.materials[p.material_index] else ""))
        e.to_mesh_clear()
    return vs,ps,nom
def arbre(filtre=lambda o:True):vs,ps,nom=geometrie(filtre);return BVHTree.FromPolygons(vs,ps),nom
def sphere(n):
    g=math.pi*(3-5**.5);return [Vector((math.cos(g*i)*math.sqrt(1-z*z),math.sin(g*i)*math.sqrt(1-z*z),z)) for i in range(n) for z in(1-(2*i+1)/n,)]
def hauteur_sol(c,z):return next((h for a,b,h in c["sol"] if a<=z<b),c["sol"][-1][2])
