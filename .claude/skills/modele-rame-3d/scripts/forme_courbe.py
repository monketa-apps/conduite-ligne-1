"""python forme_courbe.py <rame.blend> <rame.json> <sortie.blend> : donne au soufflet, à son sol et à son plafond la forme « Courbe ».
Dans le jeu : morphTargetInfluences[0] = lacet / lacet_forme, de -1 à 1. À lancer EN DERNIER : joindre ou trianguler ensuite efface la forme."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from commun import *;import bmesh
ouvrir(sys.argv[1]);c=config(sys.argv[2]);souple=re.compile(c.get("souples",r"_(Soufflet|Sol|Salon_creme)$"));fait=[]
for a in c["articulations"]:
    P=Vector((0,-a["z"],0));l=[o for o in maillages() if groupe(o,c)==a["soufflet"] and souple.search(o.name)]
    demi=max(abs((o.matrix_world@v.co-P).y) for o in l for v in o.data.vertices)
    for o in l:
        if o.data.users>1:o.data=o.data.copy()
        if o.data.shape_keys:o.shape_key_clear()
        w=o.matrix_world;inv=w.inverted();b=bmesh.new();b.from_mesh(o.data)
        if len(b.verts)<60:      # plaque simple : on la recoupe pour que son bord plie comme le soufflet
            for y in(-demi/2,0,demi/2):bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=inv@(P+Vector((0,y,0))),plane_no=inv.to_3x3()@Vector((0,1,0)))
        b.to_mesh(o.data);b.free();o.shape_key_add(name="Basis");k=o.shape_key_add(name="Courbe");k.slider_min=-1
        for v,q in zip(o.data.vertices,k.data):
            p=w@v.co-P;s=math.sin(math.radians(c.get("lacet_forme",24)/2)*max(-1,min(1,p.y/demi)));q.co=inv@(Vector((p.x-p.y*s,p.y+p.x*s,p.z))+P)   # sans terme pair : symétrique à gauche et à droite
        k.value=0;fait.append(o.name)
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(sys.argv[3]),compress=True);print("RES forme Courbe :",fait)
