"""python rame.py <dossier de sortie> <0 éco | 1 standard | 2 ultra> : construit la rame Citadis et l'enregistre (.blend).
Cotes : maquette au 1/87 de l'utilisateur (1 mm = 0,087 m), détails d'après ses photos. Repère glTF : x en travers (+x à droite du conducteur), y hauteur, z recul, avant à z = 0."""
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,ICI+"/../../../.claude/skills/modele-rame-3d/scripts")
import formes;SORTIE=os.path.abspath(sys.argv[1]);formes.N=N=int(sys.argv[2]) if len(sys.argv)>2 else 2
from formes import *
from formes import P,M
from mathutils.kdtree import KDTree
import numpy as np
import commandes as CO,tempfile
from PIL import Image
TMP_=tempfile.mkdtemp()
from shapely.geometry.base import BaseGeometry as Forme
large=Forme.buffer;Forme.buffer=lambda g,d,quad_segs=None,**k:large(g,d,quad_segs=quad_segs or K(1,2,6),**k)     # shapely arrondit sinon chaque coin en 16 facettes
trait=tube;tube=lambda nom,m,pts,r=.016,seg=None,ferme=False:trait(nom,m,pts,r,seg or K(3,5,16),ferme)     # Ultra : 16 côtés, l'arête disparaît au lissage
L=46.023;mm=.087;SOL=.35;HAUT=2.784;OX=.17;POD=.585          # longueur, millimètre de maquette, plancher, haut des flancs, retrait de l'habillage intérieur, estrade
bpy.ops.wm.read_factory_settings(use_empty=True)
# ================= matières =================
for a in (("blanc","Caisse_blanche","f1f2ef",.25),("vert","Caisse_verte","04402c",.2),("noir","Bande_vitree","050607",.1),("joint","Joints","08090a",.75),("bas","Bas_de_caisse","141618",.7),
    ("verre","Vitres","0c1a16",.04,.6),("pare","Nez_vitrage","1b2a28",.03,.3),("led","Bandeau_lumineux","12e03c",.4,1,0,1.3),("ambre","Feux_lateraux","ff9a1a",.4,1,0,1.2),("ledp","Portes_diodes","3cf07a",.4,1,0,1.2),
    ("phare","Phares","f4f8ff",.3,1,0,1.6),("rouge","Feux_arriere","ff2038",.3,1,0,1.8),("calandre","Calandre","121417",.3),("calrouge","Calandre_arriere","5a0d16",.35,1,0,.25),
    ("alu","Aluminium","b4babd",.35,1,1),("inox","Salon_inox","c6c9ca",.2,1,1),("cuivre","Salon_cuivre","c07848",.24,1,1),("creme","Habillage_creme","e6e0d1",.55),("plaf","Salon_plafond","efeeea",.7),
    ("pnoir","Salon_panneau_noir","141518",.2),("lum","Eclairage_plafond","fff3dd",.5,1,0,1.6),("ecran","Ecrans","ffffff",.2),("anth","Salon_anthracite","33373d",.7),("bois","Sieges_bois","ffffff",.45),
    ("velours","Velours","ffffff",.95),("sol","Sol","ffffff",.85),("allee","Allee_bois","ffffff",.55),("marques","Marquages","ffffff",.45),("gir","Girouette","ffffff",.4),
    ("paroi","Cabine_paroi","a9adae",.75),("console","Console","5d6a75",.6),("tablette","Tablette_boutons","2a3440",.5),("coque","Coque_pupitre","1b1d20",.6),("plaque","Plaques_commande","ffffff",.5),("manuel","Etiquettes","d8dcdc",.5),("sombre","Cabine_sombre","17191d",.8),("tableau","Tableau_de_bord","ffffff",.13),("siege","Cabine_siege","23282f",.95),("assise","Cabine_assise","1f2a3d",.95),("miroir","Retro_miroir","aebcc6",.04,1,1),
    ("urgence","Arret_urgence","d5281c",.3),("touche","Touches","c3c5bd",.38),("tcouleur","Touches_jaunes","d2a51f",.38),("tbleu","Touches_bleues","3d62a0",.38),("pmr","Bouton_vert","22b35f",.4,1,0,.8),
    ("coffre","Toit_coffres","8f969b",.65),("pont","Toit_pont","c9ccca",.75),("grille","Ouies","1d2124",.85),("panto","Pantographe","2c3034",.5,1,.6),("isol","Isolateurs","7d4a35",.4),("bande","Bandes_de_frottement","50555a",.6),
    ("fer","Bogies","ffffff",.8),("roue","Roues_acier","8d9094",.35,1,.9),("tole","Dessous_tole","24272a",.85),("cable","Dessous_cables","101113",.6),("ressort","Dessous_ressorts","b08a2c",.5)):
    matiere(*a,deux_faces=a[0] in("blanc","vert","noir","bois","creme","plaf","pnoir","sol","allee","anth","paroi","tablette","sombre","joint","bas","tole","lum","console","tableau") or N<2 and a[0]=="velours")
def image(f,donnee=False):
    i=bpy.data.images.get(f) or bpy.data.images.load(ICI+"/tex/"+f)
    m=(512 if f in("tableau.jpg","commandes.jpg","marquages.png","ecran.jpg","girouette.png") else 256,1024,2048 if f.startswith("bogie") else 4096)[N]          # le dessous reste en 2048 : on ne le voit que de loin
    if max(i.size)>m:k=m/max(i.size);reduite=TMP_+"/"+f;Image.open(ICI+"/tex/"+f).resize((round(i.size[0]*k),round(i.size[1]*k)),Image.LANCZOS).save(reduite,quality=88);bpy.data.images.remove(i);i=bpy.data.images.load(reduite);i.name=f
    if donnee:i.colorspace_settings.name="Non-Color"
    return i
def texture(k,f,teinte=False,rug=None,relief=None,force=.6,alpha=False,lueur=0):
    nt=M[k].node_tree;b=nt.nodes["Principled BSDF"];t=nt.nodes.new("ShaderNodeTexImage");t.image=image(f)
    if teinte:x=nt.nodes.new("ShaderNodeMix");x.data_type="RGBA";x.blend_type="MULTIPLY";x.inputs[0].default_value=1;x.inputs[7].default_value=b.inputs["Base Color"].default_value[:];nt.links.new(t.outputs[0],x.inputs[6]);nt.links.new(x.outputs[2],b.inputs["Base Color"])
    else:nt.links.new(t.outputs[0],b.inputs["Base Color"])
    if alpha:nt.links.new(t.outputs[1],b.inputs["Alpha"]);M[k].surface_render_method="BLENDED"
    if lueur:nt.links.new(t.outputs[0],b.inputs["Emission Color"]);b.inputs["Emission Strength"].default_value=lueur
    if rug and N:r=nt.nodes.new("ShaderNodeTexImage");r.image=image(rug,True);s=nt.nodes.new("ShaderNodeSeparateColor");nt.links.new(r.outputs[0],s.inputs[0]);nt.links.new(s.outputs[1],b.inputs["Roughness"])
    if relief and N==2:r=nt.nodes.new("ShaderNodeTexImage");r.image=image(relief,True);n=nt.nodes.new("ShaderNodeNormalMap");n.inputs[0].default_value=force;nt.links.new(r.outputs[0],n.inputs[1]);nt.links.new(n.outputs[0],b.inputs["Normal"])
for k in("blanc","vert"):texture(k,"patine.jpg",True,"patine_rugosite.jpg","patine_relief.jpg",.4)
texture("bois","bois.jpg",rug="bois_rugosite.jpg",relief="bois_relief.jpg");texture("allee","allee.jpg",rug="allee_rugosite.jpg",relief="allee_relief.jpg");texture("velours","velours.jpg",relief="velours_relief.jpg",force=.5)
texture("sol","sol.jpg",rug="sol_rugosite.jpg",relief="sol_relief.jpg",force=.8);texture("fer","bogie.jpg",rug="bogie_rugosite.jpg",relief="bogie_relief.jpg",force=.8);texture("marques","marquages.png",alpha=True);texture("gir","girouette.png",lueur=1.4);texture("ecran","ecran.jpg",lueur=1.1);texture("tableau","tableau.jpg",lueur=.55);texture("plaque","commandes.jpg",relief="grain_relief.jpg",force=.0)
for k in("coque","tablette","console","paroi","sombre"):texture(k,"grain.jpg",True,"grain_rugosite.jpg","grain_relief.jpg",.35)
texture("siege","grain.jpg",True,relief="velours_relief.jpg",force=.5);texture("assise","grain.jpg",True,relief="velours_relief.jpg",force=.5)
if N==2:
    for k in("vert","noir","verre"):M[k].node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value=.3
    for k in("blanc","vert"):b=M[k].node_tree.nodes["Principled BSDF"];b.inputs["Coat Weight"].default_value=.6;b.inputs["Coat Roughness"].default_value=.03
ECH={"blanc":(4,3.4),"vert":(4,3.4),"bois":(1,1),"allee":(2.2,2.2),"velours":(.56,.56),"sol":(1.2,1.2),"fer":(1,1),"siege":(.56,.56),"assise":(.56,.56),**{k:(.64,.64) for k in("coque","tablette","console","paroi","sombre")}}
# ================= pose : objets, sens des faces, coordonnées de texture =================
UV={};SENS={};CODE={v.name:k for k,v in M.items()}
def nappe(nom,m,lignes,sens,uv=True):
    """Grille de points (lignes de même longueur) ; image étalée de gauche à droite et de haut en bas."""
    a,b=len(lignes),len(lignes[0]);v=[p for l in lignes for p in l];ajoute(nom,m,v,[(i*b+j,i*b+j+1,i*b+b+j+1,i*b+b+j) for i in range(a-1) for j in range(b-1)]);SENS[nom]=sens
    if uv:u=uv if isinstance(uv,tuple) else(0,0,1,1);UV.setdefault(nom,[]).extend((p,(u[0]+(u[2]-u[0])*(i%b)/(b-1),1-u[1]-(u[3]-u[1])*(i//b)/(a-1))) for i,p in enumerate(v))
def vider(pre,parent,tour=None):
    uv={k:v for k,v in UV.items()};l=pose(pre,parent,tour);s=-1 if tour else 1
    for o in l:
        nom=o.name[len(pre)+1:].split(".")[0];k=CODE[o.data.materials[0].name];e=SENS.get(nom)
        if e:orienter([o],(lambda c,e=e:V((s*d[0],-s*d[2],d[1])) if (d:=e((s*c.x,c.z,-s*c.y if not tour else L+c.y))) else V((0,0,0))))
        u=o.data.uv_layers.active;W=o.matrix_world
        if callable(uv.get(nom)):
            for b in o.data.loops:c=W@o.data.vertices[b.vertex_index].co;u.data[b.index].uv=uv[nom]((s*c.x,c.z,-s*c.y if not tour else L+c.y))
        elif nom in uv:
            t=KDTree(len(uv[nom]))
            for i,(p,_) in enumerate(uv[nom]):t.insert(V((s*p[0],-p[2] if not tour else -L+p[2],p[1])),i)
            t.balance();q=[uv[nom][t.find(W@v.co)[1]][1] for v in o.data.vertices]
            for b in o.data.loops:u.data[b.index].uv=q[b.vertex_index]
        elif k in ECH:
            eu,ev=ECH[k];R=W.to_3x3();ps=[W@v.co for v in o.data.vertices]
            for f in o.data.polygons:
                n=R@f.normal;ax=max(range(3),key=lambda i:abs(n[i]))
                for b in f.loop_indices:
                    p=ps[o.data.loops[b].vertex_index];u.data[b].uv=((p.y/eu,p.z/ev) if ax==0 else(p.x/eu,p.z/ev) if ax==1 else(p.x/eu,p.y/ev))
        if k=="allee":
            for b in o.data.loops:p=ps[b.vertex_index];u.data[b.index].uv=(p.x/eu,p.y/ev)
    UV.clear();SENS.clear();return l
DEHORS=lambda p:(p[0],0,0);COULOIR=lambda p:(-p[0],0,0);BAS=lambda p:(0,-1,0);DESSUS=lambda p:(0,1,0)
R=lambda a,b,y0,y1,r=0:box(a+r,y0+r,b-r,y1-r).buffer(r,quad_segs=K(1,2,7)) if r else box(a,y0,b,y1)
def prisme(nom,m,pts,y0,y1):n=len(pts);ajoute(nom,m,[(x,y,z) for y in(y0,y1) for x,z in pts],[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
def coussin(nom,m,c,d,axes=None,e=.35):
    """Pavé rembourré (superellipsoïde) : centre, demi-dimensions, axes éventuels (3 vecteurs), e = arrondi."""
    a,b=K(6,10,32),K(4,6,18);f=lambda t:math.copysign(abs(t)**e,t);ax=[V(v) for v in(axes or((1,0,0),(0,1,0),(0,0,1)))];v=[]
    for j in range(b+1):
        for i in range(a):p,q=math.pi*(j/b-.5),2*math.pi*(i+.5)/a;l=(f(math.cos(p))*f(math.cos(q))*d[0],f(math.sin(p))*d[1],f(math.cos(p))*f(math.sin(q))*d[2]);v.append(V(c)+ax[0]*l[0]+ax[1]*l[1]+ax[2]*l[2])
    ajoute(nom,m,v,[(j*a+i,j*a+(i+1)%a,(j+1)*a+(i+1)%a,(j+1)*a+i) for j in range(b) for i in range(a)])
def galette(nom,m,poly,pos,ep,r=.004):
    """Pièce moulée : contour extrudé de 0 à ep, arête du dessus arrondie au rayon r. pos(x, y, relief) -> point."""
    q=list(poly.exterior.coords)[:-1];q=q if poly.exterior.is_ccw else q[::-1];n=len(q);dn=[]
    for i in range(n):
        a,b,c=np.array(q[i-1]),np.array(q[i]),np.array(q[(i+1)%n]);u=(b-a)/max(np.linalg.norm(b-a),1e-9);w=(c-b)/max(np.linalg.norm(c-b),1e-9);t=np.array([-(u+w)[1],(u+w)[0]]);t/=max(np.linalg.norm(t),1e-9);dn.append(t/max(abs(t@np.array([-u[1],u[0]])),.6))
    k=K(1,3,5);ni=[(0,0),(ep-r,0)]+[(ep-r+r*math.sin(math.pi/2*i/k),r*(1-math.cos(math.pi/2*i/k))) for i in range(1,k+1)]
    v=[pos(*(np.array(p)+d*e),o) for o,e in ni for p,d in zip(q,dn)];j=len(ni);ajoute(nom,m,v,[(a*n+i,a*n+(i+1)%n,(a+1)*n+(i+1)%n,(a+1)*n+i) for a in range(j-1) for i in range(n)]+[tuple(range(n))[::-1],tuple(range((j-1)*n,j*n))])
def repere_plan(c,X,Y,N_):c,X,Y,N_=V(c),V(X),V(Y),V(N_);return lambda x,y,o:tuple(c+X*x+Y*y+N_*o)
def fuseau(nom,m,c,X,T,W_,secs,e=.6):
    """Volume galbé le long de T : secs = [(position, demi-largeur, demi-épaisseur, décalage en épaisseur)]."""
    f=[pente([(q[0],q[i]) for q in secs]) for i in(1,2,3)];sg=K(8,16,36);nn=K(6,14,40);c,X,T,W_=V(c),V(X),V(T),V(W_);pw=lambda t:math.copysign(abs(t)**e,t);h0,h1=secs[0][0],secs[-1][0]
    v=[c+T*h+X*(pw(math.cos(a))*f[0](h))+W_*(pw(math.sin(a))*f[1](h)+f[2](h)) for h in[h0+(h1-h0)*(.5-.5*math.cos(math.pi*j/nn)) for j in range(nn+1)] for a in[2*math.pi*i/sg for i in range(sg)]]
    ajoute(nom,m,v,[(j*sg+i,j*sg+(i+1)%sg,(j+1)*sg+(i+1)%sg,(j+1)*sg+i) for j in range(nn) for i in range(sg)]+[tuple(range(sg))[::-1],tuple(range(nn*sg,(nn+1)*sg))])
def barre(nom,m,pts,r=.017,rayon=.09):
    q=[pts[0]]
    for a,b,c in zip(pts,pts[1:],pts[2:]):q+=coude(a,b,c,min(rayon,(V(a)-V(b)).length*.45,(V(c)-V(b)).length*.45),K(1,3,8))
    tube(nom,m,q+[pts[-1]],r,K(3,5,16))
REG=dict(numero=(500,60,780,180),fauteuil=(800,10,980,230),cartouche=(0,392,512,598),charge=(560,410,760,570),alarme=(800,400,980,600))
def decal(nom,reg,pos,u0,u1,y0,y1,sens,n=1):
    a,b,c,d=(v/1024 for v in REG[reg]);nappe(nom,"marques",[[pos(u0+(u1-u0)*i/n,y1+(y0-y1)*j,.003) for i in range(n+1)] for j in(0,1)],sens,(a,b,c,d))
# ================= nez : relevé sur les photos (la maquette l'arrondit trop) =================
def pente(t):
    """Interpolation cubique monotone d'une table (y, valeur)."""
    x,y=np.array(t,float).T;h=np.diff(x);d=np.diff(y)/h;m=np.concatenate([[d[0]],[0 if a*b<=0 else 2*a*b/(a+b) for a,b in zip(d,d[1:])],[d[-1]]])
    def f(q):
        i=int(min(max(np.searchsorted(x,q)-1,0),len(h)-1));s=(q-x[i])/h[i]
        return float((1+2*s)*(1-s)**2*y[i]+s*(1-s)**2*h[i]*m[i]+s*s*(3-2*s)*y[i+1]+s*s*(s-1)*h[i]*m[i+1])
    return f
INCL=.343                                                    # toute la face et le montant blanc penchent du même angle, 19°
recul=pente([(.05,.10),(.10,.075),(.16,.03),(.22,.005),(.30,.0),(.45,.045),(.60,.095)]+[(y,.095+INCL*(y-.60)) for y in(.8,1.08,1.6,2.2,2.784,3.02)]+[(3.09,.98),(3.16,1.09),(3.22,1.25),(3.26,1.47),(3.285,1.80)])
largeur=pente([(.1,1.2),(2.9,1.2),(3.0,1.19),(3.1,1.165),(3.18,1.12),(3.24,1.04),(3.285,.86)])
RA=1.642;PL=[(RA*math.sin(t),RA*(1-math.cos(t))) for t in np.linspace(0,math.asin(1.15/RA),40)]+courbe((1.15,.4699),(1.196,.515),(1.2,.565),8)[1:];AR=[0]      # grand arc, puis arête serrée contre le flanc
DP=PL[-1][1]
for a,b in zip(PL,PL[1:]):AR.append(AR[-1]+math.dist(a,b))
S0=AR[-1];PX,PZ=np.array(PL).T
def plan(a):
    """Point du contour en plan à l'abscisse curviligne a (depuis l'axe) et normale sortante."""
    if a>=S0:return 1.2,DP+a-S0,1.,0.
    x,z=np.interp(a,AR,PX),np.interp(a,AR,PZ);h=.02;tx=np.interp(a+h,AR,PX)-np.interp(max(a-h,0),AR,PX);tz=np.interp(a+h,AR,PZ)-np.interp(max(a-h,0),AR,PZ);l=math.hypot(tx,tz);return float(x),float(z),float(tz/l),float(-tx/l)
def nez(s,y,o):x,z,nx,nz=plan(abs(s));c=-1 if s<0 else 1;return(c*(x*largeur(y)/1.2+nx*o),y,recul(y)+z+nz*o)
def cote(z,y):return S0+z-recul(y)-DP                         # abscisse curviligne d'un point du flanc
def versx(x):return float(np.interp(x,PX,AR))
def surcote(pts,c):g=Polygon(pts).segmentize(.06);return Polygon([(c*cote(z,y),y) for z,y in g.exterior.coords])
ROND=K(2,4,8)
def adoucir(g,r):return g.buffer(-r,join_style=2).buffer(r,quad_segs=ROND)
SC=versx(1.172);YH=3.10                                       # bord de la face avant, sur l'arête ; haut de la tôle dépliée
FACE=Polygon([(-SC,-1)]+[(u*SC,3.055-.045*u*u) for u in np.linspace(-1,1,25)]+[(SC,-1)]).buffer(-.27).buffer(.27,quad_segs=K(3,6,14)).union(box(-SC,.10,SC,2.2))
ZN=2.5                                                       # le flanc droit prend la suite du nez ici
AV=lambda y:recul(y)+DP;AR_=lambda y:1.549+INCL*(y-.12)        # bords avant et arrière du montant blanc, parallèles
def tete(arriere):
    yb=lambda y0,y1:box(-9,y0,9,y1);T_=__import__("shapely.affinity",fromlist=["x"]).translate
    haut=FACE.intersection(yb(1.15,9));arche=haut.difference(T_(FACE,0,-.088)).intersection(yb(2.6,9));pare=haut.difference(arche);glace=adoucir(haut.intersection(T_(FACE,0,-.135)).intersection(box(-SC+.045,1.195,SC-.045,9)),.045)
    lat=[(z,y) for y in(2.62,2.2,1.7,1.22) for z in(AR_(y)-.055,)]+[(AV(y)+.095,y) for y in(1.22,1.7,2.2,2.62)]
    lat=unary_union([adoucir(surcote(lat,c),.03) for c in(-1,1)]);vlat=adoucir(lat.buffer(-.028),.03)
    ys=np.linspace(.25,HAUT,24);blanc=unary_union([Polygon([(c*cote(AV(y)-.5,y),y) for y in ys]+[(c*cote(AR_(y),y),y) for y in ys[::-1]]).buffer(0).intersection(box(0,0,9,9) if c>0 else box(-9,0,0,9)) for c in(-1,1)]).difference(FACE)
    blanc=unary_union([adoucir(g,.085) for g in getattr(blanc,"geoms",[blanc])]+[blanc.intersection(yb(2.6,9)),yb(HAUT,9)]).difference(FACE)
    zcal=FACE.intersection(yb(.565,1.075));yc=np.linspace(.07,YH,30);contour=Polygon([(c*cote(ZN,y),y) for c,l in((1,yc),(-1,yc[::-1])) for y in l]).difference(unary_union([surcote([(2.0,.0),(2.6,.0),(2.6,.14),(2.44,.132)],c) for c in(-1,1)]))
    grille=[[(c*S0*i/K(7,14,40),y) for y in(.07,YH)] for c in(-1,1) for i in range(K(7,14,40)+1)]+[[(-4,y),(4,y)] for y in np.linspace(.12,3.06,K(9,18,44))]
    co=[("Bandeau_lumineux","led",arche.buffer(-.003),.004),("Pare_brise","pare",glace,-.008),("Vitre_cabine","verre",vlat,-.010),("Montant","joint",lat,-.004),
        ("Cadre_pare_brise","noir",pare.union(arche),-.002),("Levre_verte","vert",FACE.intersection(yb(1.09,1.15)),.006),("Calandre","calrouge" if arriere else "calandre",zcal,.0),("Joint_nez","joint",FACE.intersection(yb(.55,1.09)),-.010),
        ("Bavette","bas",box(-9,-1,9,.25),-.020),("Bouclier","vert",FACE.intersection(yb(.25,.55)),.004),("Joint_nez","joint",FACE.buffer(.006).difference(FACE),-.010),("Masque_blanc","blanc",blanc,.0)]
    n0=len(P);panneau(co,("Flanc_nez","vert",None,0.),contour,nez,bord=.03,coupes=grille)
    centre=lambda p:(p[0],0,p[2]-1.7)
    for k in list(P)[n0:]:SENS[k]=centre
    # losanges lumineux : sept rangs en quinconce serré, qui forment des diagonales ; ils s'affinent vers le milieu
    pas=.158;nm="Feux" if arriere else "Phares";m="rouge" if arriere else "phare"
    for j in range(7):
        y=.625+.065*j;k=-12
        while k<=12:
            u=(k+.5*(j%2))*pas;k+=1
            if abs(u)>SC-.085:continue
            e=.52+.48*min(1,(abs(u)/(SC-.1))**.9);a,b=.050*e,.034*e;h=[(u+a,y),(u+a*.42,y+b),(u-a*.42,y+b),(u-a,y),(u-a*.42,y-b),(u+a*.42,y-b)];h=[tuple(q) for q in Polygon(h).buffer(-.006*e).buffer(.006*e,quad_segs=K(0,1,3) or 1).exterior.coords[:-1]];n=len(h)
            if N==0:ajoute(nm,m,[nez(u+s*e*a,y+t*e*.034,.006) for s,t,a in((1,0,.05),(.42,1,.05),(-.42,1,.05),(-1,0,.05),(-.42,-1,.05),(.42,-1,.05))],[tuple(range(6))]);continue
            ajoute(nm,m,[nez(*q,.0015) for q in h]+[nez(u+(a-u)*.86,y+(b-y)*.86,.007) for a,b in h],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(range(n,2*n))])
    SENS[nm]=centre
    # front de toit galbé, d'un seul tenant avec le masque
    ys=list(np.linspace(YH,3.24,K(3,6,12)))+[3.262,3.285];ss=np.linspace(0,S0,K(6,12,30));lg=[]
    for y in ys:
        w=largeur(y)/1.2;d=[(-1 if i<len(ss) else 1) for i in range(2*len(ss)-1)];l=[(plan(a)[0]*w,y,min(recul(y)+plan(a)[1],ZN)) for a in ss]+[(1.2*w,y,ZN)]
        lg.append([(-x,q,z) for x,q,z in l[::-1]]+l[1:])
    lg.append([(x*.6,3.294,min(z+.3,ZN)) for x,_,z in lg[-1]]);lg.append([(x*.1,3.294,ZN) for x,_,_ in lg[-1]]);nappe("Front_toit","blanc",lg,lambda p:(p[0],.6 if p[1]<3.2 else 9,p[2]-2.6),False)
    ajoute("Fond_front","blanc",[(x,y,ZN) for c in(1,-1) for x,y in [(c*largeur(q),q) for q in(HAUT,2.9,3.0,3.1,3.18,3.24,3.285)][::c]],[tuple(range(14))]);SENS["Fond_front"]=lambda p:(0,0,1)
    # doublure de cabine : cache l'envers de la tôle
    trous=glace.buffer(.02).union(vlat.buffer(.015));panneau([],("Doublure_cabine","paroi",None,-.055),contour.intersection(yb(.33,3.05)),nez,trous,.02,coupes=[g for i,g in enumerate(grille) if i%2])
    nappe("Dessous_nez_Chassis","tole",[[(x*f,.2,z) for x,_,z in[nez(s,.2,-.03) for s in np.linspace(-S0-1,S0+1,K(10,16,24))]] for f in(1,.02)],BAS,False)
    for c in(-1,1):
        sens=lambda p,c=c:(c,0,-.3);f=lambda z,y,o,c=c:nez(c*cote(z,y),y,o)
        decal("Numero","numero",f,*((.96,.74) if c>0 else(.74,.96)),.30,.41,sens,4);tour("Feu_lateral","ambre",(c*1.2,2.08,2.62),(c,0,0),[(0,.03),(.008,.03),(.014,.02)])
        barre("Montant_vitre","joint",[f(AR_(2.58)-.24,2.58,-.006),f(AR_(1.25)-.24,1.25,-.006)],.012)
    # essuie-glace garé du côté -x : double bras depuis le bas, balai parallèle au montant
    barre("Essuie_glace","joint",[nez(-.36,1.17,.03),nez(-.62,1.62,.045),nez(-.83,1.98,.035)],.012);barre("Essuie_glace","joint",[nez(-.43,1.17,.03),nez(-.68,1.60,.045),nez(-.85,1.88,.035)],.009)
    tube("Essuie_glace","joint",[nez(-.80,y,.016) for y in np.linspace(1.30,2.62,8)],.010);tour("Essuie_glace","joint",nez(-.395,1.165,.0),(0,.3,-1),[(0,.055),(.03,.05),(.045,.02)])
    # girouette derrière la glace
    nappe("Girouette","gir",[[nez(s,y,-.075) for s in np.linspace(.96,-.96,K(7,13,25))] for y in(2.70,2.486)],lambda p:(0,0,-1))
    nappe("Caisson_girouette","sombre",[[nez(s,y,-.10) for s in np.linspace(-1.02,1.02,17)] for y in(2.86,2.45)]+[[(nez(s,2.45,-.1)[0],2.45,nez(s,2.45,-.1)[2]+.20) for s in np.linspace(-1.02,1.02,17)]],DEHORS,False)
def cabine(arriere):
    Z=2.34;prs=[(-1.03,SOL),(1.03,SOL)]
    plaque("Sol_cabine","sol",[(x,SOL+.004,z) for x,z in((-1.08,.62),(-.6,.24),(.6,.24),(1.08,.62),(1.142,.72),(1.142,Z),(-1.142,Z),(-1.142,.72))]);nappe("Plafond_cabine","sombre",[[nez(a,2.93,-.06) for a in np.linspace(-S0,S0,17)],[(x,2.93,Z) for x in np.linspace(-1.12,1.12,17)]],BAS,False)
    # cloison vitrée, porte coulissante
    pt=R(-.38,.38,.37,2.36,.05);vt=R(-.27,.27,1.15,2.22,.05);v2=unary_union([R(c*.70-.24,c*.70+.24,1.35,2.22,.05) for c in(-1,1)])
    for f,m,q in((0,"anth",1),(.05,"paroi",-1)):panneau([("Vitre_cloison","verre",vt.union(v2),-.01)]+[("Joint_cloison","joint",(vt.union(v2)).buffer(.018).union(pt.exterior.buffer(.006)),.002)],("Cloison_"+m,m,None,0.),box(-1.12,SOL,1.12,2.94),lambda x,y,o,f=f,q=q:(x,y,Z-f+q*o),None,.02)
    barre("Poignee_cloison","inox",[(.31,1.0,Z+.0),(.31,1.0,Z+.05),(.31,1.3,Z+.05),(.31,1.3,Z)],.011,.03)
    # --- pupitre : coque noire moulée qui file devant le conducteur puis tourne vers lui à droite
    CH=np.array(lisse([(-.55,.700),(-.22,.695),(.10,.705),(.30,.760),(.47,.900),(.585,1.065),(.67,1.215),(.735,1.35)],24));AC=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(CH,axis=0).T))]);LQ=float(AC[-1]);YH_,PB,HB=1.212,.085,.262
    def axe_(q):
        """Bord haut du bandeau à l'abscisse q : point, tangente, normale vers le conducteur (en plan)."""
        g=lambda t:np.array([np.interp(t,AC,CH[:,i]) for i in(0,1)]);c=min(max(q,0),LQ);t=g(min(c+.03,LQ))-g(max(c-.03,0));t/=np.linalg.norm(t);return g(c)+t*(q-c),t,np.array([-t[1],t[0]])
    def fas(q,v,o=0):
        p,t,n=axe_(q);l=math.hypot(PB,HB);N_=V((n[0]*HB/l,PB/l,n[1]*HB/l));return V((p[0]+n[0]*PB*v,YH_-HB*v,p[1]+n[1]*PB*v))+N_*o,V((t[0],0,t[1])),V((n[0]*PB/l,-HB/l,n[1]*PB/l)),N_
    local=lambda q,v:repere_plan(*fas(q,v))
    nq=K(10,24,72);QS=list(np.linspace(0,LQ,nq));cr=[(math.radians(18-122*i/K(3,5,10))) for i in range(K(3,5,10)+1)]
    prof=[(-.004,YH_),(0,YH_)]+[(PB*i/4,YH_-HB*i/4) for i in(1,2,3)]+[(PB-.017+.018*math.cos(a),YH_-HB+.004+.018*math.sin(a)) for a in cr]+[(.0,.915),(-.055,.930),(-.055,1.195)]
    ce=np.array([.01,1.06]);bouts=[math.pi/2*i/K(2,3,6) for i in range(K(2,3,6)+1)];rg=[(-.026*math.sin(t),1-.17*(1-math.cos(t))) for t in bouts[::-1]]+[(q,1) for q in QS[1:-1]]+[(LQ+.026*math.sin(t),1-.17*(1-math.cos(t))) for t in bouts];v=[]
    for q,k in rg:
        p,t,n=axe_(q)
        for w in prof:a_,y=ce+(np.array(w)-ce)*k;v.append((p[0]+n[0]*a_,y,p[1]+n[1]*a_))
    m_=len(prof);ajoute("Coque_pupitre","coque",v,[(i*m_+j,i*m_+(j+1)%m_,(i+1)*m_+(j+1)%m_,(i+1)*m_+j) for i in range(len(rg)-1) for j in range(m_)]+[tuple(range(m_))[::-1],tuple(range((len(rg)-1)*m_,len(rg)*m_))])
    # casquette claire à lèvre arrondie, jusqu'au pare-brise et à la baie de droite
    ES=np.linspace(-.55,cote(1.36,1.165),nq);col=[]
    for q,s_ in zip(QS,ES):
        p,t,n=axe_(q);e=nez(s_,1.165,-.085);l=[(e[0]*(1-f)+p[0]*f,y,e[2]*(1-f)+p[1]*f) for f,y in((0,1.165),(.12,1.183),(.35,1.206),(.65,1.226),(.88,1.236))]+[(p[0]+n[0]*a_,y,p[1]+n[1]*a_) for a_,y in((.004,1.239),(.022,1.239),(.033,1.236),(.040,1.229),(.0425,1.221),(.040,1.213),(.033,1.208),(-.002,1.207))];col.append((l,t))
    col[-1]=([(x,max(y,1.202),z) for x,y,z in col[-1][0]],col[-1][1])      # rien ne dépasse sous la pièce d'extrémité
    der=lambda c,d,k,s_:[(x-(d if s_<0 else 0),1.19+(y-1.19)*k if y>1.19 else y,z+(d if s_>0 else 0)) for x,y,z in c[0]]      # bouts arrondis puis fermés
    bt=((.004,.97),(.008,.88),(.011,.72),(.0125,.05));lg=[der(col[0],d,k,-1) for d,k in bt[::-1]]+[c[0] for c in col]+[der(col[-1],d,k,1) for d,k in bt];nappe("Capot","paroi",[list(x) for x in zip(*lg)],lambda p:(-1,.3,0) if p[0]<min(c[0] for c in col[0][0])-.001 else (0,1,0) if p[1]>1.2215 else(0,-1,.2) if 1.2<p[1]<1.2125 else(0,.6,1),False)
    # pièce d'extrémité moulée, du pupitre à la baie de droite : elle coiffe la tranche de la casquette
    p,t,n=axe_(LQ);bc=sorted((x,y) for x,y,_ in col[-1][0][:6]);hc=lambda x:float(np.interp(x,[a for a,_ in bc],[b for _,b in bc]))+.0022;zw=max(q[2] for q in col[-1][0]);
    A_,B_t=p+n*.047-t*.04,p+n*.047+t*.016;pb=Polygon([tuple(A_),tuple(B_t),(1.125,max(B_t[1],zw+.02)),(1.125,1.20),(.80,1.20)]).buffer(-.022).buffer(.022,quad_segs=K(2,5,14))
    galette("Capot_bout","paroi",pb,lambda x,z,o:(x,1.186+o,z),.062,.012)
    fente=lambda i0,i1,j,k0,k1:nappe("Aerateurs","joint",[[tuple(V(col[i][0][j])*(1-k)+V(col[i][0][j+1])*k+V((0,.0012,0))) for i in range(i0,i1)] for k in(k0,k1)],DESSUS,False)
    if N:
        fente(int(nq*.12),int(nq*.40),1,.2,.55);fente(int(nq*.62),int(nq*.90),1,.2,.55)
        for i in list(range(int(nq*.12),int(nq*.40)))+list(range(int(nq*.62),int(nq*.90))):
            for h in(0,.5):a_,b_=[V(col[i][0][j])*(1-h)+V(col[min(i+1,nq-1)][0][j])*h for j in(1,2)];tube("Aerateurs_lames","coque",[tuple(a_.lerp(b_,.23)+V((0,.002,0))),tuple(a_.lerp(b_,.52)+V((0,.002,0)))],.0016,4)
    # afficheurs encastrés : cadre moulé, dalle en verre, vis
    def dalle(nom,q,v,w,h,reg,bordure=.011,ep=.011,vis=False):
        p=local(q,v);X,Y,N_=fas(q,v)[1:];galette("Cadres_afficheurs","joint",R(-w/2-bordure,w/2+bordure,-h/2-bordure,h/2+bordure,.012),p,ep,.004);a,b,c,d=reg
        nappe(nom,"tableau",[[p(x,y,ep+.0008) for x in(-w/2,w/2)] for y in(-h/2,h/2)],lambda _,n=N_:tuple(n),(a/2048,b/1024,c/2048,d/1024));galette("Filets_afficheurs","coque",R(-w/2-bordure-.006,w/2+bordure+.006,-h/2-bordure-.006,h/2+bordure+.006,.016),p,.003,.0015)
        if vis:
            for x in(-w/2-bordure*.5,w/2+bordure*.5):
                for y in(-h/2-bordure*.5,h/2+bordure*.5):tour("Vis_cabine","alu",p(x,y,ep-.0005),N_,[(0,.0032),(.0012,.0030),(.0016,.0018)],K(5,8,14))
    dalle("Ecran_1",.125,.50,.125,.199,(4,4,386,616));dalle("Ecran_2",.415,.52,.262,.1965,(400,0,1200,600),.017,.015,True);dalle("Ecran_3",1.015,.49,.133,.2055,(1214,4,1646,676));dalle("Ecran_4",1.225,.42,.150,.1276,(1660,0,2048,330),.014,.022,True)
    def cadran(nom,q,v,r_,i,carre=False):
        p=local(q,v);X,Y,N_=fas(q,v)[1:];o=p(0,0,0);hc_=.0078 if N else .015      # la coque à grosses facettes de l'Éco recouvrirait le cadran
        if carre:galette("Cadres_afficheurs","joint",R(-r_*1.16,r_*1.16,-r_*1.16,r_*1.16,.008),p,.007,.003)
        k=K(10,20,48);tour("Cadrans_corps","joint",o,N_,[(0,r_*1.12),(.007,r_*1.12),(.0072,r_)],k);tube("Cadrans_lunettes","coque" if carre else "alu",[p(r_*1.06*math.cos(2*math.pi*j/k),r_*1.06*math.sin(2*math.pi*j/k),.0085) for j in range(k)],.0028,K(3,5,10),True)
        pts=[(math.cos(2*math.pi*j/k),math.sin(2*math.pi*j/k)) for j in range(k)];ajoute(nom,"tableau",[p(r_*x,r_*y,hc_) for x,y in pts],[tuple(range(k))]);SENS[nom]=lambda _,n=N_:tuple(n);UV.setdefault(nom,[]).extend((p(r_*x,r_*y,hc_),((350*i+170+168*x)/2048,1-(850+168*y)/1024)) for x,y in pts)
    cadran("Cadran_1",.665,.27,.036,0,True);cadran("Cadran_2",.775,.33,.036,1);cadran("Cadran_3",.755,.70,.036,2)
    # boutons lumineux : collerette chromée, cabochon bombé, pictogramme
    def bouton(p,N_,Y,c,pic=None,r_=.0118):
        if N==0:tour("Boutons_"+c,c,p,N_,[(0,r_*1.15),(.007,r_*.85)],5);return
        k=K(6,12,32);tour("Collerettes","alu",p,N_,[(0,r_*1.38),(.0022,r_*1.36),(.0036,r_*1.22),(.0036,r_*1.04)],k);tour("Boutons_"+c,c,p,N_,[(0,r_),(.0052,r_),(.0068,r_*.94),(.0076,r_*.80),(.0080,r_*.45)],k)
        if pic is not None and N:
            Y=V(Y);X=Y.cross(V(N_)).normalized();f=repere_plan(p,X,Y,N_);a_=r_*.62;x0,y0=8+(pic%4)*110,8+(pic//4)*110;nappe(f"Picto_{pic}","marques",[[f(x,y,.0084) for x in(-a_,a_)] for y in(-a_,a_)],lambda _,n=N_:tuple(n),(x0/1024,y0/1024,(x0+94)/1024,(y0+94)/1024))
    for q,v,c in((.630,.70,"tcouleur"),(.672,.70,"urgence"),(1.375,.30,"urgence"),(1.375,.52,"tcouleur"),(1.375,.74,"touche"),(1.420,.24,"touche"),(1.420,.46,"touche"),(1.420,.68,"touche")):p,X,Y,N_=fas(q,v);bouton(p,N_,Y,c)
    for q,c in((.345,"rouge"),(.485,"pmr")):p,X,Y,N_=fas(q,.055);tour("Voyants_"+c,c,p,N_,[(0,.0045),(.002,.0045),(.0035,.003)],K(6,10,18))
    # tablette de commande à droite : rebord noir arrondi, plaque sérigraphiée
    bas_=[tuple(axe_(q)[0]+axe_(q)[2]*.062) for q in np.linspace(.70,LQ+.02,24)];TB=Polygon(bas_+[*lisse([(.700,1.420),(.672,1.488),(.600,1.522),(.500,1.518),(.418,1.455),(.335,1.300),(.250,1.125),(.172,.965),(.140,.880),(.170,.815)],10)]).buffer(-.03).buffer(.055,quad_segs=K(2,4,12)).buffer(-.025,quad_segs=K(2,4,12)).simplify(.0006);TN=V((-.02,1,.07)).normalized()
    ty=lambda x,z,o=0:(x,.932-.07*(z-1.1)+.02*(x-.4)+o,z);sous=lambda x,z,o:ty(x,z,-o)
    galette("Tablette_rebord","coque",TB,lambda x,z,o:ty(x,z,o-.024),.024,.013);galette("Tablette_rebord","coque",TB,lambda x,z,o:ty(x,z,-.024-o),.024,.016)
    a0,a1,c0,c1=CO.TABLETTE;b0,b1,d0,d1=CO.CONSOLE;lt=int((a1-a0)*CO.PX);lc=int((b1-b0)*CO.PX);wt=lt+lc+8;ht=max(int((c1-c0)*CO.PX),int((d1-d0)*CO.PX))
    dispo=TB.buffer(-.020).difference(Polygon([tuple(axe_(q)[0]+axe_(q)[2]*a_) for q,a_ in[(q,.112) for q in np.linspace(.5,LQ+.2,24)]+[(q,-.3) for q in np.linspace(LQ+.2,.5,12)]]).buffer(0));dispo=max(getattr(dispo,"geoms",[dispo]),key=lambda g:g.area).buffer(-.012).buffer(.012,quad_segs=K(2,4,10)).simplify(.0005)
    galette("Plaque_tablette","plaque",dispo,ty,.0022,.001);UV["Plaque_tablette"]=lambda p:((p[0]-a0)*CO.PX/wt,1-(p[2]-c0)*CO.PX/ht)
    for a_,b_,c,pic,_ in CO.BOUTONS:bouton(ty(*CO.lieu(a_,b_),.0022),TN,(CO.D[0],0,CO.D[1]),c,pic)
    for a_,b_,h,_ in CO.LEVIERS:
        p=ty(*CO.lieu(a_,b_),.0022);k=K(8,14,36);tour("Leviers_embase","alu",p,TN,[(0,.026),(.003,.0255),(.005,.022),(.005,.019)],k);tour("Leviers","joint",p,TN,[(0,.019),(.007,.0185),(.010,.015),(.013,.0155),(.016,.012),(.019,.0125),(.022,.0065),(h,.0055),(h+.002,.009),(h+.010,.0115),(h+.020,.0115),(h+.026,.008),(h+.028,.003)],k)
    p=ty(*CO.lieu(*CO.ARRET),.0022);k=K(8,16,40);tour("Arret_plaque","tcouleur",p,TN,[(0,.030),(.002,.030),(.003,.029)],k);tour("Arret_col","joint",p,TN,[(.003,.017),(.018,.0165),(.018,.012)],k);tour("Arret_urgence","urgence",p,TN,[(.017,.015),(.019,.0205),(.024,.0225),(.031,.0225),(.037,.020),(.040,.014),(.041,.005)],k)
    # habillage clair à droite et jambage sous la tablette
    ext_=[tuple(axe_(q)[0]-axe_(q)[2]*.020) for q in np.linspace(.98,LQ,12)];hd=Polygon(ext_+[(1.105,1.345),(1.105,.92),(.80,.62)]).buffer(-.02).buffer(.02,quad_segs=K(1,3,8));galette("Capot_jupe","paroi",hd.intersection(pb.buffer(-.012)),lambda x,z,o:(x,1.14+o,z),.066,.002);galette("Habillage_droit","paroi",hd,lambda x,z,o:(x,SOL+o,z),1.160-SOL,.006)
    galette("Jambage","paroi",Polygon([(.40,1.02),(.60,1.00),(.80,1.20),(.80,1.33),(.56,1.33)]).buffer(.03,quad_segs=K(1,3,8)),lambda x,z,o:(x,SOL+o,z),.52,.01)
    nappe("Tablier","sombre",[[(x,y,z) for x,z in((-1.08,.60),(-.55,.54),(.30,.54),(.44,.80),(.50,1.02))] for y in(SOL,.92)],lambda p:(-.4 if p[0]>.3 else 0,0,1),False)
    galette("Tablette_gauche","paroi",Polygon([(x,z) for x,_,z in[nez(q,1.05,-.07) for q in np.linspace(-cote(.79,1.05),-.50,K(8,16,30))]]+[(-.50,.79)]).buffer(-.03).buffer(.026,quad_segs=K(1,3,8)),lambda x,z,o:(x,SOL+o,z),1.06-SOL,.016)
    # combiné posé dans un berceau vissé sur l'habillage de droite
    T_=V((.574,.819,0));X=V((.819,-.574,0));N_=V((0,0,1));c=V((.905,1.005,1.345));pl=repere_plan(c,X,T_,N_)
    galette("Berceau","coque",R(-.043,.043,-.105,.105,.018),pl,.020,.006)
    for y in(-.074,.074):galette("Berceau","coque",R(-.034,.034,y-.024,y+.024,.012),lambda x,y_,o:pl(x,y_,o+.018),.018,.005)
    for x,y in((-.028,0),(.028,0)):tour("Vis_cabine","alu",pl(x,y,.0198),N_,[(0,.005),(.0015,.0048),(.002,.003)],K(5,8,16))
    fuseau("Combine","joint",c+N_*.058,X,T_,N_,[(-.112,.014,.010,-.002),(-.106,.024,.018,-.004),(-.082,.0275,.022,-.005),(-.056,.024,.017,.002),(-.030,.0185,.0125,.007),(.030,.0185,.0125,.007),(.056,.024,.017,.002),(.082,.0275,.022,-.005),(.106,.024,.018,-.004),(.112,.014,.010,-.002)],.62)
    a_=V(pl(0,-.110,.055));b_=V(pl(.030,-.095,.012));k=K(8,30,190);cd=[]
    for i in range(k+1):f=i/k;y=a_.lerp(b_,f)+V((.012*math.sin(math.pi*f)-.034*math.sin(2*math.pi*f),-.26*math.sin(math.pi*f)**.8,.012*math.sin(math.pi*f)));w=(.0075 if N>1 else 0)*min(1,8*f,8*(1-f));cd.append(tuple(y+V((math.cos(i*1.05)*w,0,math.sin(i*1.05)*w))))
    tube("Cordon","joint",cd,.0022 if N>1 else .006,K(3,4,6))
    # console latérale gauche : meuble arrondi, plaque sérigraphiée, panneau incliné, manipulateur
    galette("Console_gauche","console",R(-1.10,-.70,.80,2.02,.05),lambda x,z,o:(x,SOL+o,z),.55,.020);dc=lambda x,z,o:(x,.90+o,z);galette("Plaque_console","plaque",R(-1.052,-.748,1.15,1.95,.02),dc,.0022,.001);UV["Plaque_console"]=lambda p:((lt+8+(p[0]-b0)*CO.PX)/wt,1-(p[2]-d0)*CO.PX/ht)
    H_=(0,1,0);yz=(0,0,1);z9=.9022
    for x,z in((-.985,1.205),(-.835,1.205),(-.985,1.335),(-.835,1.335)):
        for i,k in enumerate((-.036,0,.036)):bouton((x+k,z9,z),H_,yz,("touche","tcouleur","tbleu")[(i+int(z*10))%3] if i==1 else "touche",[4,11,8,3][(i+int(x*-20))%4],.0095)
    for i in range(30):x,z=-1.012+(i%6)*.0365,1.535+(i//6)*.0365;galette("Clavier","anth" if i%7 else "tcouleur",R(x,x+.030,z,z+.030,.004),lambda a,b,o:dc(a,b,o+.002),.008,.0025) if i%7 else galette("Clavier_jaune","tcouleur",R(x,x+.030,z,z+.030,.004),lambda a,b,o:dc(a,b,o+.002),.008,.0025)
    for i in range(8):x=-1.018+i*.029;galette("Disjoncteurs","joint",R(x,x+.024,1.845,1.895,.003),lambda a,b,o:dc(a,b,o+.002),.014,.003);bloc("Disjoncteurs_leviers","manuel",x+.008,x+.016,.915,.926,1.862,1.872)
    c=V((-.905,1.005,.865));Y=V((0,-.866,.5));N_=V((0,.5,.866));p=repere_plan(c,(1,0,0),Y,N_);galette("Panneau_incline","console",R(-.190,.190,-.135,.150,.028),p,.032,.010);p2=lambda x,y,o:p(x,y,o+.032);galette("Panneau_incline_plaque","tablette",R(-.168,.168,-.112,.105,.016),p2,.002,.001)
    galette("Etiquette_rame","alu",R(.010,.152,-.066,-.022,.004),p2,.0032,.001);nappe("Etiquette_texte","tableau",[[p2(x,y,.0038) for x in(.016,.146)] for y in(-.0618,-.0262)],lambda _:(0,.5,.866),(1070/2048,700/1024,1510/2048,820/1024))
    for i,(x,y,cc) in enumerate(((-.135,-.07,"touche"),(-.090,-.07,"touche"),(-.045,-.07,"pmr"),(-.135,-.015,"touche"),(-.090,-.015,"tbleu"),(-.045,-.015,"touche"),(-.135,.045,"urgence"),(-.080,.045,"touche"),(-.025,.045,"touche"),(.030,.045,"tcouleur"),(.085,.045,"touche"))):bouton(p2(x,y,.002),N_,Y,cc,i%12)
    c=(-.775,.90,1.06);galette("Manipulateur_socle","joint",R(-.825,-.725,.985,1.125,.016),dc,.012,.004);tour("Manipulateur_soufflet","joint",c,H_,[(.012,.036)]+[(.014+i*.0052,(.036-.0021*i)*(1 if i%2 else .88)) for i in range(K(4,8,12))]+[(.078,.010)],K(8,14,32));B_x=V((1,0,0));Tm=V((0,.985,-.17)).normalized();Wm=V((0,.17,.985))
    tube("Manipulateur_tige","alu",[(-.775,.965,1.06),(-.775,1.0,1.055)],.007,K(5,8,14));fuseau("Manipulateur","joint",(-.775,.992,1.056),B_x,Tm,Wm,[(0,.012,.012,0),(.008,.016,.018,0),(.030,.0165,.021,.002),(.055,.0155,.019,-.001),(.078,.019,.023,-.004),(.098,.0205,.026,-.010),(.112,.017,.020,-.013),(.118,.008,.010,-.014)],.75);tour("Manipulateur_gachette","urgence",V((-.775,.992,1.056))+Tm*.115+Wm*-.013,Tm,[(0,.006),(.005,.0058),(.007,.004)],K(6,10,18))
    # siège : dossier monobloc à épaules et appui-tête intégré
    sx,sz=-.12,1.72;an=.17;t=V((0,math.cos(an),math.sin(an)));w=V((0,-math.sin(an),math.cos(an)));o=V((sx,.86,sz+.22));kh=[0,.04,.12,.32,.52,.62,.70,.76,.90,.96,.985,1.0]
    fw=pente(list(zip(kh,(.17,.215,.235,.255,.250,.215,.160,.142,.138,.124,.104,.045))));fd=pente(list(zip(kh,(.045,.065,.075,.080,.078,.070,.064,.062,.058,.047,.034,.006))));sg=K(10,18,44);hh=np.sin(np.linspace(0,math.pi/2,K(8,18,56)));v=[];pw=lambda c,e:math.copysign(abs(c)**e,c)
    for h in hh:
        for i in range(sg):a=2*math.pi*i/sg;x=pw(math.cos(a),.55)*fw(h);d=pw(math.sin(a),.55)*fd(h);d+=.034*max(0,1-(x/(fw(h)*.80))**2)*(d<0)*min(1,h*6)*(1-.5*(h>.72));v.append(o+V((x,0,0))+t*h+w*(d+.05*math.sin(h*3)))
    ajoute("Siege_conducteur","siege",v,[(j*sg+i,j*sg+(i+1)%sg,(j+1)*sg+(i+1)%sg,(j+1)*sg+i) for j in range(len(hh)-1) for i in range(sg)]+[tuple(range(sg)),tuple(range(len(v)-sg,len(v)))])
    dev=lambda x,h,e=.004:o+V((x,0,0))+t*h+w*(-fd(h)+.034*max(0,1-(x/(fw(h)*.80))**2)*(1-.5*(h>.72))+.05*math.sin(h*3)-e)
    if N:
        for c in(-1,1):tube("Siege_passepoil","joint",[tuple(dev(c*fw(h)*.80,h)) for h in np.linspace(.08,.95,K(4,12,30))],.004,K(3,4,6))
        for h in(.42,.71):tube("Siege_passepoil","joint",[tuple(dev(x,h)) for x in np.linspace(-fw(h)*.8,fw(h)*.8,K(3,8,16))],.004,K(3,4,6))
    coussin("Assise","assise",(sx,.80,sz-.05),(.255,.072,.27),e=.28);coussin("Assise","assise",(sx-.215,.835,sz-.03),(.045,.055,.23),e=.4);coussin("Assise","assise",(sx+.215,.835,sz-.03),(.045,.055,.23),e=.4)
    tour("Pied_siege","joint",(sx,SOL,sz),(0,1,0),[(0,.21),(.03,.19),(.05,.09),(.32,.08),(.36,.18)]);bloc("Glissieres","alu",sx-.22,sx+.22,.70,.73,sz-.24,sz+.22)
    # accoudoir moulé, cadre métallique, molette de commande
    cx,cz=sx+.345,sz-.05;fa=lambda x,z,o:(cx+x,.905+o-.02*(z<-.1)*0,cz+z);galette("Accoudoir","console",R(-.060,.060,-.215,.215,.045),fa,.105,.024);galette("Accoudoir","console",R(-.050,.050,-.200,.205,.040),lambda x,z,o:fa(x,z,-o),.050,.030);galette("Accoudoir_support","joint",R(-.145,-.045,.07,.16,.015),lambda x,z,o:fa(x,z,o-.03),.05,.008)
    ft=lambda x,z,o:fa(x,z,o+.105);galette("Accoudoir_cadre","alu",R(-.046,.046,-.182,.020,.018),ft,.004,.0018);galette("Accoudoir_creux","joint",R(-.038,.038,-.174,.012,.012),ft,.0046,.0004);p=ft(0,-.085,.0046);tour("Accoudoir_molette","joint",p,(0,1,0),[(0,.027),(.006,.0265),(.008,.022),(.013,.021),(.020,.0245),(.028,.0255),(.036,.0235),(.042,.017),(.0445,.007)],K(8,16,40));bouton(ft(0,-.020,.0046),(0,1,0),(0,0,1),"touche",3,.0095)
    # repose-pieds : marches striées dans un cadre tubulaire
    for y,z in((SOL+.055,1.04),(SOL+.125,.95),(SOL+.195,.86)):
        galette("Repose_pieds","joint",R(.02,.29,z-.045,z+.045,.012),lambda x,z_,o,y=y:(x,y-.022+o,z_),.022,.005)
        for i in range(K(0,3,6)):bloc("Repose_pieds_stries","coque",.035,.275,y,y+.0025,z-.034+i*.0125,z-.029+i*.0125)
    for x in(.010,.300):barre("Repose_pieds_cadre","alu",[(x,SOL+.008,1.10),(x,SOL+.045,1.10),(x,SOL+.215,.815),(x,SOL+.03,.80)],.0085,.03)
    if N:tube("Montant_cabine","alu",[nez(-S0+.03,y,-.105) for y in np.linspace(1.08,2.72,K(2,6,14))],.013,K(4,8,14))
    # grande grille à persiennes et appareillage, en biais derrière le conducteur à gauche
    n_=K(8,16,22);NG=(.514,0,-.857);avant=lambda x,y,o:(x+NG[0]*o,y,2.31+(x+.60)*.6+NG[2]*o);fen=[R(-1.06,-.65,1.32+i*1.18/n_,1.32+(i+.50)*1.18/n_,.008) for i in range(n_)]
    panneau([],("Grille_cabine","paroi",None,.02),R(-1.10,-.60,.50,2.62,.02),avant,unary_union(fen),.012);panneau([],("Grille_fond","joint",None,.004),R(-1.08,-.62,1.30,2.55),avant,None,0);ajoute("Armoire","paroi",[(-.60,SOL,2.31),(-.60,2.62,2.31),(-.60,2.62,2.33),(-.60,SOL,2.33)],[(0,1,2,3)])
    for i in range(n_):y=1.32+(i+.25)*1.18/n_;panneau([],("Lames","alu",None,.014),R(-1.06,-.65,y-.004,y+.010),avant,None,0)
    for i in range(8):
        x=-1.04+(i%4)*.11;y=1.0+(i//4)*.13;galette("Prises","tablette",R(x+.004,x+.072,y,y+.070,.010),lambda a,b,o:avant(a,b,o+.02),.008,.003);p=avant(x+.038,y+.035,.028)
        if i%3:bouton(p,NG,(0,-1,0),("touche","urgence","tcouleur")[i%3],None,.010)
        else:tour("Prises_douille","joint",p,NG,[(0,.022),(.003,.022),(.004,.019),(.001,.018)],K(8,14,28))
    if N:
        for i in range(K(0,5,12)):x=-1.02+i*.032;tube("Faisceau","cable",[avant(x,.93,.02),avant(x+.01,.80,.07-.01*(i%3)),avant(x+.02*(i%2),.60,.07),avant(x,.46,.02)],.009,K(3,4,8))
    for k in("Grille_cabine","Grille_fond","Lames","Prises"):SENS[k]=lambda p:NG
    # rétroviseurs intérieurs orientés vers le siège, à cadre noir
    for x,y,z,a,b,g in((-.80,2.24,1.18,.125,.085,.45),(.06,2.42,1.02,.27,.080,.0),(.84,2.30,1.26,.165,.115,-.45)):
        X=V((math.cos(g),0,-math.sin(g)));Y=V((0,.985,-.17));Z_=X.cross(Y).normalized();Z_=Z_ if Z_.z>0 else -Z_;c=V((x,y,z));coussin("Retro_interieur","joint",c,(a+.012,b+.012,.022),(X,Y,Z_),.25)
        o_=R(-a,a,-b,b,.03);panneau([],("Retro_glace","miroir",None,.0225),o_,lambda p,q,e,c=c,X=X,Y=Y,Z_=Z_:tuple(c+X*p+Y*q+Z_*e),None,0);tube("Retro_interieur","joint",[tuple(c-Z_*.02),(x,y+.10,z-.05),(x,2.92,z+.10)],.009,K(3,6,10))
    SENS["Retro_glace"]=lambda p:(0,0,1);tube("Cordon_store","joint",[(1.06,2.55,1.22),(1.08,1.35,.98)],.004,K(3,4,6))
# ================= flancs, portes, toit =================
VIT=(1.0,2.52)                                              # bas et haut des glaces
def flancs(z0,z1,baies,portes,bande,joints_):
    """baies = [(début, fin)], portes = [milieu], bande = (début, fin) de la surface noire."""
    for c in(-1,1):
        pos=lambda z,y,o,c=c:(c*(1.2+o-(.05*((.35-y)/.2)**2 if y<.35 else 0)),y,z)
        v=unary_union([R(a,b,*VIT,.12) for a,b in baies]);noir=unary_union([R(*bande,.92,2.65,.09)]+[R(d-.67,d+.67,.33,2.65,.04) for d in portes]);tr=unary_union([box(d-.65,.345,d+.65,2.615) for d in portes]) if portes else None
        ex=[k for k in P];panneau([("Vitres_flanc","verre",v,-.010),("Joint_glaces","joint",v.buffer(.034).union(unary_union([box(j-.005,.925,j+.005,2.645) for j in joints_]) if joints_ else Point(0,-9).buffer(.01)),-.002),("Bande_vitree","noir",noir,.0),("Bas_caisse","bas",box(-9,-1,99,.205),-.010)],
            ("Flanc","vert",None,0.),box(z0,.13,z1,HAUT),pos,tr,.05,("Embrasure","joint"),coupes=[[(z0,.24),(z1,.24)],[(z0,.3),(z1,.3)]])
        ti=unary_union([v.buffer(.03)]+[box(d-.66,.2,d+.66,2.7) for d in portes]);panneau([],("Garniture","creme",None,-OX),box(z0+.004,SOL,z1-.004,2.56),lambda z,y,o,c=c:(c*(1.2+o),y,z),ti,.015)
        ga=P["Garniture"][1];bz=[z0+.004,z1-.004]+[d+e for d in portes for e in(-.66,.66)];P["Garniture"][2][:]=[f for f in P["Garniture"][2] if not any(all(abs(ga[i][2]-b)<.001 for i in f) for b in bz)]      # pas de tranche claire aux portes ni aux bouts : elle perçait en pointillé
        for d in portes:
            panneau([],("Couvre_joint","joint",None,-.052),box(d-.74,.34,d+.74,2.64).difference(box(d-.632,.3,d+.632,2.60)),lambda z,y,o,c=c:(c*(1.2+o),y,z),None,0)
            plaque("Seuil","alu",[(c*x,SOL+.003,z) for x,z in((1.0,d-.64),(1.19,d-.64),(1.19,d+.64),(1.0,d+.64))]);ajoute("Linteau","creme",[(c*x,y,z) for x,y in((1.03,2.56),(1.145,2.50),(1.145,2.62)) for z in(d-.66,d+.66)],[(0,1,3,2),(2,3,5,4)])
            for s in(-1,1):       # habillage bas des montants, fixe
                z=d+s*.64;ajoute("Habillage_montant","creme",[(c*x,y,q) for q in(z,z+s*.045) for x,y in((1.0,SOL),(1.146,SOL),(1.146,1.05),(1.03,1.05),(1.0,.70))],[(0,1,2,3,4),(5,6,7,8,9),(0,4,9,5),(3,4,9,8),(2,3,8,7)])
    for n in("Vitres_flanc","Joint_glaces","Bande_vitree","Bas_caisse","Flanc"):SENS[n]=DEHORS
    SENS["Flanc"]=SENS["Bas_caisse"]=lambda p:(p[0],0,0) if abs(p[0])>1.187 or .21<p[1]<.36 else(0,0,p[2]-(z0+z1)/2) if min(p[2]-z0,z1-p[2])<.004 else(0,p[1]-1.5,0)      # tranches des bouts : vers le soufflet
    SENS["Garniture"]=COULOIR;SENS["Seuil"]=DESSUS;SENS["Couvre_joint"]=DEHORS
    if portes:SENS["Embrasure"]=lambda p:(0,0,d-p[2]) if abs((d:=min(portes,key=lambda q:abs(q-p[2])))-p[2])>.645 else(0,1.48-p[1],0)      # vers le milieu de la porte
FAIR=[(1.2,HAUT),(1.2,2.9),(1.19,3.0),(1.165,3.1),(1.12,3.18),(1.04,3.24),(.97,3.262),(.945,3.22),(.93,2.965)]
def toit(z0,z1,coffres,blanc=None):
    """blanc = recul où le carénage passe du blanc au vert (rien : tout blanc)."""
    zc_=z1 if blanc is None else blanc
    for c in(-1,1):
        f=FAIR if N else FAIR[:1]+FAIR[2:7:2]+FAIR[7:];n=len(f);[nappe(k,m,[[(c*x,y,z) for x,y in f] for z in(a,b)],DESSUS,False) for k,m,a,b in(("Carenage_toit","blanc",z0,zc_),("Carenage_vert","vert",zc_,z1)) if b-a>.01]
        for z in(z0,z1):ajoute("Bout_carenage"+("_vert" if z>zc_ or zc_==z0 else ""),"vert" if z>zc_ or zc_==z0 else "blanc",[(c*x,y,z) for x,y in f],[tuple(range(n))])
    zm=(z0+z1)/2;SENS["Bout_carenage"]=SENS["Bout_carenage_vert"]=lambda p:(0,0,p[2]-zm);SENS["Carenage_toit"]=SENS["Carenage_vert"]=lambda p:((abs(p[0])-1.06)*(1 if p[0]>0 else -1),p[1]-3.05,0)
    nappe("Pont_toit","pont",[[(x,2.965,z) for x in(-.94,.94)] for z in(z0,z1)],DESSUS,False)
    for zc,l,w,h in coffres:
        l,w,h=l*mm,w*mm,h*mm+.04;a,b=zc-l/2,zc+l/2;y0,y1=2.975,2.985+h
        if N:panneau([("Ouies","grille",unary_union([R(-w/2+.22,w/2-.22,z,z+.04) for z in np.arange(a+.09,b-.1,.113 if N==2 else .17)]),-.02)] if h>.2 else [],("Coffre","coffre",None,0.),R(-w/2,w/2,a,b,.06),lambda x,z,o,y1=y1:(x,y1+o,z),None,h)
        else:bloc("Coffre","coffre",-w/2,w/2,y0,y1,a,b)
        if N==2:
            for x in(-w/2+.05,w/2-.05):
                for z in(a+.08,b-.08):tour("Vis_toit","alu",(x,y1,z),(0,1,0),[(0,.014),(.006,.012)],6)
    if N:
        for x in(-.88,.88):tube("Cables_toit","cable",[(x,3.0,z0+.03),(x,3.0,z1-.03)],.022,K(3,4,6))
def vantaux(pre,parent,portes,k0,tour=None,pmr=()):
    k=k0;s=-1 if tour else 1
    for d in portes:
        for a,b,f in((d-.65,d,1),(d,d+.65,-1)):       # f = côté du bord de fermeture
            for c in(-1,1):
                k+=1;zc=(a+b)/2;e=bpy.data.objects.new(f"{pre}_Porte_{k}",None);bpy.context.collection.objects.link(e);e.parent=parent;bpy.context.view_layer.update();e.matrix_world.translation=B_((s*c*1.19,0,zc if not tour else L-zc));bpy.context.view_layer.update()
                pos=lambda z,y,o,c=c:(c*(1.198+o),y,z);g=unary_union([R(a+.10,b-.10,1.27,2.50,.055),R(a+.10,b-.10,.50,.93,.05)]);t=b-.018 if f>0 else a+.018
                panneau([("Vitre","verre",g,-.008),("Joint","joint",g.buffer(.032),-.001),("Diodes","ledp",box(t-.006,.62,t+.006,2.42),.003)],("Vantail","noir",None,0.),box(a+.004,.362,b-.004,2.608),pos,None,.0)
                panneau([],("Interieur","creme",None,-.045),box(a+.010,.368,b-.010,2.602),pos,g.buffer(.03),.0);ajoute("Tranche","joint",[pos(*q,o) for o in(0,-.045) for q in((a+.004,.362),(b-.004,.362),(b-.004,2.608),(a+.004,2.608))],[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)])
                fl=(lambda u0,u1:(u1,u0) if c>0 else(u0,u1));decal("Cartouche","cartouche",pos,*fl(a+.12,b-.12),1.02,1.175,DEHORS)
                if d in pmr and f<0:decal("Fauteuil","fauteuil",lambda z,y,o,c=c:(c*(1.198+o),y,z),*fl(b-.27,b-.13),1.27,1.45,DEHORS)
                bloc("Joint_fermeture","joint",*sorted((c*1.150,c*1.194)),.366,2.604,*sorted((d+f*.0002,d-f*.006)))
                formes.tour("Bouton","pmr",(c*1.140,1.10,t-f*.13),(-c,0,0),[(0,.034),(.012,.034),(.016,.026)],K(6,10,18))
                for n in("Vitre","Joint","Diodes","Vantail"):SENS[n]=DEHORS
                SENS["Interieur"]=COULOIR;vider(e.name,e,tour)
    q=0
    for i,d in enumerate(portes):
        for c in(-1,1):             # comble-lacune : rentré sous le seuil, sort de 12 cm
            q+=1;e=bpy.data.objects.new(f"{pre}_Marchepied_{q}",None);bpy.context.collection.objects.link(e);e.parent=parent;bpy.context.view_layer.update();e.matrix_world.translation=B_((s*c*1.19,.325,d if not tour else L-d));bpy.context.view_layer.update()
            x0,x1=sorted((c*.98,c*1.206));bloc("Tablette","alu",x0,x1,.310,.336,d-.62,d+.62)
            for i_ in range(K(0,4,9)):x=c*(1.0+.2*i_/8);bloc("Stries","alu",min(x,x+c*.008),max(x,x+c*.008),.336,.3395,d-.6,d+.6)
            vider(e.name,e,tour);x=e.location.x
            for im,v in((1,0),(24,.12)):e.location.x=x+s*c*v;e.keyframe_insert("location",index=0,frame=im)
            e.location.x=x
    return k
B_=lambda p:V((p[0],-p[2],p[1]))
# ================= salon =================
PROFIL=[(.535,.315),(.553,.375),(.525,.418),(.43,.428),(.25,.412),(.135,.408),(.09,.44),(.07,.51),(.045,.72),(.012,.925)]
PF=lisse(PROFIL,K(1,2,4)) if N else [PROFIL[i] for i in(0,1,2,5,6,9)];PA=[0]
for a,b in zip(PF,PF[1:]):PA.append(PA[-1]+math.dist(a,b))
def banc(zp,d,c,h0=POD):
    """Banquette de deux places, dossier dans le plan zp, tournée vers d (-1 = vers l'avant de la rame)."""
    T_=np.array(PF).T
    def pos(u,v,o):
        t,y=np.interp(v,PA,T_[0]),np.interp(v,PA,T_[1]);i=min(max(int(np.searchsorted(PA,v))-1,0),len(PF)-2);a,b=(PF[max(i-1,0)],PF[min(i+2,len(PF)-1)]) if N else(PF[i],PF[i+1]);l=math.dist(a,b);nt,ny=(b[1]-a[1])/l,-(b[0]-a[0])/l
        return(c*(.265+u),h0+y+ny*o,zp+d*(t+nt*o))

    H=PA[-1];W=.755;ds=H-.555;f="" if d<0 else "_ar";vs=[[(-.01,v),(W+.01,v)] for v in PA[1:-1]]
    dos=[R(u,u+.315,ds,H-.055,.05) for u in(.045,.395)];ass=R(.05,W-.05,.115,.47,.05);cs=[] if N==2 else [("Velours"+f,"velours",g,.015) for g in dos+[ass]]
    for kc,g in zip(("Coussin_dos","Coussin_dos","Coussin_assise"),dos+[ass]) if N==2 else[]:      # coussin rembourré : bord arrondi, léger bombé, d'une seule surface
        g=g.buffer(-.002,quad_segs=8);bd=g.exterior;r_=.013
        def gonfle(u,v,o,bd=bd):e=bd.distance(Point(u,v));k=min(e/r_,1);return pos(u,v,.0005+.013*math.sqrt(k*(2-k))+.007*(1-math.exp(-e/.05)))
        an=[g.buffer(-r_*k,quad_segs=8) for k in(.06,.2,.42,.7,1,1.6,2.6,4.5)];a0,b0,a1,b1=g.buffer(-.02).bounds
        panneau([],(kc+f,"velours",None,0.),g,gonfle,None,0,coupes=[list(a.exterior.coords) for a in an if not a.is_empty]+[[(a0,v),(a1,v)] for v in PA if b0<v<b1])
        def sens(p,d=d,h0=h0):i=min(max(next((i for i in range(len(PF)-1) if PF[i+1][1]>p[1]-h0 and PF[i][0]<.12),len(PF)-2),0),len(PF)-2);a,b=PF[i],PF[i+1];return(0,a[0]-b[0],d*(b[1]-a[1]))
        SENS["Coussin_dos"+f]=sens;SENS["Coussin_assise"+f]=lambda p,d=d:(0,1,.12*d)
    panneau(cs,("Coque"+f,"bois",None,0.),R(0,W,0,H,.055),pos,None,K(0,.035,.035),coupes=vs)
    if N:panneau([],("Coque"+f,"bois",None,-.035),R(0,W,0,H,.055),pos,None,0,coupes=vs)
    y0,y1=h0,h0+.40;x0,x1=c*.29,c*1.03;q=[(x0,y0,zp+d*.02),(x1,y0,zp+d*.02),(x1,y0,zp+d*.455),(x0,y0,zp+d*.455),(x0,y1,zp+d*.05),(x1,y1,zp+d*.05),(x1,y1,zp+d*.50),(x0,y1,zp+d*.50)]
    ajoute("Socle","anth",q,[(0,1,2,3),(4,5,6,7),(0,1,5,4),(2,3,7,6),(1,2,6,5),(3,0,4,7)])
    SENS["Velours"+f]=lambda p,d=d:(0,1,d)
    if N==0:SENS["Coque"+f]=SENS["Velours"+f]
def estrade(za,zb,cs=(-1,1)):
    for c in cs:
        e=[(1.03,za),(.42,za),(.275,za+.15),(.275,zb-.15),(.42,zb),(1.03,zb)];prisme("Estrade","sol",[(c*x,z) for x,z in(e if c>0 else e[::-1])],SOL,POD);tube("Nez_estrade","alu",[(c*(x-.004),POD-.004,z) for x,z in e],.012,K(3,4,6))
def mat_(x,z,m="inox",x2=.62,y0=SOL,y1=1.62):
    c=1 if x>0 else -1;barre("Barres_"+m,m,[(x,y0,z),(x,y1,z),(c*x2,2.60,z)],.0165,.25)
    if y0==SOL:tour("Embases","inox",(x,SOL,z),(0,1,0),[(0,.045),(.008,.043),(.012,.02)],K(5,8,14))
def carre(paires,marge=.60,cs=(-1,1)):
    """Banquettes dos à dos aux plans « paires », sur une même estrade."""
    estrade(paires[0]-marge,paires[-1]+marge,cs)
    for zp in paires:
        for c in cs:
            banc(zp-.012,-1,c);banc(zp+.012,1,c);mat_(c*.255,zp,"cuivre",.60,POD+.02,1.75)
            if N:barre("Barres_cuivre","cuivre",[(c*.30,1.42,zp-.10),(c*.30,1.60,zp-.02),(c*.30,1.60,zp+.02),(c*.30,1.42,zp+.10)],.013,.04)
def perche(z0_,z1_,c,y=1.16):
    """Appui « assis-debout » : cadre de chêne à pans coupés, garniture sombre, poignée ajourée."""
    m=(z0_+z1_)/2;h=.17;o=Polygon([(z0_+.12,y-h),(z1_-.12,y-h),(z1_,y-h*.25),(z1_,y+h*.45),(z1_-.14,y+h),(z1_-.36,y+h),(z1_-.42,y+h*.80),(z0_+.42,y+h*.80),(z0_+.36,y+h),(z0_+.14,y+h),(z0_,y+h*.45),(z0_,y-h*.25)]);fe=R(m-.17,m+.17,y+h*.42,y+h*.66,.018)
    pos=lambda z,q,e:(c*(.965-e+(q-y)*.10),q,z);panneau([("Appui_velours","velours",o.buffer(-.035,join_style=2).difference(fe.buffer(.02)),.012)],("Appui_bois","bois",None,0.),o,pos,fe if N else None,.028);panneau([],("Appui_dos","anth",None,-.028),o,pos,None,0)
    SENS["Appui_velours"]=SENS["Appui_bois"]=COULOIR
    for z in(z0_+.2,z1_-.2):bloc("Appui_pattes","inox",min(c*.98,c*1.035),max(c*.98,c*1.035),y-.05,y+.05,z-.02,z+.02)
def strapontin(z,c,ouvert):
    n="Strapontins";x=lambda q:c*(1.03-q);w=.205
    ajoute(n,"anth",[(x(a),y,z+q) for a,y,k in((.0,.74,1),(.11,.76,1),(.10,1.12,1),(.07,1.19,.8),(.0,1.19,.8)) for q in(-w*k,w*k)],[(0,2,4,6,8),(1,3,5,7,9)]+[(2*i,2*i+1,2*i+3,2*i+2) for i in range(4)])
    q=[(.10,.80),(.50,.83),(.52,.80),(.46,.765),(.12,.72)] if ouvert else [(.112,.74),(.15,.72),(.19,1.05),(.165,1.09),(.112,1.09)]
    ajoute(n,"anth",[(x(a),y,z+k*.2) for a,y in q for k in(-1,1)],[(0,2,4,6,8),(1,3,5,7,9)]+[(2*i,2*i+1,(2*i+3)%10,(2*i+2)%10) for i in range(5)])
    if N:coussin("Strapontin_garniture","velours",(x(.31),.822,z),(.17,.018,.165),e=.4) if ouvert else coussin("Strapontin_garniture","velours",(x(.105),.96,z),(.018,.13,.16),e=.4)
def main_montante(z,c):barre("Barres_cuivre","cuivre",[(c*1.03,.80,z),(c*.955,.80,z),(c*.955,1.95,z),(c*1.03,1.95,z)],.018,.07)
def valideur(x,z,f):
    mat_(x,z);bloc("Valideur","pnoir",x-.075,x+.075,1.12,1.48,z-.05,z+.05);nappe("Valideur_ecran","ecran",[[(x-.055,y,z+f*.052),(x+.055,y,z+f*.052)] for y in(1.44,1.30)],lambda p,f=f:(0,0,f),(0,.8,440/4096,1) if f<0 else(440/4096,.8,0,1));tour("Valideur_cible","pmr",(x,1.21,z+f*.05),(0,0,f),[(0,.035),(.004,.033)],K(6,10,18))
def sangles(z0_,z1_,x):
    for c in(-1,1):
        barre("Barres_inox","inox",[(c*x,2.61,z0_),(c*x,2.13,z0_+.02),(c*x,2.13,z1_-.02),(c*x,2.61,z1_)],.0165,.12)
        for z in np.arange(z0_+.3,z1_-.2,K(9,.42,.36)):
            tube("Sangles","joint",[(c*x,2.11,z),(c*x,1.96,z)],.009,K(3,4,5));tube("Sangles","joint",[(c*x,1.915+.045*math.cos(a),z+.034*math.sin(a)) for a in[i*2*math.pi/K(6,10,28) for i in range(K(6,10,28))]],.0075,K(3,5,8),True)
def salon(z0,z1,portes,bouts,ecrans):
    """Sol, plafond, portiques d'intercirculation ; bouts = plans des portiques, vers le salon (+1 ou -1)."""
    e=[];n=K(2,4,8)
    for z in np.linspace(z0,z1,max(6,int((z1-z0)*n))):e.append((.262+.27*max([0]+[math.cos(min(1,max(0,abs(z-d)-.45)/.55)*math.pi)*.5+.5 for d in portes]),float(z)))
    al=Polygon(e+[(-x,z) for x,z in e[::-1]]);panneau([("Allee","allee",al,.0)],("Sol","sol",None,0.),box(-1.035,z0,1.035,z1),lambda x,z,o:(x,SOL+o,z),None,0);SENS["Allee"]=SENS["Sol"]=DESSUS
    # corniche : panneau noir incliné, réglette lumineuse, plafond blanc
    for a,b,k,q in(((1.04,2.545),(.80,2.63),"Corniche","pnoir"),((.80,2.63),(.66,2.655),"Reglettes","lum")):
        for c in(-1,1):nappe(k,q,[[(c*a[0],a[1],z),(c*b[0],b[1],z)] for z in(z0,z1)],lambda p:(-p[0],-1,0),False)
    nappe("Plafond","plaf",[[(x,y,z) for x,y in((-.66,2.655),(-.55,2.685),(.55,2.685),(.66,2.655))] for z in(z0,z1)],BAS,False)
    for ne,z in enumerate(ecrans):
        for c in(-1,1):
            f=lambda t,q:(c*(1.04-.24*t-.012),2.545+.085*t-.014,z+q);w=.42;g=[(.12,-w),(.12,w),(.9,w),(.9,-w)];a,b=(w,-w) if c>0 else(-w,w);nappe("Ecrans","ecran",[[f(t,-a),f(t,-b)] for t in(.88,.14)],lambda p:(-p[0],-2,0),(0,0,1,.4) if ne%2==0 else(0,.4,1,.8))
    for z,s in bouts:              # s = sens vers le salon
        trou=R(-.80,.80,.0,2.30,.30).union(box(-.80,0,.80,1.2));co=[("Cadre_portique","creme",trou.buffer(.045),.018),("Joues_portique","creme",box(-1.03,0,-.0,1.55).union(box(0,0,1.03,1.55)),.004)]
        panneau(co,("Portique","pnoir",None,0.),box(-1.035,SOL,1.035,2.69),lambda x,y,o,z=z,s=s:(x,y,z+s*(.07+o)),trou,.07,("Tunnel","creme"))
        for c in(-1,1):
            q=R(c*.915-.095,c*.915+.095,.98,1.50,.05);k="" if s>0 else "_ar";SENS["Coussinet"+k]=SENS["Coussinet_bois"+k]=lambda p,s=s:(0,0,s);panneau([("Coussinet"+k,"velours",q.buffer(-.016),.03)],("Coussinet_bois"+k,"bois",None,.022),q,lambda x,y,o,z=z,s=s:(x,y,z+s*(.07+o)),None,0)
            barre("Barres_inox","inox",[(c*.83,.55,z+s*.07),(c*.80,.55,z+s*.15),(c*.80,2.02,z+s*.15),(c*.66,2.63,z+s*.24)],.0165,.12)
def bout(z,s):
    """Cadre noir au bout de la caisse, vers le soufflet."""
    t=R(-.80,.80,.0,2.30,.30).union(box(-.80,0,.80,1.2));panneau([],("Bout_caisse","joint",None,0.),Polygon([(-1.19,.14),(1.19,.14),(1.19,2.96),(-1.19,2.96)]),lambda x,y,o,z=z:(x,y,z),t.intersection(box(-9,SOL,9,9)),0)
# ================= dessous =================
def dessous(z0,z1,bogie=None):
    nappe("Plancher_Chassis","tole",[[(x,.322,z) for x in(-1.13,1.13)] for z in(z0+.01,z1-.01)],BAS,False);zones=[(z0+.15,z1-.15)] if bogie is None else [(z0+.15,bogie-1.12),(bogie+1.12,z1-.15)]
    for a,b in zones:
        if b-a<.4:continue
        for c in(-1,1):bloc("Longerons_Chassis","fer",min(c*.90,c*1.0),max(c*.90,c*1.0),.20,.32,a,b)
        k=max(1,round((b-a)/1.1));p=(b-a)/k
        for i in range(k):
            x=.42 if i%2 else -.40;bloc("Coffres_Chassis","tole",x-.33,x+.33,.17,.318,a+p*i+.12,a+p*(i+1)-.12);bloc("Traverses_Chassis","fer",-.9,.9,.24,.318,a+p*i-.03,a+p*i+.03)
            if N==2:
                for u in(-.29,.29):
                    for v in(a+p*i+.16,a+p*(i+1)-.16):tour("Vis_Chassis","alu",(x+u,.17,v),(0,-1,0),[(0,.012),(.006,.01)],6)
        if N:
            for j in range(K(0,2,5)):x=-.03+j*.026;tube("Cables_Chassis","cable",[(x,.29,a),(x,.285,(a+b)/2),(x,.29,b)],.010,K(3,4,6))
            tube("Tuyau_Chassis","roue",[(.83,.27,a),(.83,.27,b)],.014,K(3,4,6))
def bogies(zb):
    for s in(-1,1):
        z=zb+s*.50
        for c in(-1,1):
            tour("Roues_Chassis","roue",(c*.665,.28,z),(c,0,0),[(0,.20),(.0,.300),(.028,.306),(.036,.284),(.14,.278),(.142,.20),(.10,.18),(.10,.07),(.15,.06)],K(10,18,30))
            if N:tour("Disques_Chassis","roue",(c*.845,.28,z),(c,0,0),[(0,.06),(0,.16),(.022,.16),(.022,.06)],K(8,14,24));bloc("Etriers_Chassis","fer",min(c*.835,c*.885),max(c*.835,c*.885),.36,.47,z-.06,z+.06)
            coussin("Boites_Chassis","fer",(c*.93,.28,z),(.055,.09,.10),e=.4)
            if N:
                for q in(-1,1):tube("Ressorts_Chassis","ressort",[(c*.93+.032*math.cos(i*2*math.pi/K(4,5,6)),.36+.10*i/K(8,15,18),z+q*.13+.032*math.sin(i*2*math.pi/K(4,5,6))) for i in range(K(8,15,18)+1)],.008,K(3,3,4))
        tube("Essieux_Chassis","fer",[(-.68,.27,z),(.68,.27,z)],.038,K(5,8,14))
    for c in(-1,1):
        bloc("Chassis_bogie_Chassis","fer",min(c*.875,c*.985),max(c*.875,c*.985),.19,.30,zb-.78,zb+.78);bloc("Patins_Chassis","fer",c*.7175-.045,c*.7175+.045,.03,.11,zb-.27,zb+.27)
        for q in(-1,1):bloc("Patins_Chassis","fer",c*.7175-.02,c*.7175+.02,.11,.24,zb+q*.2-.02,zb+q*.2+.02)
        tour("Moteurs_Chassis","tole",(c*.42,.225,zb-.25),(0,0,1),[(0,.05),(0,.085),(.5,.085),(.5,.05)],K(8,12,20));coussin("Reducteurs_Chassis","fer",(c*.42,.23,zb+c*.50),(.10,.09,.13),e=.5)
    for q in(-.38,.38):bloc("Traverses_bogie_Chassis","fer",-.9,.9,.16,.27,zb+q-.05,zb+q+.05)
def pantographe(z):
    y0=3.02+.14;yg=y0+(5.5-y0)*.47;t=lambda a,b,r,n="Pantographe",m="panto":tube(n,m,[a,b],r,K(4,6,10))
    for s in(-1,1):
        t((s*.45,y0,z-.62),(s*.45,y0,z+.62),.028);t((-.47,y0,z+s*.5),(.47,y0,z+s*.5),.028)
        for q in(-1,1):tour("Isolateurs","isol",(s*.45,2.97,z+q*.45),(0,1,0),[(0,.03),(.02,.05),(.045,.032),(.07,.05),(.095,.032),(.12,.05),(.15,.03)] if N else [(0,.045),(.15,.045)],K(5,8,14))
    t((0,y0,z-.43),(0,yg,z+.52),.05);t((.16,y0,z-.17),(.05,yg-.09,z+.48),.02);t((-.17,yg,z+.52),(.17,yg,z+.52),.035);tour("Pantographe","panto",(-.2,y0+.03,z-.43),(1,0,0),[(0,.06),(.4,.06)],K(6,10,16))
    for s in(-1,1):
        t((s*.13,yg,z+.52),(s*.32,5.44,z-.17),.024);t((s*.32,5.44,z-.31),(s*.32,5.44,z-.03),.018);u=z-.17+s*.14
        tube("Archet","bande",[(-.92,5.30,u),(-.84,5.42,u),(-.72,5.51,u),(-.6,5.53,u),(.6,5.53,u),(.72,5.51,u),(.84,5.42,u),(.92,5.30,u)],.022,K(3,5,8))
        for q in range(K(1,2,3)):tube("Ressorts_pantographe","alu",[(s*.09+q*.02*s,y0+.02,z-.40),(s*.09+q*.02*s,y0+.05,z+.15)],.012,K(3,4,6))
    t((-.32,yg+.5*(5.44-yg),z+.17),(.32,yg+.5*(5.44-yg),z+.17),.016)
# ================= assemblage =================
rame=noeud("Citadis",0);CA=[(0,7.569),(7.830,12.615),(12.876,19.140),(19.401,26.622),(26.883,33.147),(33.408,38.193),(38.454,L)];ART=[7.699,12.745,19.270,26.752,33.278,38.323]
no=[noeud(f"Caisson_{i+1}",(a+b)/2,rame) for i,(a,b) in enumerate(CA)];so=[noeud(f"Soufflet_{i+1}",z,rame) for i,z in enumerate(ART)];C0=L/2;JEU=.035   # jour réel entre caisses : 33 cm, sinon les angles se touchent en courbe avec une pente
NOMS=["Av","C2","C3","C4","C5","C6","Ar"]
for tr in(None,L):                                            # avant, puis la même moitié tournée de 180°
    ar=tr is not None;par=lambda i:no[6-i if ar else i];pre=lambda i:NOMS[6-i if ar else i]
    # --- caisson de tête : deux portes de part et d'autre du bogie
    z1=CA[0][1]-JEU;Zb=lambda q:C0+q*mm;D=[3.80,6.62];tete(ar);cabine(ar)
    flancs(ZN,z1,[(4.62,5.80)],D,(3.08,7.42),[])
    toit(ZN,z1-.02,[(Zb(-211.5+q),l,w,h) for q,l,w,h in((-16.3,13,17,2.9),(-4.4,8,14,2.1),(6.5,11,16,2.5),(16.4,6,12,1.7),(27.3,13,17,2.9)) if Zb(-211.5+q)-l*mm/2>2.6])
    salon(2.34,z1,D,[(z1,-1)],[2.95,5.21,6.9]);zb=(D[0]+D[1])/2;carre([zb],.75);bout(z1,1);dessous(1.0,z1,zb);bogies(zb)
    for d in D:
        for s in(-1,1):
            for c in(-1,1):main_montante(min(d+s*.76,7.36),c)
    sangles(3.15,4.4,.52);sangles(6.0,7.2,.52);valideur(-.42,4.32,-1);valideur(.42,6.1,1);mat_(.42,7.1);mat_(-.42,7.1)
    for c in(-1,1):f=lambda z,y,o,c=c:(c*(1.03-o),y,z);decal("Alarme","alarme",f,*((2.92,2.78) if c<0 else(2.78,2.92))[::-1],1.45,1.61,COULOIR)
    vider(pre(0),par(0),tr);vantaux(pre(0),par(0),D,0,tr,(D[1],))
    # --- caisson suspendu : quatre rangs, dos à dos puis face à face
    z0,z1=CA[1][0]+JEU,CA[1][1]-JEU;zm=(z0+z1)/2;flancs(z0,z1,[(zm-1.80,zm-.02),(zm+.02,zm+1.80)],[],(z0+.13,z1-.13),[zm])
    toit(z0+.02,z1-.02,[(zm-17.9*mm,13,17,2.9),(zm+14*mm,8,14,2.1)],z0+2.85);salon(z0,z1,[],[(z0,1),(z1,-1)],[zm-1.1,zm+1.1]);carre([zm-.85,zm+.85]);bout(z0,-1);bout(z1,1);dessous(z0,z1)
    if not ar:pantographe(zm)
    vider(pre(1),par(1),tr)
    # --- caisson à portes : appuis et strapontins au-dessus du bogie
    z0,z1=CA[2][0]+JEU,CA[2][1]-JEU;zm=(z0+z1)/2;D=[z0+1.165,z1-1.165];flancs(z0,z1,[(zm-1.08,zm-.01),(zm+.01,zm+1.08)],D,(z0+.13,z1-.13),[])
    toit(z0+.02,z1-.02,[(zm+q*mm,l,w,h) for q,l,w,h in((-26.4,13,17,2.9),(-14.5,8,14,2.1),(-3.6,11,16,2.5),(6.3,6,12,1.7),(17.2,13,17,2.9),(29,7.8,14,2.1))],z0+.02);salon(z0,z1,D,[(z0,1),(z1,-1)],[z0+1.1,zm,z1-1.1]);bout(z0,-1);bout(z1,1);dessous(z0,z1,zm);bogies(zm)
    for c in(-1,1):
        e=[(1.03,zm-.90),(.62,zm-.90),(.575,zm-.84),(.575,zm+.84),(.62,zm+.90),(1.03,zm+.90)];prisme("Coffres_roues","anth",[(c*x,z) for x,z in(e if c>0 else e[::-1])],SOL,.60);perche(zm-.80,zm+.35,c,1.17);strapontin(zm+.62,c,c>0)
        for d in D:
            for s in(-1,1):main_montante(d+s*.76,c)
        mat_(c*.42,zm-.86);f=lambda z,y,o,c=c:(c*(1.03-o),y,z);decal("Alarme","alarme",f,*((zm+1.0,zm+.88) if c<0 else(zm+.88,zm+1.0))[::-1],1.45,1.59,COULOIR)
    valideur(-.42,zm+.88,1);mat_(.42,zm+.86);sangles(D[0]-.62,D[0]+.62,.52);sangles(D[1]-.62,D[1]+.62,.52)
    vider(pre(2),par(2),tr);vantaux(pre(2),par(2),D,0,tr,(D[0],))
# --- caisson central : deux moitiés identiques tournées de 180°
z0,z1=CA[3][0]+JEU,CA[3][1]-JEU;zm=C0;flancs(z0,z1,[(zm+q*1.6-.78,zm+q*1.6+.78) for q in(-1.5,-.5,.5,1.5)],[],(z0+.13,z1-.13),[zm-1.6,zm,zm+1.6])
toit(z0+.02,z1-.02,[(zm+q*mm,l,w,h) for q,l,w,h in((-31.9,13,17,2.9),(-20,8,14,2.1),(-9.1,11,16,2.5),(.8,6,12,1.7),(11.7,13,17,2.9),(23.6,8,14,2.1),(33.7,9.4,16,2.5))],z0+.02)
salon(z0,z1,[z0+.9,z1-.9],[(z0,1),(z1,-1)],[z0+1.2,zm,z1-1.2]);carre([zm-.85,zm+.85]);bout(z0,-1);bout(z1,1);dessous(z0,z1,zm);bogies(zm)
for s in(-1,1):
    a=zm+s*1.62;b=zm+s*3.42;lo,hi=min(a,b),max(a,b);perche(lo+.15,hi-.35,s);bloc("Plinthe_strapontins","anth",min(-s*1.03,-s*1.0),max(-s*1.03,-s*1.0),SOL,1.0,lo+.1,hi-.1)
    strapontin((lo+hi)/2-.35,-s,s<0);strapontin((lo+hi)/2+.15,-s,s>0);sangles(lo-.05,hi-.05,.52);mat_(.42,(a+b)/2);mat_(-.42,(a+b)/2);barre("Barres_cuivre","cuivre",[(s*1.03,1.45,lo+.05),(s*.965,1.45,lo+.08),(s*.965,1.45,hi-.08),(s*1.03,1.45,hi-.05)],.016,.05)
vider("C4",no[3])
# --- articulations : soufflet, sol et plafond souples
for i,z in enumerate(ART):
    soufflet(z,.24,1.165,.17,2.93,pli=.05);nappe("Sol","sol",[[(x,SOL-.003,z+q) for x in(-1.10,1.10)] for q in(-.24,.24)],DESSUS,False);nappe("Plafond","plaf",[[(x,2.42,z+q) for x in(-.99,.99)] for q in(-.24,.24)],BAS,False)
    for q in(-.075,.075):bloc("Seuils_inox","alu",-.78,.78,SOL-.002,SOL+.004,z+q-.035,z+q+.035)
    if N:
        for x in(-.35,.35):tube("Flexibles_Chassis","cable",[(x,.27,z-.2),(x*1.05,.22,z),(x,.27,z+.2)],.02,K(3,5,8))
    vider(f"S{i+1}",so[i])
# --- Standard et Éco : part des triangles gardée, par pièce [Éco, Standard] ; 0 : absente
PART={"Accoudoir_creux":(.05,.09),"Accoudoir_cadre":(.08,.2),"Armoire":(.12,.25),"Feux":(1,.30),"Phares":(1,.30),"Roues_Chassis":(.22,.6),"Disques_Chassis":(0,.12),"Ressorts_Chassis":(0,.3),"Boites_Chassis":(.25,.4),"Coffres_Chassis":(.5,.7),"Flexibles_Chassis":(0,.5),"Longerons_Chassis":(1,1),
    "Porte_Vantail":(.36,.6),"Porte_Joint":(.14,.3),"Porte_Joint_fermeture":(.3,.5),"Porte_Interieur":(.6,.6),"Porte_Bouton":(.12,.3),"Boutons_touche":(1,.35),"Boutons_tbleu":(1,.35),"Boutons_pmr":(1,.35),"Clavier":(.12,.25),"Arret_plaque":(.12,.25),"Arret_urgence":(.2,.4),"Berceau":(.25,.45),"Aerateurs_lames":(0,.2),
    "Bande_vitree":(.5,.8),"Cadre_portique":(.2,.4),"Joues_portique":(.5,.7),"Coussinet":(.3,.5),"Coussinet_bois":(.2,.5),"Coque":(1,.6),"Appui_pattes":(0,.25),"Appui_velours":(.7,.7),"Appui_bois":(.3,.45),"Appui_dos":(.3,.5),"Barres_cuivre":(1,.5),"Barres_inox":(1,.6),"Bouclier":(.6,.8),"Coffre":(1,.6),
    "Panneau_incline_plaque":(.15,.4),"Plaque_console":(.6,.6),"Bandeau_lumineux":(.7,.8),"Pare_brise":(.45,.7),"Vitre_cabine":(.5,.8),"Bout_caisse":(1,.35),"Bas_caisse":(.6,.8),"Disjoncteurs_leviers":(0,.5),"Accoudoir":(.3,.5),"Porte_Diodes":(.25,.5),"Siege_conducteur":(.6,.6),"Seuils_inox":(0,1),"Bout_carenage":(.75,.8),"Isolateurs":(0,.6),"Corniche":(.5,1),"Caisson_girouette":(.5,1),"Soufflet":(1,1),
    "Collerettes":(0,.25),"Velours":(.55,.5),"Doublure_cabine":(.3,.6),"Masque_blanc":(.55,.8),"Cadre_pare_brise":(.3,.6),"Garniture":(.7,.6),"Tablette_rebord":(.45,.5),"Joint_cloison":(.12,.25),"Joint_glaces":(.55,.7),"Sangles":(0,.25),"Montant":(1,.6),"Capot":(.35,.6),"Leviers":(.12,.3),"Leviers_embase":(0,.4),"Prises":(0,.15),"Prises_douille":(0,.3),"Coque_pupitre":(.35,.5),"Moteurs_Chassis":(.3,.5),"Embases":(0,.4),
    "Joint_nez":(.35,.7),"Grille_cabine":(0,.4),"Boutons_tcouleur":(1,.35),"Boutons_urgence":(1,.35),"Cadres_afficheurs":(.2,.4),"Habillage_montant":(.4,.7),"Socle":(.3,.6),"Reducteurs_Chassis":(0,.4),"Patins_Chassis":(0,1),"Traverses_Chassis":(.4,1),"Disjoncteurs":(0,.4),"Vis_cabine":(0,.4),"Habillage_droit":(.4,.7),"Nez_estrade":(1,1),"Portique":(.5,.8),"Retro_interieur":(.25,.4),"Plaque_tablette":(1,1),"Repose_pieds":(.2,.5),
    "Embrasure":(.5,.8),"Porte_Tranche":(.5,.8),"Strapontins":(.5,.8),"Clavier_jaune":(.12,.25),"Tablette_gauche":(.35,.5),"Bavette":(.5,.8),"Flanc":(.75,.9),"Flanc_nez":(.75,.9),"Essuie_glace":(.5,.7),"Strapontin_garniture":(.3,.4),"Cadrans_lunettes":(0,.4),"Combine":(.3,.5),"Siege_passepoil":(0,.3),"Tunnel":(.5,.8),"Marchepied_Tablette":(.4,.7),"Calandre":(.6,.8),"Front_toit":(.7,.8),"Bout_carenage_vert":(.7,.9),"Filets_afficheurs":(0,.4),"Capot_bout":(1,1),"Manipulateur":(.35,.6),"Bandes":(1,1)}
# cabine arrière : on ne la voit qu'à travers la vitre teintée, il n'y reste que les volumes
ARRIERE=r"^Ar_(Accoudoir|Bouton|Clavier|Arret|Berceau|Aerateur|Panneau_incline|Plaque|Cadran|Disjoncteurs|Manipulateur|Etiquette|Voyants|Filets|Combine|Cordon|Collerettes|Levier|Prises|Tablette|Vis_|Cadr(es_aff|ans)|Embases|Repose|Retro_int|Grille_cab|Capot_bout)"
def alleger():
    for o in [o for o in bpy.data.objects if o.type=="MESH"]:
        if re.search(ARRIERE,o.name):bpy.data.objects.remove(o);continue
        k=re.sub(r"_\d+$|_ar$|\.\d+$","",re.sub(r"_\d+(?=_)","",re.sub(r"\.\d+$","",o.name).split("_",1)[1]));p=PART.get(k,(1,1))[N]
        if not p:bpy.data.objects.remove(o)
        elif p<1:
            if o.data.users>1:o.data=o.data.copy()
            d=o.modifiers.new("d","DECIMATE");d.ratio=p
    dg=bpy.context.evaluated_depsgraph_get();faits=[(o,bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg)) for o in bpy.data.objects if o.modifiers]      # tout d'un coup : appliqués un par un, il fallait deux minutes
    for o,me in faits:o.modifiers.clear();o.data=me
    c={}
    for o in bpy.data.objects:
        if o.type=="MESH":k=re.sub(r"_\d+$|_ar$","",re.sub(r"_\d+(?=_)","",re.sub(r"\.\d+$","",o.name).split("_",1)[1]));c[k]=c.get(k,0)+sum(len(p.vertices)-2 for p in o.data.polygons)
    print("RES par pièce",sorted(c.items(),key=lambda x:-x[1])[:70])
# pièces que le jeu anime : manette de conduite et essuie-glace de l'avant
for nom_,p_,l_ in(("Av_Manette",(-.775,.955,1.06),("Av_Manipulateur","Av_Manipulateur_tige","Av_Manipulateur_gachette")),("Av_Essuie",(0,0,no[0].location.y*-1),("Av_Essuie_glace",))):
    e_=bpy.data.objects.new(nom_,None);sc_=bpy.context.scene.collection.objects.link(e_);e_.parent=no[0];bpy.context.view_layer.update();e_.matrix_world=__import__("mathutils").Matrix.Translation((p_[0],-p_[2],p_[1]));bpy.context.view_layer.update()
    for o in [bpy.data.objects[n] for n in l_ if n in bpy.data.objects]:w=o.matrix_world.copy();o.parent=e_;o.matrix_parent_inverse.identity();o.matrix_world=w
if N<2:alleger();regrouper(no+so,r"_Porte_\d+$|Marchepied|_Manette$|_Essuie$")
sc=bpy.context.scene;sc.frame_start,sc.frame_end=1,24;sc.frame_set(1);nom=SORTIE+"/citadis-"+("eco","standard","ultra")[N]
print("RES",nom,triangles(),"triangles",sum(o.type=="MESH" for o in bpy.data.objects),"objets");bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=nom+"-droit.blend",compress=True)
