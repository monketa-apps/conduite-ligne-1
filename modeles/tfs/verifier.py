# Contrôle « comme dans le jeu », qui ne dessine que l'endroit des faces : depuis le salon, la cabine, le dehors et la fosse,
# la première face touchée doit être visible. Usage : pip install bpy ; python verifier.py tfs-eco.glb
import bpy,sys,json,struct,math,collections
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
f=sys.argv[1];b=open(f,"rb").read();n=struct.unpack("<I",b[12:16])[0];g=json.loads(b[20:20+n]);DS={m["name"] for m in g["materials"] if m.get("doubleSided")}
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f);bpy.context.scene.frame_set(1);bpy.context.view_layer.update()
vs=[];ps=[];nom=[]
for o in bpy.data.objects:
    if o.type!="MESH":continue
    m=o.data.materials[0].name
    if o.data.materials[0].name in("Vitres","Nez_vitrage"):continue
    k=len(vs);vs+=[o.matrix_world@v.co for v in o.data.vertices]
    for p in o.data.polygons:ps.append([k+i for i in p.vertices]);nom.append((o.name,m))
T=BVHTree.FromPolygons(vs,ps);N=700;G=math.pi*(3-5**.5);dirs=[V((math.cos(G*i)*math.sqrt(1-z*z),math.sin(G*i)*math.sqrt(1-z*z),z)) for i in range(N) for z in(1-(2*i+1)/N,)]
def salon(d):return .93 if d<16.1 or d>23.05 else .55
L=39.15;P=[("cabine",V((x,-d,z))) for d0 in(1.35,1.75) for d in(d0,L-d0) for x in(-.35,0,.35) for z in(1.75,2.3)]
P+=[("salon",V((x,-d/4,salon(d/4)+h))) for d in range(10,148) for x in(-.1,.3,-.3) for h in(1.0,1.65)]
P+=[("dehors",V((s*x,-d,z))) for d in range(-4,45,2) for s in(-1,1) for x,z in((2.2,1.7),(5,5.5),(2.2,.4))]+[("dehors",V((0,y,z))) for y in(5,-L-5) for z in(.4,1.7,5)]
P+=[("fosse",V((x,-d/2,z))) for d in range(1,78) for x,z in((0,-.6),(.5,-.6),(-.5,-.6))]
mal=collections.defaultdict(collections.Counter);tot=collections.Counter()
for q,p in P:
    for w in dirs:
        r=T.ray_cast(p,w,30)
        if r[0] is None:continue
        tot[q]+=1
        if r[1].dot(w)>1e-3 and nom[r[2]][1] not in DS:mal[q][nom[r[2]]]+=1
print(f,"matières double face",sorted(DS),"/",len(g["materials"]))
for q in tot:s=sum(mal[q].values());print(q,tot[q],"envers",s,"%.3f %%"%(100*s/tot[q]),mal[q].most_common(30))
sys.exit(any(sum(mal[q].values())>tot[q]/1000 for q in tot))     # échec au-delà de 0,1 %
