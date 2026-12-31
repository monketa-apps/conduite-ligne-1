"""Sols et relief d'une ligne -> js/ligne<n>-sols.js    (pip install shapely numpy scipy ; Node pour lire les données du jeu)
     python3 outils/sol.py 2 mnt.csv        à relancer après outils/osm.py ou un changement de LIEUX.abords

Sols : trottoirs, places, parkings, pelouses, bois et abords découpés les uns par les autres. Aucun ne recouvre son voisin :
deux couches superposées au millimètre clignotent et se déchirent.
Relief : modèle numérique de terrain de Nantes Métropole, un point tous les 20 m à 10 cm près (Licence Ouverte) :
  https://data.nantesmetropole.fr/api/explore/v2.1/catalog/datasets/244400404_modele-numerique-terrain-nantes-metropole/exports/csv
  ?select=long_wgs84,lat_wgs84,alti&where=long_wgs84>=-1.62 and long_wgs84<=-1.52 and lat_wgs84>=47.18 and lat_wgs84<=47.275"""
import json,math,os,re,subprocess,sys
import numpy as np,shapely
from shapely.geometry import LineString,Point,Polygon,box
from shapely.ops import substring,unary_union
from scipy.linalg import solveh_banded
from scipy.spatial import cKDTree

N,MNT=sys.argv[1],sys.argv[2]
ICI=os.path.dirname(os.path.abspath(__file__))
lu=subprocess.run(["node","--input-type=module","-e","""
import{readFileSync,writeFileSync,existsSync}from"node:fs";const J="%s/../js/";if(!existsSync(J+"ligne%s-sols.js"))writeFileSync(J+"ligne%s-sols.js","export const SOLS=[],PONTS=null,RELIEF=null;\\n");
const{MONDE,ROUTE}=await import(J+"ligne%s-donnees.js"),{LIEUX}=await import(J+"ligne%s-lieux.js");
process.stdout.write(JSON.stringify({MONDE,ROUTE,LIEUX}))"""%(ICI,N,N,N,N)],capture_output=True,text=True,check=True).stdout
D=json.loads(lu);MONDE,ROUTE,LIEUX=D["MONDE"],D["ROUTE"],D["LIEUX"]
def lire(a,k=10):
    x=y=0;o=[]
    for i in range(0,len(a),2):x+=a[i];y+=a[i+1];o.append((x/k,y/k))
    return o
G=.1                                    # tout est calculé sur la grille de 10 cm du fichier : les bords communs restent exactement communs
net=lambda g:surf(shapely.set_precision(g,G))
def polys(g):
    if g.geom_type=="Polygon":return [] if g.is_empty else [g]
    return [q for h in getattr(g,"geoms",[]) for q in polys(h)]
def poly(an):
    an=[lire(r) for r in an];p=shapely.make_valid(Polygon(an[0]))
    for r in an[1:]:p=p.difference(shapely.make_valid(Polygon(r)))
    return p
def reunir(l):return net(unary_union([poly(an if isinstance(an[0],list) else [an]) for an in l]) if l else Polygon())
surf=lambda g:shapely.MultiPolygon(polys(g))
moins=lambda a,b:surf(shapely.difference(surf(a),surf(b),grid_size=G))
plus=lambda a,b:surf(shapely.union(surf(a),surf(b),grid_size=G))
def propre(g,largeur,mini):
    """sans les languettes plus minces que « largeur » ni les miettes"""
    g=net(surf(g).buffer(-largeur/2,join_style="mitre").buffer(largeur/2+.01,join_style="mitre").intersection(surf(g)))
    return shapely.MultiPolygon([p for p in polys(g) if p.area>mini])

route=reunir(ROUTE["sol"]);eau=reunir([r for _,r in MONDE["eau"]]);
# un tablier de la carte s'échancre entre la rue et la voie : l'encoche laisserait un trou sur l'eau
def plein(t):return max(polys(net(poly(t).buffer(7,join_style="mitre").buffer(-7,join_style="mitre"))),key=lambda q:q.area)
PONTS=[plein(t) for t in MONDE["tabliers"]];ponts=net(unary_union(PONTS))
def chemin(pts):
    """les voies telles que le jeu les pose : un point par mètre, adoucies de 30 cm au plus (chemin et lisserVoie, city-trace.js)"""
    l=LineString(pts);p=np.array([l.interpolate(s).coords[0] for s in range(int(l.length)+1)]);n=len(p);w=np.full(n,2e-6);w[[0,1,2,-3,-2,-1]]=1e3
    d=np.array([-1,3,-3,1]);B=np.zeros((4,n))
    for i in range(n-3):
        for a in range(4):
            for b in range(a,4):B[b-a][i+a]+=d[a]*d[b]
    for _ in range(12):
        M=B.copy();M[0]+=w;q=solveh_banded(M,p*w[:,None],lower=True);e=np.hypot(*(q-p).T)>.3;w[e]*=4
        if not e.any():break
    return q
PA,PR=chemin(lire(MONDE["main"],100)),chemin(lire(MONDE["ret"],100));A,R=LineString(PA),LineString(PR)
# les longueurs du jeu comptent les points ; celles de shapely, la ligne adoucie : presque les mêmes, d'où ces deux passages
sA,sR=[np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))] for p in(PA,PR)]
long_=lambda s,t:float(np.interp(s,np.arange(len(t)),t))
sols=[]                                 # [matière, couleur, morceaux], du dessus vers le dessous
pris=route
def poser(m,col,g,sous=.3,largeur=.5,mini=3):
    """« sous » : ce sol passe un peu sous la chaussée, qui est dessinée par-dessus"""
    global pris
    g=propre(moins(net(g),pris),largeur,mini)
    if g.is_empty:return
    # sous la chaussée seulement : même matière = aucun recouvrement
    bord=shapely.intersection(net(g.buffer(sous,join_style="mitre")),route,grid_size=G)
    sols.append((m,col,plus(g,moins(bord,dessous[0]))));dessous[0]=plus(dessous[0],bord);pris=plus(pris,g)
dessous=[Polygon()]
trot=reunir(ROUTE["trot"])
poser("aire",0xaca89d,trot,largeur=.2,mini=.3)
poser("aire",0x55585c,reunir(MONDE["parkings"]))
terrains=reunir(MONDE["terrains"]);poser("parc",0x4f8a3c,terrains)
herbe=reunir(MONDE["herbe"])
# un liseré de pelouse de moins de 1,2 m, ou un îlot de moins de 12 m², n'est qu'un décalage entre deux tracés de la carte
poser("parc",0x72904c,herbe,largeur=1.2,mini=12)
poser("parc",0x4d6a37,moins(reunir(MONDE["bois"]),eau),largeur=1.2,mini=12)
poser("aire",0xa49e92,moins(reunir(MONDE["aires"]),eau),largeur=1,mini=8)
poser("parc",0x678447,moins(reunir(MONDE["parcs"]),eau),largeur=1.2,mini=12)
def bande(a,b,large,ligne=A):
    if ligne is A:a,b=long_(a,sA),long_(b,sA)
    return substring(ligne,a,b).buffer(large,cap_style="flat",join_style="round") if b>a else Polygon()
def deux(a,b,la,lr):
    """de part et d'autre de notre voie, et de l'autre voie coupée à la perpendiculaire des mêmes points"""
    f=sorted(R.project(A.interpolate(long_(s,sA))) for s in(a,min(b,len(PA)-1)))
    return unary_union([bande(a,b,la),bande(*f,lr,R)])
abords={}
for a,b,large,col in LIEUX["abords"]:
    g=deux(a,b,large,large)
    abords[col]=unary_union([abords[col],g]) if col in abords else g
if "circulation" in LIEUX:              # la ligne 1 à Commerce
    C=LIEUX["circulation"];c=Point(C["commerce"])
    for col,d in((0x8e8d8a,260),(0x99958b,400)):
        l=[LineString([p for i in C[k] for p in lire(MONDE["rails"][i],100)]).intersection(c.buffer(d)) for k in("L1O","L1E")]
        g=unary_union([x.buffer(30,cap_style="flat") for x in l]);abords[col]=unary_union([abords[col],g]) if col in abords else g
# le bord de l'Erdre est pavé jusqu'à l'eau : aucune bande de terre entre le quai et la rivière
quai=LIEUX.get("quai")
if quai:
    a,b,large,col=quai;abords[col]=unary_union([abords.get(col,Polygon()),bande(a,b,large).intersection(eau.buffer(25))])
for col,g in abords.items():poser("parc",col,moins(moins(net(g),eau),ponts),largeur=.3,mini=2)
# ---------- voies : le sol entre les rails, celui d'entre les deux voies et la bordure, coupés net aux chaussées et aux changements de revêtement ----------
lit=unary_union([l.simplify(.01).buffer(1.5,cap_style="flat") for l in(A,R)])
def vers(i):
    """le point de l'autre voie en face du nôtre, s'il est assez près pour que le sol soit continu d'une voie à l'autre"""
    p=PA[i];q=R.interpolate(R.project(Point(p)));return q.coords[0] if 2.5<q.distance(Point(p))<7.4 else None
face=[vers(i) for i in range(len(PA))]
entre={i:Polygon([PA[i],PA[i+1],face[i+1],face[i]]) for i in range(len(PA)-1) if face[i] and face[i+1]}
milieu=unary_union([shapely.make_valid(q) for q in entre.values()]);vert=[z for z in LIEUX.get("herbeEntre") or []]
partage=unary_union([bande(a,b,9) if p["voie"]=="aller" else substring(R,long_(a,sR),long_(b,sR)).buffer(2,cap_style="flat") for p in LIEUX["partages"] for*_,a,b in p["zones"]])
zones,deb=[],0
for fin,col in LIEUX["sols"]:zones.append((col,deux(deb,fin,9,2)));deb=fin
voies=[]                                # [matière, couleur, morceaux] ; le premier servi garde sa surface
FIN=.01                                 # une bordure de 24 cm arrondie à 10 cm ondulerait
def lot(m,col,g):voies.append((m,col,surf(shapely.set_precision(g,FIN))))
VOISINE,PASSAGE,CHAUSSEE=0x96938b,0x6f6f70,0x6f6e70
# les voies voisines et les aiguillages, là où le jeu en pose les rails (mêmes règles que city-voies.js)
pres=cKDTree(np.r_[PA,PR]);rails=[lire(v,100) for v in MONDE["rails"]];autres=[]
relie=lambda p,v:any(w is not v and any(math.dist(p,q)<1.5 for q in w) for w in rails)
for v in rails:
    lots,l=[],[]
    for a,b in zip(v,v[1:]):
        if pres.query(((a[0]+b[0])/2,(a[1]+b[1])/2))[0]<1.2:lots.append(l);l=[]
        else:l=(l or[a])+[b]
    for l in lots+[l]:
        if len(l)<2:continue
        g=LineString(l)
        if g.length<18 or g.length<40 and not relie(l[0],v) and not relie(l[-1],v):continue
        autres.append(g.buffer(1.45,cap_style="square"))
autres=unary_union(autres);tout=unary_union([lit,milieu,autres])
lot("",0,partage.intersection(route))                      # rails dans la chaussée : le bitume de la rue suffit
lot("lit",PASSAGE,tout.intersection(route))
lot("lit",CHAUSSEE,lit.intersection(partage))
herbe_=unary_union([q for i,q in entre.items() if any(a<=i<b for a,b in vert)]);lot("lit",0x587a38,herbe_.difference(lit))
pres_=unary_union([lit,milieu,autres.intersection(unary_union([A,R]).buffer(5))])
for col,g in zones:lot("lit",col,pres_.intersection(g))
for x,z,r_,col in LIEUX.get("autresVoies") or []:lot("lit",col,autres.intersection(Point(x,z).buffer(r_)))
lot("lit",VOISINE,autres);lot("lit",zones[-1][0],tout)
bord=unary_union([deux(a,b,1.74,1.74) for a,b,*_ in LIEUX["abords"]]).difference(unary_union([tout,route,ponts,eau]))
lot("bordure",0xb9b4a6,shapely.MultiPolygon([p for p in polys(bord) if p.area>.3]))
def partager(sols,G):
    """chaque face du croisement de tous les bords ne garde que le premier sol qui la couvre : ni recouvrement ni écharde"""
    faces=list(shapely.polygonize([shapely.union_all([g.boundary for *_,g in sols],grid_size=G)]).geoms);pts=[f.representative_point() for f in faces]
    ap,libre,o=shapely.STRtree(pts),np.ones(len(faces),bool),{}
    for m,c,g in sols:
        shapely.prepare(g);i=[q for q in ap.query(g,predicate="contains") if libre[q]];libre[i]=False
        if m and i:o.setdefault((m,c),[]).extend(faces[q] for q in i)
    return[(m,c,surf(shapely.coverage_union_all(f))) for(m,c),f in o.items()]
sols=partager(sols,G);k0=len(sols);sols+=partager(voies,FIN)
# les petits vides près de la voie (moins de 4 m de large, ou îlot de moins de 600 m²) prennent le sol de leur plus long voisin
pleins=unary_union([route,eau,ponts,milieu,lit,autres]+[g for *_,g in sols]);autour=unary_union([A,R]).buffer(70)
fente=pleins.buffer(2,join_style="mitre").buffer(-2,join_style="mitre").difference(pleins)
ilots=unary_union([Polygon(h) for q in polys(pleins) for h in q.interiors if Polygon(h).area<600]).difference(pleins)
comble=surf(shapely.set_precision(unary_union([fente,ilots]).intersection(autour),G));herbes=0
for f in polys(comble):
    b=f.boundary.buffer(.15);l=[b.intersection(g).area if m=="parc" else 0 for m,_,g in sols];k=int(np.argmax(l))
    if max(l)>0 and f.area>.05:m,c,g=sols[k];sols[k]=(m,c,surf(unary_union([g,f])));herbes+=1
print("petits vides comblés :",herbes);sols=partager(sols[:k0],G)+sols[k0:]
def code(p,k=10):
    o=[]
    for r in[p.exterior,*p.interiors]:
        x=y=0;l=[]
        for u,v in list(r.coords)[:-1]:u,v=round(u*k),round(v*k);l+=[u-x,v-y];x,y=u,v
        o.append(l)
    return o
SOLS=[[m,c,[code(q,100 if m in("lit","bordure") else 10) for q in polys(g)]] for m,c,g in sols]
un=tot=0
for v in(0,1):l=[g for m,_,g in sols if(m in("lit","bordure"))==v];tot+=sum(g.area for g in l);un+=unary_union(l).area
print("sols :",[(m,hex(c),round(g.area),len(polys(g))) for m,c,g in sols]);print("recouvrement entre sols : %.2f m²"%(tot-un));assert tot-un<1

# ---------- relief ----------
PAS=40                                  # le jeu recoupe tous les sols sur cette grille : plus fine, elle coûterait trop de triangles aux téléphones
def relief():
    KX=math.cos(math.radians(47.228))*111320
    t=np.genfromtxt(MNT,delimiter=";",skip_header=1);x,z,h=(t[:,0]+1.555)*KX,(47.228-t[:,1])*110540,t[:,2]
    B=A.bounds;M=900;x0,z0=[PAS*math.floor((v-M)/PAS) for v in B[:2]];nx,nz=[math.ceil((B[i+2]+M-o)/PAS)+1 for i,o in((0,x0),(1,z0))]
    X,Z=np.meshgrid(x0+PAS*np.arange(nx),z0+PAS*np.arange(nz));P=np.c_[X.ravel(),Z.ravel()];moule=np.array([x0,z0])
    # sur l'eau et sous les ponts, le terrain officiel descend à la rivière : ces points sont écartés, et la surface tendue d'une rive à l'autre
    creux=unary_union([eau,ponts]).buffer(18);sec=~shapely.contains_xy(creux,x,z);x,z,h=x[sec],z[sec],h[sec]
    d,i=cKDTree(np.c_[x,z]).query(P,k=16);w=np.exp(-(d/22)**2);n=w.sum(1);H=np.where(n>.2,(h[i]*w).sum(1)/np.maximum(n,1e-9),h[i[:,0]]).reshape(X.shape);vide=(n<=.2).reshape(X.shape)
    moy=lambda a:sum(np.roll(a,1,k)+np.roll(a,-1,k) for k in(0,1))/4
    for _ in range(4000):H=np.where(vide,moy(H),H)
    return x0,z0,nx,nz,H
x0,z0,nx,nz,F=relief()
def alt(x,z):
    """la même formule que js/relief.js : deux triangles par case"""
    u,v=(x-x0)/PAS,(z-z0)/PAS;i,j=int(u),int(v);u-=i;v-=j;a,d=F[j,i],F[j+1,i+1]
    return a+u*(F[j,i+1]-a)+v*(d-F[j,i+1]) if u>=v else a+v*(F[j+1,i]-a)+u*(d-F[j+1,i])
# un tram ne monte pas plus de 7 % : sous la voie, le profil est adouci jusque-là, et le terrain voisin suit
S=np.arange(0,len(PA),10);profil=lambda:np.array([alt(*PA[k]) for k in S])
for tour in range(400):
    p=profil();g=np.abs(np.diff(p))/10;raides=np.nonzero(g>.065)[0]
    if not len(raides):break
    touche=np.zeros(F.shape,bool)
    for k in raides:
        i,j=int((PA[S[k]][0]-x0)/PAS),int((PA[S[k]][1]-z0)/PAS);touche[max(0,j-1):j+3,max(0,i-1):i+3]=True
    F=np.where(touche,.7*F+.3*(np.roll(F,1,0)+np.roll(F,-1,0)+np.roll(F,1,1)+np.roll(F,-1,1))/4,F)
# une voie est posée à plat dans sa largeur : à moins de 45 m, le terrain prend la hauteur de la voie la plus proche, puis la rejoint peu à peu
gx,gz=np.meshgrid(x0+PAS*np.arange(nx),z0+PAS*np.arange(nz));n=np.array([PA[k] for k in S]);p=np.convolve(np.pad(profil(),3,"edge"),np.ones(7)/7,"valid")
d,i=cKDTree(n).query(np.c_[gx.ravel(),gz.ravel()]);t=np.clip((d-45)/75,0,1);F=np.where(d<120,p[i]*(1-t)+F.ravel()*t,F.ravel()).reshape(F.shape)
p=profil();g=np.diff(p)/10
print("altitude de la voie : de %.1f à %.1f m, pente la plus forte %.1f %% (%d passages d'adoucissement)"%(p.min(),p.max(),abs(g).max()*100,tour));print([round(float(v),1) for v in p[::20]])
q=round(float(F.min()),1);dm=np.round((F-q)*20).astype(int)
RELIEF=dict(x=x0,z=z0,pas=PAS,nx=nx,nz=nz,base=q,d=np.diff(dm.ravel(),prepend=0).tolist())   # différences successives, en pas de 5 cm
js=lambda o:json.dumps(o,ensure_ascii=False,separators=(",",":"))
open(ICI+"/../js/ligne%s-sols.js"%N,"w").write("/* ligne %s : produit par outils/sol.py, ne pas modifier à la main. Sols d'après OpenStreetMap (© contributeurs, ODbL) ; relief : modèle numérique de terrain de Nantes Métropole (Licence Ouverte) */\n"%N
  +"export const SOLS="+js(SOLS)+";\nexport const PONTS="+js([code(p) for p in PONTS])+";\nexport const RELIEF="+js(RELIEF)+";\n")
