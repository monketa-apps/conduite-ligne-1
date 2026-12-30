import bpy,sys,math
from mathutils import Vector as V
from mathutils.geometry import delaunay_2d_cdt
from shapely.geometry import Polygon,Point,box
from shapely.ops import unary_union
from PIL import Image,ImageDraw,ImageFont
S=sys.argv[1];LONG=39.15;PROF=2.088
bpy.ops.wm.open_mainfile(filepath=S+"/rame-tfs.blend")
D=bpy.data
# ---- matières ----
def mat(nom,hexa,rug=.35,alpha=1,emi=0,metal=0):
    m=D.materials.get(nom) or D.materials.new(nom);m.use_nodes=True;b=next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    c=[((v/255)/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4) for v in bytes.fromhex(hexa)]+[1]
    b.inputs["Base Color"].default_value=c;b.inputs["Roughness"].default_value=rug;b.inputs["Metallic"].default_value=metal;b.inputs["Alpha"].default_value=alpha;m.diffuse_color=c[:3]+[alpha]
    if emi:b.inputs["Emission Color"].default_value=c;b.inputs["Emission Strength"].default_value=emi
    if alpha<1:m.surface_render_method="BLENDED"
    return m
M={"blanc":mat("Nez_blanc","f4f5f2"),"vert":mat("Nez_vert","3aa535"),"noir":mat("Nez_noir","1b1e22",.4),"joint":mat("Nez_joint","0c0d0f",.6),"verre":mat("Nez_vitrage","16222b",.05,.55),
"gris":mat("Nez_gris","3b3f45",.55),"chrome":mat("Phare_reflecteur","c9d0d4",.2,1,0,.8),"phare":mat("Phares","fffbe8",.2,1,.35),"eteint":mat("Phare_eteint","dfe6ea",.1),
"orange":mat("Clignotants","f29a1d",.25),"rougefeu":mat("Feux_arriere","ff3b2f",.25,1,1),"rouge":mat("Feu_rouge_eteint","a8232a",.25),"cata":mat("Catadioptre","5a1418",.3),"texte":mat("Nez_numero","14171b",.6),
"int":mat("Cabine_interieur","4a4f57",.8),"siege":mat("Cabine_siege","23262b",.8),"miroir":mat("Retro_miroir","2b3d4c",.05,1,0,.6),"coque":mat("Retro_boitier","f4f5f2"),"bras":mat("Retro_bras","dfe2df")}
# ---- accumulateur : une pièce par nom, sommets en (x droite, d recul depuis la pointe, z) ----
P={}
def piece(nom,m):return P.setdefault(nom,{"m":m,"v":[],"f":[],"uv":None,"lisse":30})
def ajoute(nom,m,vs,fs):
    p=piece(nom,m);n=len(p["v"]);p["v"]+=[tuple(v) for v in vs];p["f"]+=[tuple(n+i for i in f) for f in fs]
# ---- peau de la cabine : s = abscisse le long de la caisse (0 au centre), z = hauteur ----
A,B,C=(.57,0),(.80,.42),(1.2,1.97)
recul=lambda z:.07+.17*min(1,max(0,(z-1.02)/2.08))
LA=A[0];LB=LA+math.dist(A,B);LC=LB+math.dist(B,C);LF=LC+PROF-C[1]
def plan(s,z):
    r=recul(z);pts=[(0,r),(A[0],A[1]+r),(B[0],B[1]+r),C,(1.2,PROF)];S_=[0,LA,LB,LC,LF]
    lin=lambda q:next(((pts[i][0]+(pts[i+1][0]-pts[i][0])*u,pts[i][1]+(pts[i+1][1]-pts[i][1])*u) for i in range(4) if q<=S_[i+1]+1e-9 for u in [(q-S_[i])/(S_[i+1]-S_[i])]),pts[-1])
    a=abs(s);x,d=None,None
    for c,r2 in((LA,.05),(LB,.09)):
        if abs(a-c)<r2:
            t=(a-c+r2)/(2*r2);p,q,w=lin(c-r2),lin(c),lin(c+r2);x,d=[(1-t)**2*p[i]+2*t*(1-t)*q[i]+t*t*w[i] for i in(0,1)]
    if x is None:x,d=lin(a)
    return math.copysign(x,s) if s else 0.,d
def peau(s,z,off=0):
    x,d=plan(s,z)
    if off:
        a,b=plan(s-.004,z),plan(s+.004,z);tx,td=b[0]-a[0],b[1]-a[1];l=math.hypot(tx,td);x+=-td/l*-off;d+=-tx/l*off
    return x,d,z
Z0,Z1=1.02,3.07
def arr(p,r):return p.buffer(-r,join_style=2).buffer(r,quad_segs=3) if r else p
def miroir(p):return Polygon([(-x,y) for x,y in p.exterior.coords][::-1])
def courbe(p0,p1,p2,n=6):return [((1-t)**2*p0[0]+2*t*(1-t)*p1[0]+t*t*p2[0],(1-t)**2*p0[1]+2*t*(1-t)*p1[1]+t*t*p2[1]) for t in[i/n for i in range(n+1)]]
SG=1.16;SD=2.08;VB,VH=1.60,2.76       # vitre latérale (joint compris)
bandeau=Polygon([(0,3.045),(.80,3.045)]+courbe((.90,3.045),(LB+.01,3.045),(LB+.01,2.9),4)+[(LB+.01,VB)]+courbe((LB+.01,1.60),(LB+.01,1.27),(.66,1.24),7)+[(0,1.24)])
bandeau=unary_union([bandeau,miroir(bandeau)])
vitre=lambda s0,s1,z0,z1,r:arr(box(s0,z0,s1,z1),r)
lat=vitre(SG,SD,VB,VH,.09);latg=vitre(SG+.05,SD-.05,VB+.05,VH-.05,.06)
liaison=box(LB,VB,SG+.12,VH)
vhaut=Polygon([(LB-.02,VH-.02),(LB-.02,3.05)]+courbe((LB+.02,3.045),(1.72,3.0),(SD-.02,VH-.02),7))
vbas=Polygon([(LB-.02,VB+.02),(LB-.02,1.24),(LB+.02,1.245)]+courbe((LB+.02,1.245),(SD-.12,1.36),(SD+.02,VB),7))
avant=vitre(-.525,.525,1.42,2.985,.03);coin=Polygon([(.615,1.43),(.86,1.45)]+courbe((.86,1.45),(LB-.045,1.47),(LB-.045,1.66),4)+[(LB-.045,2.88)]+courbe((LB-.045,2.88),(LB-.045,2.985),(.90,2.985),4)+[(.615,2.985)])
trappe=box(1.80,1.075,1.95,1.32)
d2=lambda p:[p,miroir(p)]
# du dessus vers le dessous : (nom, matière, formes, relief)
COUCHES=[("Vitrage","verre",[avant,*d2(coin),*d2(latg)],-.012),("Joint_vitre","joint",d2(lat),0.),("Bandeau_noir","noir",[bandeau,*d2(liaison)],0.),("Vert","vert",[*d2(vhaut),*d2(vbas)],.0),("Trappe","blanc",d2(trappe),.007),("Trappe_joint","joint",d2(trappe.buffer(.011,join_style=2)),.001)]
faces=[(n,m,unary_union(f),o) for n,m,f,o in COUCHES]
fond=("Caisse","blanc",None,0.)
trait=set()
coupes=[LA-.05,LA-.025,LA,LA+.025,LA+.05,LB-.09,LB-.045,LB,LB+.045,LB+.09,LC];coupes=sorted([-c for c in coupes]+coupes+[-LF,LF])
pts=[];ed=[]
def ligne(l,ferme):
    n=len(pts);pts.extend(V(p) for p in l);k=len(l);ed.extend((n+i,n+(i+1)%k) for i in range(k if ferme else k-1))
ligne([(-LF,Z0),(LF,Z0),(LF,Z1),(-LF,Z1)],True)
for c in coupes[1:-1]:ligne([(c,Z0),(c,Z1)],False)
for z in(1.6,2.5):ligne([(-LF,z),(LF,z)],False)
for _,_,f,_ in faces:
    for g in getattr(f,"geoms",[f]):
        ligne(list(g.exterior.coords)[:-1],True)
        for h in g.interiors:ligne(list(h.coords)[:-1],True)
vs,_,fs,*_=delaunay_2d_cdt(pts,ed,[],0,1e-5)
def zone(p):
    q=Point(p)
    for i,(n,m,f,o) in enumerate(faces):
        if f.contains(q):return i
    return -1
aret={};parz={}
for f in fs:
    c=sum((vs[i] for i in f),V((0,0)))/3
    if abs(sum((vs[f[i]].cross(vs[f[(i+1)%3]])) for i in range(3)))<1e-8:continue
    k=zone(c);parz.setdefault(k,[]).append(f)
    for i in range(3):aret.setdefault(frozenset((f[i],f[(i+1)%3])),[]).append((k,f[i],f[(i+1)%3]))
info=lambda k:fond if k<0 else faces[k]
for k,l in parz.items():
    n,m,_,o=info(k);idx={};v=[];ff=[]
    for f in l:
        ff.append([idx.setdefault(i,len(idx)) for i in f])
    for i in idx:v.append(peau(vs[i][0],vs[i][1],o))
    ajoute(n,m,v,ff)
for e,l in aret.items():      # tranches entre deux reliefs différents
    if len(l)==2 and l[0][0]!=l[1][0]:
        a,b=sorted(l,key=lambda t:-info(t[0])[3]);oa,ob=info(a[0])[3],info(b[0])[3]
        if oa-ob>1e-6:
            n,m=info(a[0])[:2]
            if n=="Caisse" or a[0]>=0:ajoute(n,m,[peau(*vs[a[1]],oa),peau(*vs[a[1]],ob),peau(*vs[a[2]],ob),peau(*vs[a[2]],oa)],[(0,1,2,3)])
# ---- toit : anneaux qui se referment ----
ss=coupes;an=[]
for z,i in((3.07,0),(3.09,-.012),(3.14,-.008),(3.20,.05),(3.25,.14),(3.285,.32)):
    r=[]
    for s in ss:
        x,d=plan(s,min(z,3.1));f=min(1,max(0,(PROF-d)/.9));w=1-i/1.2;r.append((x*w,min(PROF,d+i*1.25*f),z))
    an.append(r)
def bande(nom,m,r):
    n=len(r[0]);ajoute(nom,m,[p for q in r for p in q],[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(len(r)-1) for i in range(n-1)])
bande("Toit","blanc",an)
h=an[-1];n=len(h);ajoute("Toit","blanc",h,[(i,i+1,n-2-i,n-1-i) for i in range(n//2-1)])
# ---- pare-chocs en trois pans ----
def anneau(demi,z):l=[(x,d,z) for x,d in demi];return [(-x,d,z) for x,d,z in l[::-1] if x>0]+l
pc=lambda e,dd=0:[(.655-e,dd),(.70-e,.045+dd),(1.222-e,1.55),(1.222-e,PROF)]
bande("Pare_chocs","blanc",[anneau(pc(-0+.03,.035),.625),anneau(pc(0,0),.655),anneau(pc(0,0),.985),anneau(pc(.012,.012),1.005),anneau([(.57,.10),(.80,.49),(1.19,1.95),(1.19,PROF)],1.025)])
# ---- bas de caisse gris, facetté ----
G=[]
haut=[(0,.05,.665),(.60,.05,.665),(.70,.075,.665),(1.195,1.55,.665),(1.2,PROF,.665)]
mil=[(0,.13,.50),(.62,.045,.60),(.80,.32,.50),(1.2,1.55,.52),(1.2,PROF,.52)]
bas=[(0,.62,.235),(.60,.60,.235),(.90,.95,.215),(1.06,1.62,.204),(1.1,PROF,.204)]
def moitie(l,sg):return [(sg*x,d,z) for x,d,z in l]
for sg in(1,-1):
    r=[moitie(l,sg) for l in(haut,mil,bas)]
    for j in(0,1):
        for i in range(4):
            q=[r[j][i],r[j][i+1],r[j+1][i+1],r[j+1][i]];ajoute("Bas_de_caisse","gris",q,[(0,1,2),(0,2,3)] if (i+j)%2 else [(0,1,3),(1,2,3)])
    ajoute("Bas_de_caisse","gris",[(0,PROF,.22)]+r[2],[(0,i,i+1) for i in range(1,5)])
# ---- feux ----
def repere(o,n,haut=V((0,0,1))):
    n=V(n).normalized();haut=V((0,1,0)) if abs(n.dot(haut))>.99 else haut;u=haut.cross(n).normalized();w=n.cross(u);return V(o),u,w,n
def rond(nom,m,R,r0,r1,e0,e1,seg=16,dome=0):
    o,u,w,n=R;c=lambda r,e:[o+n*e+u*r*math.cos(2*math.pi*i/seg)+w*r*math.sin(2*math.pi*i/seg) for i in range(seg)]
    v=c(r0,e0)+c(r1,e1);f=[(i,(i+1)%seg,seg+(i+1)%seg,seg+i) for i in range(seg)]
    if dome is not None:v.append(o+n*(e1+dome));f+=[(seg+i,seg+(i+1)%seg,2*seg) for i in range(seg)]
    ajoute(nom,m,v,f)
def pave(nom,m,R,a,b,e,ch=.0,arrondi=None):
    o,u,w,n=R;p=list(arr(box(-a,-b,a,b),arrondi).exterior.coords)[:-1] if arrondi else [(-a,-b),(a,-b),(a,b),(-a,b)];k=len(p)
    q=[(x*(1-ch/a),y*(1-ch/b)) for x,y in p];v=[o+u*x+w*y for x,y in p]+[o+n*e+u*x+w*y for x,y in q]
    ajoute(nom,m,v,[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]+[tuple(range(k,2*k))])
def sur(s,z,off=0):
    p=V(peau(s,z,off));a=V(peau(s-.01,z))-V(peau(s+.01,z));b=V(peau(s,z+.01))-V(peau(s,z-.01));n=a.cross(b);n=n if n.y<0 or abs(n.x)>.9 and n.x*s>0 else -n;return repere(p,n)
FACE=lambda x,z:repere((x,0,z),(0,-1,0))
for c in(-1,1):
    R=sur(c*.43,1.125);pave("Platines_phares","blanc",R,.125,.085,.014,.006,.045)
    R=(R[0]+R[3]*.014,*R[1:]);rond("Phares_cercle","chrome",R,.071,.066,0,.012,16,None);rond("Phares_optique","PHARE",R,.066,.058,.006,.009,16,.012)
    for x,m,nm in((.37,"ROUGE","Feux_rouges"),(.50,"orange","Clignotants")):
        R=FACE(c*x,.825);rond("Feux_cercle","joint",R,.058,.056,-.002,.006,16,None);rond(nm,m,R,.05,.044,.004,.012,16,.006)
    # feu rouge latéral dans son renfoncement, catadioptre orange bas
    a,b=V((.80,.32,.50)),V((1.2,1.55,.52));t=V((.70,.075,.665));n=(b-a).cross(t-a);n=n if n.x>0 else -n
    o=a+(b-a)*.36+V((0,0,.075));o.x*=c;n.x*=c;R=repere(o-n.normalized()*.012,n);pave("Feux_lateraux_fond","joint",R,.12,.062,.022);pave("Feux_lateraux","cata",(R[0]+R[3]*.022,*R[1:]),.085,.045,.008,.006)
    n=V((0,-.235-.05,-.5));n=V((0,-(.60-.235),-(.60-.045))).normalized();o=V((c*.46,.36,0));o.z=.60-(o.y-.045)*(.365/.555);R=repere(o+n*-.004,n);pave("Catadioptres_bas","orange",R,.07,.035,.02,.006)
    for z in(1.14,2.80):pave("Repetiteurs","orange",sur(c*(LF-.10),z),.028,.055 if z>2 else .045,.022,.006)
# ---- essuie-glace (côté droit de la rame) ----
def tige(nom,m,a,b,r,seg=6):
    a,b=V(a),V(b);R=repere(a,b-a,V((0,0,1)) if abs((b-a).normalized().z)<.9 else V((0,1,0)));l=(b-a).length
    o,u,w,n=R;c=lambda e:[o+n*e+u*r*math.cos(2*math.pi*(i+.5)/seg)+w*r*math.sin(2*math.pi*(i+.5)/seg) for i in range(seg)];ajoute(nom,m,c(0)+c(l),[(i,(i+1)%seg,seg+(i+1)%seg,seg+i) for i in range(seg)]+[tuple(range(seg))[::-1],tuple(range(seg,2*seg))])
fp=lambda x,z,o:(x,recul(z)-o,z)
for dx in(0,.075):tige("Essuie_glace","joint",fp(-.06+dx,1.29,.05),fp(.49+dx*.55,2.0,.045),.011)
for x in(-.06,.015):rond("Essuie_glace","joint",repere(fp(x,1.29,0),(0,-1,0)),.026,.022,0,.06,10,0)
tige("Essuie_glace","joint",fp(.49,2.0,.045),fp(.535,2.0,.045),.014);tige("Essuie_glace","joint",fp(.515,1.52,.022),fp(.505,2.42,.022),.009,4);tige("Essuie_glace","joint",fp(.51,2.0,.05),fp(.51,2.0,.015),.012)
# ---- poste de conduite visible par le pare-brise ----
def bloc(nom,m,x0,x1,d0,d1,z0,z1):
    v=[(x,d,z) for z in(z0,z1) for d in(d0,d1) for x in(x0,x1)];ajoute(nom,m,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)])
bloc("Poste_pupitre","int",-.56,.56,.36,.72,1.0,1.36);bloc("Poste_pupitre","int",-.72,.72,.56,.90,.54,1.27)
bloc("Poste_siege","siege",-.25,.25,1.28,1.76,.95,1.06);bloc("Poste_siege","siege",-.24,.24,1.70,1.80,1.06,1.78);bloc("Poste_siege","siege",-.06,.06,1.46,1.58,.54,.95)
pl=[(.50,.36),(.74,.62),(1.10,1.62),(1.14,PROF)];ajoute("Poste_plancher","int",[(x,d,.55) for x,d in pl]+[(-x,d,.55) for x,d in pl[::-1]],[tuple(range(8))])
# ---- girouette : panneau à part, coordonnées de texture 0-1, texte remplaçable ----
W,H=1.0,.27;im=Image.new("RGB",(1024,276),"#07080a");dr=ImageDraw.Draw(im);pol=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",30)
mini=Image.new("L",(128,34),0);ImageDraw.Draw(mini).text((64,17),"1 Jamet",fill=255,font=pol,anchor="mm")
for y in range(34):
    for x in range(128):
        if mini.getpixel((x,y))>110:dr.ellipse((x*8+1,y*8+3,x*8+7,y*8+9),fill="#ffd23a")
im.save(S+"/girouette.png")
gz=2.80;ajoute("Girouette","GIR",[(W/2,recul(2.67)+.045,gz-H/2),(-W/2,recul(2.67)+.045,gz-H/2),(-W/2,recul(2.93)+.045,gz+H/2),(W/2,recul(2.93)+.045,gz+H/2)],[(0,1,2,3)])
gir=D.materials.new("Girouette");gir.use_nodes=True;nt=gir.node_tree;b=next(n for n in nt.nodes if n.type=="BSDF_PRINCIPLED");tx=nt.nodes.new("ShaderNodeTexImage");tx.image=D.images.load(S+"/girouette.png");tx.image.name="Girouette"
nt.links.new(tx.outputs[0],b.inputs["Base Color"]);nt.links.new(tx.outputs[0],b.inputs["Emission Color"]);b.inputs["Emission Strength"].default_value=1.2
# ---- rétroviseurs : bras coudé depuis le coin du toit, boîtier en bout de cabine ----
def retro(c):
    garde=dict(P);P.clear()
    a=V(peau(1.95,2.98,0));a.x+=.02;b=V((1.31,1.52,2.86));e=V((1.375,1.80,2.56))
    for q,w in((a,b),(b,e)):tige("Retro_bras","bras",q,w,.024,8)
    R=repere(a-V((.03,0,0)),(1,-.25,0));pave("Retro_bras","joint" if 0 else "bras",R,.10,.06,.07,.012)
    R=repere((1.375,1.70,2.24),(0,-1,0));k=box(-.075,-.30,.075,.30).buffer(-.035,join_style=2).buffer(.035,quad_segs=2);p=list(k.exterior.coords)[:-1];n=len(p);v=[];o=R[0]
    for d,g in((1.70,.86),(1.72,1),(1.86,1),(1.88,.94)):v+=[(o.x+x*(g if g<1 else 1),d,o.z+y*(.965 if g<1 else 1)) for x,y in p]
    ajoute("Retro_boitier","coque",v,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(3) for i in range(n)]+[tuple(range(n))]+[tuple(range(3*n,4*n))])
    m=[(o.x+x*.80,1.883,o.z+y*.90) for x,y in p];ajoute("Retro_miroir","miroir",m,[tuple(range(n))])
    r=dict(P);P.clear();P.update(garde)
    for q in r.values():q["v"]=[(c*x,d,z) for x,d,z in q["v"]]
    return r
RETROS={1:retro(1),-1:retro(-1)}
# ---- numéro de caisse sur les pans latéraux du pare-chocs ----
def numero(c):
    cu=D.curves.new("n","FONT");cu.body="302";cu.size=.23;cu.align_x="CENTER";cu.align_y="CENTER";cu.resolution_u=2;cu.offset=.004
    o=D.objects.new("n",cu);bpy.context.scene.collection.objects.link(o);dg=bpy.context.evaluated_depsgraph_get();me=D.meshes.new_from_object(o.evaluated_get(dg))
    a,b=V((c*.70,.045,.82)),V((c*1.222,1.55,.82));t=(b-a).normalized();o0=a+(b-a)*.40;n=V((c*abs(t.y),-abs(t.x),0))
    u=t if c<0 else -t      # lu de l'extérieur, de gauche à droite
    v=[o0+u*(-1)*q.co.x*(-1)+V((0,0,1))*q.co.y+n*.004 for q in me.vertices];ajoute("Numero","texte",v,[tuple(p.vertices) for p in me.polygons]);D.objects.remove(o)
for c in(1,-1):numero(c)
# ---- pose dans la rame : on retire l'ancien nez, on garde les noms des groupes ----
for nom in("Av_Nez","Ar_Nez"):
    for o in list(D.objects[nom].children):D.objects.remove(o)
for nom in("Av_Phares","Ar_Feux_arriere"):D.objects.remove(D.objects[nom])
# l'ancien châssis s'arrêtait sous le nez et dépasserait du bas de caisse : raccourci jusqu'à la cloison
for nom,bout,sg in(("Av_Chassis",-PROF,1),("Ar_Chassis",-LONG+PROF,-1)):
    o=D.objects[nom];inv=o.matrix_world.inverted();k=0
    for v in o.data.vertices:
        w=o.matrix_world@v.co
        if (w.y-bout)*sg>.02:w.y=bout;v.co=inv@w;k+=1
    print("RES châssis",nom,k,"sommets ramenés")
COL=D.objects["Av_Nez"].users_collection[0]
def pose(nom,p,parent,arriere,centre=None):
    me=D.meshes.new(nom);f=(lambda x,d,z:V((-x,-LONG+d,z))) if arriere else (lambda x,d,z:V((x,-d,z)))
    inv=parent.matrix_world.inverted();me.from_pydata([inv@f(*v) for v in p["v"]],[],p["f"]);me.update()
    m={"PHARE":M["eteint" if arriere else "phare"],"ROUGE":M["rougefeu" if arriere else "rouge"],"GIR":gir}.get(p["m"]) or M[p["m"]];me.materials.append(m)
    if p["m"]=="GIR":
        uv=me.uv_layers.new();[setattr(uv.data[i],"uv",q) for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)])]
    o=D.objects.new(nom,me);COL.objects.link(o);o.parent=parent
    bpy.ops.object.select_all(action="DESELECT");o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode="EDIT");bpy.ops.mesh.select_all(action="SELECT")
    if p["m"]!="GIR":
        bpy.ops.mesh.remove_doubles(threshold=.0002)
        bpy.ops.mesh.normals_make_consistent(inside=False)
        if nom.split("_",1)[1] not in("Bas_de_caisse","Numero"):bpy.ops.mesh.tris_convert_to_quads(face_threshold=.02,shape_threshold=.7)
    bpy.ops.object.mode_set(mode="OBJECT");bpy.ops.object.shade_smooth_by_angle(angle=math.radians(28));return o
bpy.context.view_layer.update()
for pre,arriere in(("Av",0),("Ar",1)):
    par=D.objects[pre+"_Nez"]
    for nom,p in P.items():pose(pre+"_"+nom,p,par,arriere)
    for i,c in((1,-1),(2,1)):
        e=D.objects.get(f"{pre}_Retro_{i}")
        if e:
            for o in list(e.children):D.objects.remove(o)
        else:
            ref=D.objects[f"Av_Retro_{i}"];e=D.objects.new(f"Ar_Retro_{i}",None);COL.objects.link(e);e.parent=D.objects["Voiture_arriere"];w=ref.matrix_world.translation;bpy.context.view_layer.update();e.matrix_world.translation=V((-w.x,-LONG-w.y,w.z));bpy.context.view_layer.update()
        for nom,p in RETROS[c].items():pose(e.name+"_"+nom,p,e,arriere)
# orientation des peaux ouvertes : la face visible doit regarder dehors
def dehors(o,axe):
    s=0
    for p in o.data.polygons:c=o.matrix_world@p.center;n=o.matrix_world.to_3x3()@p.normal;s+=p.area*n.dot(c-axe)
    if s<0:o.data.flip_normals()
for o in D.objects:
    if o.type=="MESH" and o.parent and o.parent.name in("Av_Nez","Ar_Nez") and not any(k in o.name for k in("Poste","Essuie","Repet")):
        dehors(o,V((0,-1.6 if o.name[:2]=="Av" else -LONG+1.6,1.6)))
D.orphans_purge(do_recursive=True);bpy.ops.object.select_all(action="DESELECT")
bpy.context.view_layer.update()
tri=lambda f:sum(len(p.vertices)-2 for o in D.objects if o.type=="MESH" and f(o) for p in o.data.polygons)
print("RES total",tri(lambda o:1),"nez avant",tri(lambda o:o.parent and o.parent.name=="Av_Nez"),{o.name:tri(lambda q:q==o) for o in D.objects["Av_Nez"].children})
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=S+"/rame-tfs-nez.blend",compress=True)
