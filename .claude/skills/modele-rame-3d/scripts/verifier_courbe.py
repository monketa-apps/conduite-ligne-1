"""python verifier_courbe.py <rame.glb|.blend> <rame.json> : plie la rame et cherche, à chaque articulation,
1) les jours vus du salon ; 2) les caisses qui se touchent ; 3) les pièces du soufflet ou de son bogie qui percent les flancs. Code 1 si défaut."""
import sys,os,collections;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from commun import *
ouvrir(sys.argv[1]);c=config(sys.argv[2]);A=c["articulations"];n=len(A);Y=c["lacet_max"];t=c.get("pente_max",1.6);W=c["demi_largeur"];sous=re.compile(c.get("dessous","_Chassis$"));dirs=sphere(5000);faux=0
bas,haut=c.get("soufflet_y",[.6,3.05]);alt=lambda y:[y if i%2 else -y for i in range(n)]
cas=[([0]*n,0),([Y]*n,0),([-Y]*n,0),(alt(Y),t),([Y]*n,-t),([0]*n,t),([0]*n,-t),([Y/2]*n,0)]
repos=None
for lac,pe in cas:
    plier(c,lac,[pe]*n);T,nom=arbre();txt=[]
    for a in A:
        w=bpy.data.objects[a["soufflet"]].matrix_world;R=w.to_3x3();z0=bpy.data.objects[a["soufflet"]]["repos"][11];P0=w@bpy.data.objects[a["soufflet"]].matrix_world.inverted()@w.translation;s=hauteur_sol(c,a["z"]);k=collections.Counter();tot=0;ou=[]
        for x in(-.66*W,0,.66*W):
            for h in(s+.3,s+1,s+1.65):
                for d in dirs:
                    r=T.ray_cast(P0+R@Vector((x,0,h-z0)),R@d,40);tot+=1
                    if r[0] is None or sous.search(nom[r[2]][0]):
                        q=min(((W-.05)*(1 if d.x>0 else -1)-x)/d.x if abs(d.x)>1e-6 else 9e9,((haut if d.z>0 else s)-h)/d.z if abs(d.z)>1e-6 else 9e9)
                        if abs(q*d.y)<.9:k["plafond" if h+q*d.z>haut-.05 else "plancher" if h+q*d.z<s+.02 else "droite" if d.x>0 else "gauche"]+=1;ou.append(tuple(round(v,2) for v in(x+q*d.x,h+q*d.z,-q*d.y)))
        j=100*sum(k.values())/tot;txt.append(f"{a['soufflet']} {j:.2f} %"+(f" {dict(k)} vers {ou[len(ou)//2]}" if j>.1 else ""));faux+=j>.1
    # contacts nouveaux entre voitures, et pièces du soufflet hors du gabarit de la voiture qu'elles longent
    par=collections.defaultdict(list)
    for o in maillages():par[groupe(o,c)].append(o)
    bv={g:arbre(lambda o,g=g:groupe(o,c)==g) for g in c["noeuds"]};touche={}
    for a in A:touche[a["soufflet"]]=len(bv[a["avant"]][0].overlap(bv[a["arriere"]][0]))
    if repos is None:repos=touche
    for a in A:
        if touche[a["soufflet"]]>repos[a["soufflet"]]:txt.append(f"CONTACT {a['avant']} / {a['arriere']}");faux+=1
        pire=(0,"")
        for g,sg in((a["avant"],-1),(a["arriere"],1)):
            M=bpy.data.objects[g].matrix_world;M0=Matrix([bpy.data.objects[g]["repos"][i:i+4] for i in(0,4,8,12)]);inv=M0@M.inverted()
            zs=[-(M0@M.inverted()@(o.matrix_world@v.co)).y for o in par[g] for v in o.data.vertices];bout=max(zs) if sg<0 else min(zs)
            for o in par[a["soufflet"]]:
                for v in o.data.vertices:
                    q=inv@(o.matrix_world@v.co)
                    if (-q.y-bout)*sg>.02 and q.z>bas-.1 and abs(q.x)-W>pire[0]:pire=(abs(q.x)-W,o.name)
        if pire[0]>.01:txt.append(f"PERCE LE FLANC {pire[1]} de {pire[0]*100:.0f} cm");faux+=1
    print("RES lacet",[round(x,1) for x in lac],"pente",pe,"|"," | ".join(txt))
print("RES","défauts : %d"%faux if faux else "aucun défaut");sys.exit(faux>0)
