"""python verifier_faces.py <rame.glb> <rame.json> : un moteur de jeu ne dessine que l'endroit des faces, Blender les deux.
Depuis le salon, les cabines, le dehors et la fosse, la première face touchée doit être visible. Code 1 au-delà de 0,1 % d'envers."""
import sys,json,struct,collections,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from commun import *
f,cf=sys.argv[1:3];b=open(f,"rb").read();g=json.loads(b[20:20+struct.unpack("<I",b[12:16])[0]]);double={m["name"] for m in g["materials"] if m.get("doubleSided")}
ouvrir(f);c=config(cf);L=c["longueur"];vitres=set(c.get("vitres",[]));T,nom=arbre(lambda o:o.data.materials and o.data.materials[0].name not in vitres);dirs=sphere(700)
cab=c.get("cabine",2.1);P=[("cabine",(x,hauteur_sol(c,z)+h,z)) for u in(.62,.82) for z in(cab*u,L-cab*u) for x in(-.35,0,.35) for h in(.8,1.35)]
z=cab+.4
while z<L-cab-.3:P+=[("salon",(x,hauteur_sol(c,z)+h,z)) for x in(-.1,.3,-.3) for h in(1.,1.65)];z+=.25
P+=[("dehors",(s*x,y,z)) for z in range(-4,int(L)+6,2) for s in(-1,1) for x,y in((2.2,1.7),(5,5.5),(2.2,.4))]+[("dehors",(0,y,z)) for z in(-5,L+5) for y in(.4,1.7,5)]
P+=[("fosse",(x,-.6,z/2)) for z in range(1,int(2*L)) for x in(0,.5,-.5)]
mal=collections.defaultdict(collections.Counter);tot=collections.Counter()
for q,p in P:
    for w in dirs:
        r=T.ray_cast(B(p),w,30)
        if r[0] is None:continue
        tot[q]+=1
        if r[1].dot(w)>1e-3 and nom[r[2]][1] not in double:mal[q][nom[r[2]]]+=1
for q in tot:s=sum(mal[q].values());print("RES",q,tot[q],"rayons, envers %.3f %%"%(100*s/tot[q]),mal[q].most_common(8))
sys.exit(any(sum(mal[q].values())>tot[q]/1000 for q in tot))
