"""Export Overpass d'une ligne -> js/ligne<n>-donnees.js    (pip install shapely)
     python3 outils/osm.py 2 export-ligne2.json

Requête Overpass (à refaire pour mettre la carte à jour) : la relation de la ligne, puis tout ce qui l'entoure à 160 m,
  (service en panne : l'API d'openstreetmap.org, /api/0.6/map par petites cases, donne les mêmes objets)
  [out:json][timeout:180];rel["route"="tram"]["ref"="2"]["network"="Naolib"]->.l;way(r.l)->.v;
  (.l;way(around.v:160);node(around.v:160)[~"^(railway|natural|highway)$"~"."];rel(around.v:160)["building"];rel(around.v:160)["natural"="water"];);out geom;
Coordonnées du jeu : x vers l'est, z vers le sud, en mètres, les mêmes pour toutes les lignes. © contributeurs OpenStreetMap (ODbL)."""
import json,math,re,sys,collections
from shapely.geometry import LineString,Point,Polygon,MultiPolygon,box
from shapely.ops import unary_union,substring,linemerge,polygonize
from shapely.strtree import STRtree
from shapely import make_valid
import shapely
from retouches import retoucher

N,EXPORT=int(sys.argv[1]),sys.argv[2]
# ---------- ce que la carte ne dit pas ----------
CONF={2:dict(
  sens=("Orvault Grand Val","Gare de Pont-Rousseau"),          # terminus d'arrivée du sens 1, puis du sens 2
  # voies ajoutées ou remplacées aux deux bouts : (identifiants des voies OSM, dans l'ordre)
  debut1=([158055096],(496,3887)),fin1=([929852518,158055093],143812241,34),
  debut2=([143812241],None),fin2=([158055083,158055097],(533,3896)),
  quais={"Gare de Pont-Rousseau":((4,50),(1,45))},            # quais dessinés d'un simple trait sur la carte : début et fin (sens 1 ; sens 2, avant le bout)
  minutes1=(0,2,4,5,6,8,10,12,14,15,16,18,20,21,23,25,26,28,29,31,32,34,36,38,39),   # GTFS Naolib du 3 décembre 2026, trajet le plus fréquent en journée
  minutes2=(0,1,3,5,7,8,10,11,13,14,15,17,18,20,22,24,25,27,29,31,32,33,34,36,39),
  centraux={("Gare de Pont-Rousseau",1):6.9},                   # la voie voisine est ici une troisième voie, pas celle de l'autre sens
  partage="Rue des Renards",vmax=50,vitesse={158055267:30},    # noté 50 sur la carte au milieu d'une zone à 30
  centre=((-150,1350),1150),                                   # façades anciennes : centre et rayon
)}[N]

KX=math.cos(math.radians(47.228))*111320
xz=lambda p:((p["lon"]+1.555)*KX,(47.228-p["lat"])*110540)
E=json.load(open(EXPORT))["elements"]
for e in E:e["t"]=e.get("tags",{})
G=lambda e:[xz(p) for p in e["geometry"] if p]
WAYS={}
for e in E:
    if e["type"]=="way" and "geometry" in e:WAYS[e["id"]]=e
W=list(WAYS.values())
dist=math.dist
def code(l,k=10):
    o=[];x=y=0
    for p in l:
        u,v=round(p[0]*k),round(p[1]*k);o+=[u-x,v-y];x,y=u,v
    return o
def polys(g):
    if g.is_empty:return []
    if g.geom_type=="Polygon":return [g]
    return [q for h in getattr(g,"geoms",[]) for q in polys(h)]
def anneaux(p,k=10):return [code(list(r.coords)[:-1],k) for r in [p.exterior,*p.interiors]]
def surface(e):
    """polygone d'un chemin fermé ou d'une relation"""
    if e["type"]=="way":
        g=G(e)
        if len(g)<4 or dist(g[0],g[-1])>.5:return None
        return make_valid(Polygon(g))
    f=lambda r:unary_union(list(polygonize(unary_union([LineString(G(m)) for m in e["members"] if m["type"]=="way" and m.get("role")==r and len(m.get("geometry",[]))>1]))) or [Polygon()])
    return make_valid(f("outer").difference(f("inner")))

# ---------- voies du tram ----------
def bout_a_bout(suites):
    o=list(suites[0])
    for q in suites[1:]:
        q=list(q)
        if len(o)==len(suites[0]) and min(dist(o[0],q[0]),dist(o[0],q[-1]))<min(dist(o[-1],q[0]),dist(o[-1],q[-1])):o.reverse()
        if dist(o[-1],q[-1])<dist(o[-1],q[0]):q.reverse()
        assert dist(o[-1],q[0])<1,("trou dans la voie",o[-1],q[0])
        o+=q[1:]
    return o
def relation(vers):
    r=next(e for e in E if e["type"]=="relation" and e["t"].get("route")=="tram" and e["t"].get("ref")==str(N) and e["t"]["name"].endswith("→ "+vers))
    v=bout_a_bout([G(m) for m in r["members"] if m["type"]=="way" and m["role"]==""])
    return v,[m for m in r["members"] if m["type"]=="node" and m["role"].startswith("stop")]
def couper(v,q,garder_fin):
    s=LineString(v);d=s.project(Point(q));return list((substring(s,d,s.length) if garder_fin else substring(s,0,d)).coords)
def joindre(a,b):return a+b[1:] if dist(a[-1],b[0])<2 else a+b
v1,arr1=relation(CONF["sens"][0]);v2,arr2=relation(CONF["sens"][1])
ids,q=CONF["debut1"];d=bout_a_bout([G(WAYS[i]) for i in ids]);d=d if dist(d[-1],q)<3 else d[::-1];v1=joindre(d,couper(v1,q,True))
ids,autre,pas=CONF["fin1"];f=bout_a_bout([v1[-2:],*[G(WAYS[i]) for i in ids]])[1:]
# l'arrière-gare : liaison vers la voie du retour, puis jusqu'au bout de celle-ci
o=G(WAYS[autre]);o=o if dist(o[-1],v1[-1])>dist(o[0],v1[-1]) else o[::-1];o=LineString(o);f=LineString(f)
a=48;f=substring(f,0,a);b=o.project(Point(f.coords[-1]))+pas;v1=joindre(v1,list(f.coords))+list(substring(o,b,o.length).coords)
gare=o.length-7
REPERE=tuple(o.interpolate(gare).coords[0])
ids,_=CONF["debut2"];d=bout_a_bout([G(WAYS[i]) for i in ids]);v2=joindre(d if dist(d[-1],v2[0])<dist(d[0],v2[0]) else d[::-1],v2)
ids,q=CONF["fin2"];v2=joindre(couper(v2,q,False),bout_a_bout([couper(v2,q,False)[-2:],*[G(WAYS[i]) for i in ids]])[1:])
# les deux voies de la carte sont parfois à 2,5 m l'une de l'autre : deux rames s'y toucheraient. On les écarte à 3,1 m, par moitiés
RELEVE=[LineString(v1),LineString(v2)]
def ecarter(l,autre,fin,mini=3.1):
    P=[l.interpolate(s) for s in range(0,int(l.length)-1,2)]+[Point(l.coords[-1])];n=len(P);dep=[]
    for i,p in enumerate(P):
        q=autre.interpolate(autre.project(p));d=p.distance(q);ici=60<i*2<l.length-fin[0] if fin[1] else fin[0]<i*2<l.length-60
        dep.append((mini-d)/2/d if ici and 2<d<mini else 0);P[i]=(p,q)
    large=[max(dep[max(0,i-4):i+5]) for i in range(n)]                      # la poussée s'installe et s'efface en douceur
    doux=[sum(large[max(0,min(n-1,i+k))] for k in range(-4,5))/9 for i in range(n)]
    if not any(doux):return l
    return LineString([(p.x+(p.x-q.x)*k,p.y+(p.y-q.y)*k) for (p,q),k in zip(P,doux)])
L1,L2=ecarter(RELEVE[0],RELEVE[1],(110,True)),ecarter(RELEVE[1],RELEVE[0],(110,False))
L1,L2=L1.simplify(.05),L2.simplify(.05);v1,v2=list(L1.coords),list(L2.coords)
VOIES=unary_union([L1,L2]);shapely.prepare(VOIES)
def cap(l,s,h=1.5):
    a,b=l.interpolate(max(0,s-h)).coords[0],l.interpolate(min(l.length,s+h)).coords[0];n=dist(a,b) or 1;return (b[0]-a[0])/n,(b[1]-a[1])/n
def ecart(l,p):
    """abscisse et écart (positif à droite) d'un point"""
    s=l.project(Point(p));c=l.interpolate(s).coords[0];u=cap(l,s);return s,(p[1]-c[1])*u[0]-(p[0]-c[0])*u[1]

# ---------- stations ----------
NOEUDS={e["id"]:e for e in E if e["type"]=="node"}
quais=[(e,p) for e in W if ("platform" in (e["t"].get("railway"),e["t"].get("public_transport"),e["t"].get("highway"))) and e["t"].get("tram")!="no" and (p:=LineString(G(e)))]
def stations(l,autre,arrets,i):
    o=[]
    for m in arrets:
        n=NOEUDS[m["ref"]]["t"]["name"];s0,_=ecart(l,xz(m));best=None;forcer=CONF["quais"].get(n)
        for e,q in quais:
            if q.distance(Point(xz(m)))>70:continue
            c=[ecart(l,q.interpolate(t/60,normalized=True).coords[0]) for t in range(61)];c=[(s,d) for s,d in c if 1<abs(d)<2.6 and abs(s-s0)<62]
            if len(c)<4:continue
            a,b=min(s for s,_ in c),max(s for s,_ in c);cote=1 if sum(d for _,d in c)>0 else -1
            if b-a>24 and a-8<s0<b+8 and (best is None or b-a>best[1]-best[0]):best=(a,b,cote)
        if forcer:
            a,b=forcer[i];best=(a,b,1) if i==0 else (l.length-b,l.length-a,-1)
        assert best,("quai introuvable",n,i)
        a,b,cote=best;s=b-28;s=max(s,24.);s=min(s,l.length-7-23)
        sa,d=ecart(autre,l.interpolate((a+b)/2).coords[0]);p=l.interpolate((a+b)/2).coords[0];_,e_=ecart(l,autre.interpolate(sa).coords[0])
        central=CONF["centraux"].get((n,i),round(abs(e_),1)) if e_*cote>0 and abs(e_)<12 else 0        # l'autre voie est du côté du quai : quai central
        o.append((n,[round(s,1),cote,1.7,1,round(a-s,1),round(b-s,1),central]))
    return o
S1,S2=stations(L1,L2,arr1,0),stations(L2,L1,arr2,1)
assert [n for n,_ in S1]==[n for n,_ in S2][::-1]

# ---------- vitesses ----------
rails=[(e,LineString(G(e))) for e in W if e["t"].get("railway")=="tram"]
ARBRE=STRtree([r for _,r in rails])
def vitesses(l):
    o=[];prec=None
    for s in range(0,int(l.length),4):
        c=l.interpolate(s+.5);u=cap(l,s+.5);v=None
        for i in ARBRE.query(c.buffer(.05)):
            e,r=rails[i]
            if r.distance(c)<.05:
                w=e["t"].get("maxspeed");v=CONF["vitesse"].get(e["id"]) or (int(w) if w else None)
                if v:break
        v=min(v or prec or 30,CONF["vmax"]);prec=v
        if not o or o[-1][1]!=v:o.append([s,v])
    return o
VIT=[vitesses(l) for l in RELEVE]

# ---------- eau, sol, ponts ----------
CADRE=box(-7915,-4990,4498,4700);ZONE=VOIES.buffer(700)
eau=[]
for e in E:
    if e["t"].get("natural")!="water" and e["t"].get("water") is None:continue
    if e["type"]=="node" or e["t"].get("leisure")=="swimming_pool":continue
    p=surface(e)
    if p is None:continue
    p=p.intersection(CADRE);nom=e["t"].get("name","");prof=9 if "Loire" in nom else 5 if re.search("Sèvre|Erdre",nom) or p.area>9000 else 1.2
    for q in polys(p.simplify(.4)):
        if q.area>25 and q.distance(VOIES)<2500:eau.append((prof,q))
eau.sort(key=lambda t:-t[0])
vu=Polygon();E2=[]
for d,p in eau:
    for q in polys(p.difference(vu.buffer(.02))):
        if q.area>25:E2.append((d,q))
    vu=vu.union(p)
eau=E2;EAU=unary_union([p for _,p in eau])
def large(t):
    h=t.get("highway")
    if h in AUTO:
        n=int(re.sub(r"\D.*","",t.get("lanes","")) or 0)
        return 3.5*max(1,min(n,3)) if t.get("oneway")=="yes" or t.get("junction")=="roundabout" else 3.3*n if n>2 else 7
    return {"pedestrian":5,"cycleway":2.4,"service":3.5,"busway":4 if t.get("oneway")=="yes" else 7,"tram":3.2}.get(h or t.get("railway"),2.2)
AUTO=("trunk","primary","secondary","tertiary","residential","unclassified","living_street","trunk_link","primary_link","secondary_link","tertiary_link")
tabliers=[]
ponts=[e for e in W if e["t"].get("bridge") in("yes","viaduct") and (e["t"].get("highway") or e["t"].get("railway")=="tram") and e["t"].get("highway")!="steps"]
gros=unary_union([LineString(G(e)).buffer(large(e["t"])/2+(1.4 if e["t"].get("railway") else .8),cap_style="flat") for e in ponts if LineString(G(e)).distance(VOIES)<14])
for p in polys(gros.buffer(3).buffer(-3).simplify(.2)):
    if p.intersects(VOIES) and p.intersection(EAU).area>40:tabliers.append(p)
TABLIERS=unary_union(tabliers)
sol=CADRE.difference(EAU)

# ---------- voie partagée ----------
def parallele(l,p,u,m):
    s,d=ecart(l,p);w=cap(l,s);k=w[0]*u[0]+w[1]*u[1]
    return (s,d,k) if abs(d)<m and Point(p).distance(l)<m+.2 and abs(k)>.94 else None
def zone(l):
    r=[LineString(G(e)) for e in W if e["t"].get("name")==CONF["partage"] and e["t"].get("highway") in AUTO and e["t"].get("oneway")=="yes"]
    on=[s for s in range(0,int(l.length),2) if any(q.distance(c:=l.interpolate(s))<2.15 and (t:=parallele(l,q.interpolate(q.project(c)).coords[0],cap(q,q.project(c)),2.3)) and t[2]>0 for q in r)]
    lots=[]
    for s in on:
        if lots and s-lots[-1][1]<40:lots[-1][1]=s
        else:lots.append([s,s])
    return [z for z in lots if z[1]-z[0]>40]
Z=[zone(L1),zone(L2)]

# ---------- routes : morceaux entre carrefours ----------
cle=lambda p:(round(p[0],1),round(p[1],1))
autos=[e for e in W if e["t"].get("highway") in AUTO and e["t"].get("tunnel") not in("yes",) and e["t"].get("access") not in("no","private") and e["t"].get("area")!="yes"]
usage=collections.Counter()
for e in autos:
    g=G(e);usage.update(cle(p) for p in g);usage.update((cle(g[0]),cle(g[-1])))
morceaux=[]
for e in autos:
    g=G(e);t=e["t"];sens1=t.get("oneway") in("yes","-1") or t.get("junction")=="roundabout"
    if t.get("oneway")=="-1":g=g[::-1]
    lot=[g[0]]
    for i in range(1,len(g)):
        lot.append(g[i])
        if i==len(g)-1 or usage[cle(g[i])]>1:
            if dist(lot[0],lot[-1])>.5 or len(lot)>3:morceaux.append(dict(p=lot,un=sens1,w=large(t),t=t,rp=t.get("junction")=="roundabout"))
            lot=[g[i]]
# deux morceaux qui se suivent sans carrefour n'en font qu'un
def fusionner(l):
    while True:
        b=collections.defaultdict(list)
        for m in l:b[cle(m["p"][0])].append(m);b[cle(m["p"][-1])].append(m)
        fait=set();neuf=[]
        for k,v in b.items():
            if len(v)!=2 or v[0] is v[1] or id(v[0]) in fait or id(v[1]) in fait:continue
            x,y=v
            if (x["un"],x["w"],x["rp"])!=(y["un"],y["w"],y["rp"]):continue
            if cle(x["p"][0])==k and cle(y["p"][-1])==k:x,y=y,x
            if cle(x["p"][-1])!=k:
                if x["un"]:continue
                x=dict(x,p=x["p"][::-1])
            if cle(y["p"][0])!=k:
                if y["un"]:continue
                y=dict(y,p=y["p"][::-1])
            fait|={id(q) for q in v};neuf.append(dict(x,p=x["p"]+y["p"][1:]))
        if not fait:return l
        l=[m for m in l if id(m) not in fait]+neuf
morceaux=fusionner(morceaux)
PLATS=[(L1,Z[0]),(L2,Z[1])]
quai_s=unary_union([substring(l,max(0,s+a),min(l.length,s+b)).buffer(5.3 if not c else c/2) for l,S in((L1,S1),(L2,S2)) for _,(s,_c,_o,_m,a,b,c) in S])
QUAI=quai_s.buffer(1.1);shapely.prepare(QUAI)
def ranger(pts):
    """une file ne roule pas sur les rails : le long de la voie, elle passe à 3,5 m, à 6,4 m devant un quai ; en voie partagée, elle les suit"""
    l=LineString(pts);n=max(2,math.ceil(l.length/3));q=[l.interpolate(k/n,normalized=True).coords[0] for k in range(n+1)];dep=[]
    for k,p in enumerate(q):
        u=cap(l,l.length*k/n);best=None;m=6.4 if QUAI.contains(Point(p)) else 3.5
        for v,z in PLATS:
            r=parallele(v,p,u,m)
            if r and (best is None or abs(r[1])<abs(best[1][1])):best=(v,r,z)
        if not best:dep.append((0,0));continue
        v,(s,d,k_),z=best;w=cap(v,s);part=k_>0 and abs(d)<2.9 and any(a-1<=s<=b+1 for a,b in z)
        but=0 if part else m*(1 if d>0 else -1);dep.append((-w[1]*(but-d),w[0]*(but-d)))
    for _ in range(3):dep=[tuple(sum(dep[max(0,min(n,k+j))][c]*f for j,f in((-1,.25),(0,.5),(1,.25))) for c in(0,1)) for k in range(n+1)] if any(dep) else dep
    return list(LineString([(p[0]+d[0],p[1]+d[1]) for p,d in zip(q,dep)]).simplify(.08).coords)
def decaler(l,o):
    if abs(o)<.05:return l
    r=[]
    for i,p in enumerate(l):
        a,b=l[max(0,i-1)],l[min(len(l)-1,i+1)];u1=(p[0]-a[0],p[1]-a[1]);u2=(b[0]-p[0],b[1]-p[1]);n1=math.hypot(*u1) or 1;n2=math.hypot(*u2) or 1
        t=((u1[0]/n1 if i else 0)+(u2[0]/n2 if i<len(l)-1 else 0),(u1[1]/n1 if i else 0)+(u2[1]/n2 if i<len(l)-1 else 0));n=math.hypot(*t) or 1;t=(t[0]/n,t[1]/n)
        r.append((p[0]-t[1]*o,p[1]+t[0]*o))
    return r
degre=collections.Counter()
for m in morceaux:degre.update((cle(m["p"][0]),cle(m["p"][-1])))
files=[];entrent=collections.defaultdict(list);sortent=collections.defaultdict(list)
def ajouter(p,genre):files.append([p,[],genre]);return len(files)-1
for im,m in enumerate(morceaux):
    n=max(1,round(m["w"]/3.5)) if m["un"] else max(1,round(m["w"]/3.4)//2)
    for sens in((1,) if m["un"] else(1,-1)):
        p=m["p"][::sens]
        for k in range(n):
            o=(k-(n-1)/2)*3.3 if m["un"] else m["w"]/2-1.75-(n-1-k)*3.3
            l=LineString(decaler(p,o));r=[min(.38*l.length,7 if degre[cle(q)]>2 else 2.5) for q in(p[0],p[-1])]
            if l.length<1:continue
            g=ranger(list(substring(l,r[0],l.length-r[1]).coords));i=ajouter(g,0)
            sortent[cle(p[0])].append((i,im,k,n));entrent[cle(p[-1])].append((i,im,k,n))
def virage(a,b):
    p,q=files[a][0],files[b][0];u=cap(LineString(p),1e9);v=cap(LineString(q),0);D=dist(p[-1],q[0]);c=D*.42
    P=[p[-1],(p[-1][0]+u[0]*c,p[-1][1]+u[1]*c),(q[0][0]-v[0]*c,q[0][1]-v[1]*c),q[0]];n=max(2,math.ceil(D/2.5))
    return [tuple(sum(w*P[j][c_] for j,w in enumerate(((1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3))) for c_ in(0,1)) for t in(k/n for k in range(n+1))]
for k,ent in entrent.items():
    for a,ma,ka,na in ent:
        for b,mb,kb,nb in sortent[k]:
            demi=ma==mb
            if demi and (degre[k]>1 or morceaux[ma]["un"]):continue
            if min(ka,nb-1)!=kb and not(nb>na and ka==na-1 and kb>ka):continue
            u=cap(LineString(files[a][0]),1e9);v=cap(LineString(files[b][0]),0)
            if not demi and u[0]*v[0]+u[1]*v[1]<-.86:continue
            i=ajouter(virage(a,b),2 if demi else 1);files[a][1].append(i);files[i][1].append(b)

    for a,ma,_,_ in ent:                          # rue sans suite : demi-tour si elle est à double sens
        if files[a][1] or morceaux[ma]["un"]:continue
        for b,mb,_,_ in sortent[k][::-1]:
            if ma==mb:i=ajouter(virage(a,b),2);files[a][1].append(i);files[i][1].append(b);break
# sens unique sans issue sur la carte : pas de circulation (une voiture qui arrive au bout continuerait tout droit)
VIVES=set(range(len(files)))
while mortes:={i for i in VIVES if not VIVES.intersection(files[i][1])}:VIVES-=mortes
rang={i:n for n,i in enumerate(sorted(VIVES))}
print("files sans issue retirées",len(files)-len(rang));files=[[files[i][0],[rang[j] for j in files[i][1] if j in rang],files[i][2]] for i in rang]

# ---------- chaussées, trottoirs, marquages ----------
bandes,libres=[],[]
for m in morceaux:
    l=LineString(ranger(m["p"]) if m["un"] and m["w"]<4 else m["p"]);bandes.append(l.buffer(m["w"]/2+.1,cap_style="round"))
for f in files:bandes.append(LineString(f[0]).buffer(1.8))
SERVICE=[LineString(G(e)).buffer(large(e["t"])/2) for e in W if e["t"].get("highway") in("service","busway") and e["t"].get("tunnel") is None and e["t"].get("bridge") is None and LineString(G(e)).distance(VOIES)<70]
route=unary_union(bandes+SERVICE)
# là où la chaussée longe les rails, elle s'arrête au bord de la plate-forme ; aux carrefours et en voie partagée elle les couvre
FIL=VOIES.buffer(.4);shapely.prepare(FIL)
croise=unary_union([c.buffer(9) for m in morceaux+[dict(p=G(e)) for e in W if e["t"].get("highway") in("service","busway")] if (l:=LineString(m["p"])).distance(VOIES)<1 for c in polys(l.buffer(.4).intersection(FIL)) if c.length<30]
  +[Point(xz(e)).buffer(7) for e in E if e["type"]=="node" and e["t"].get("railway")=="tram_level_crossing"])
partagee=unary_union([substring(l,a,b).buffer(2) for l,z in PLATS for a,b in z])
garde=VOIES.buffer(1.65).difference(croise).difference(partagee)
quai_net=unary_union([quai_s.intersection(VOIES.buffer(5.2))])
route=route.difference(garde).difference(quai_net.difference(partagee)).buffer(.15).buffer(-.15).simplify(.12)
bat=[]
for e in E:
    t=e["t"]
    if "building" not in t or e["type"]=="node" or t.get("location")=="underground" or t.get("layer","0").startswith("-"):continue
    p=surface(e)
    if p is not None:bat+=[(q.simplify(.3),t) for q in polys(p) if q.area>9]
toits=[(p,t) for p,t in bat if t["building"] in("roof","carport")]+[(q,e["t"]) for e in W if e["t"].get("amenity")=="shelter" and "building" not in e["t"] and (p:=surface(e)) is not None for q in polys(p) if q.area>3]
bat=[(p,t) for p,t in bat if t["building"] not in("roof","carport","construction")]
perces=[(p,t) for p,t in bat if p.distance(VOIES)<1.6];bat=[(p,t) for p,t in bat if p.distance(VOIES)>=1.6]
FILES=unary_union([LineString(f[0]).buffer(1.3) for f in files]);shapely.prepare(FILES)   # aucune voiture ne traverse un mur
bat=[(q,t) for p,t in bat for q in (polys(p.difference(FILES)) if FILES.intersects(p) else [p]) if q.area>9]
BATI=unary_union([p for p,_ in bat]);proche=VOIES.buffer(180)
trot=unary_union(bandes).buffer(1.9).difference(unary_union(bandes+SERVICE)).difference(VOIES.buffer(2.1)).difference(BATI).difference(EAU.difference(TABLIERS)).difference(quai_s).intersection(proche).simplify(.15)
rives,tirets=[],[];dans=route.buffer(-.15);shapely.prepare(dans);shapely.prepare(route)
CH=[LineString(m["p"]).buffer(m["w"]/2-.5,cap_style="flat") for m in morceaux];ARBRE=shapely.STRtree(CH)
for im,m in enumerate(morceaux):
    l=LineString(m["p"])
    if l.length<26 or m["t"]["highway"] in("residential","living_street","unclassified") and m["w"]<7 or l.distance(VOIES)>200:continue
    c=list(substring(l,9,l.length-9).coords)
    autre=unary_union([CH[i] for i in ARBRE.query(l.buffer(m["w"])) if i!=im])
    for o in(-1,1):
        q=LineString(decaler(c,o*(m["w"]/2-.3)))
        q=q if dans.covers(q) else q.intersection(dans)
        q=q.difference(autre)   # pas de ligne en travers d'une autre rue
        for r in(getattr(q,"geoms",None) or [q]):
            if r.geom_type=="LineString" and r.length>3:rives.append(list(r.simplify(.1).coords))
    if not m["un"] or m["w"]>5:
        c=LineString(c)
        for s in range(2,int(c.length)-3,10):
            a,b=c.interpolate(s),c.interpolate(s+3)
            if route.covers(a) and VOIES.distance(a)>2.2 and not autre.intersects(LineString((a,b))):tirets+=[a.coords[0],b.coords[0]]

# ---------- bâtiments ----------
def bati(p,t,i):
    b=t["building"];c=p.representative_point();a=p.area;ancien=c.distance(Point(CONF["centre"][0]))<CONF["centre"][1];h=None
    try:h=float(t["height"]) or None
    except(KeyError,ValueError):pass
    lv=re.match(r"\d+",t.get("building:levels",""));r=(int(c.x*7)+int(c.y*13))%5
    if h is None and lv and int(lv[0]):h=3*int(lv[0])+1
    if h is None:h={"house":7,"detached":7,"semidetached_house":7,"garage":3,"garages":3,"shed":3,"service":4,"hut":3,"apartments":(13,16,13,16,13)[r],"dormitory":13,"church":15,"hospital":16,"university":10,"retail":6,"supermarket":7,"industrial":7,"commercial":10,"office":13,"houseboat":3.5,"parking":9}.get(b)
    if h is None:h=3.5 if a<35 else (13,16,13,10,16)[r] if ancien and a>60 else 4 if a<60 else 7 if a<260 else 10
    st=1 if ancien and b in("yes","apartments","house","residential","hotel","civic","public","church","government") and h<=20 or b=="church" else 2 if b in("industrial","retail","commercial","supermarket","sports_centre","sports_hall","parking","office","warehouse","transportation","train_station") else 0
    return [round(h,1),st,code(list(p.exterior.coords)[:-1])]
BAT=[bati(p,t,i) for i,(p,t) in enumerate(bat) if p.distance(VOIES)<320]

# ---------- végétation, places, petits détails ----------
HORS=unary_union([VOIES.buffer(1.7),EAU,route]);shapely.prepare(HORS)
def plats(test,mini=20):
    o=[]
    for e in E:
        if e["type"]=="node" or not test(e["t"]):continue
        p=surface(e)
        if p is None:continue
        for q in polys((p.difference(HORS) if HORS.intersects(p) else p).simplify(.3)):
            if q.area>mini:o.append(anneaux(q))
    return o
arbres=[xz(e) for e in E if e["type"]=="node" and e["t"].get("natural")=="tree"]
for e in W:
    if e["t"].get("natural")=="tree_row":l=LineString(G(e));arbres+=[l.interpolate(s).coords[0] for s in range(3,int(l.length),8)]
dedans=STRtree([p for p,_ in bat]);MOUILLE=EAU.difference(TABLIERS).buffer(1);shapely.prepare(MOUILLE);arbres=[p for p in arbres if not MOUILLE.contains(Point(p)) and not any(bat[i][0].contains(Point(p)) for i in dedans.query(Point(p)))]
rues=[]
for m in morceaux:rues.append([0,round(m["w"],1),0,code(LineString(m["p"]).simplify(.15).coords)])
for e in W:
    h=e["t"].get("highway");c=2 if h=="cycleway" else 1 if h in("footway","path","pedestrian") else None
    if c is None or e["t"].get("tunnel") or e["t"].get("indoor") or e["t"].get("area")=="yes" or e["t"].get("layer","0").startswith("-"):continue
    l=LineString(G(e))
    if l.distance(VOIES)>200 or l.length<2:continue
    pont=1 if e["t"].get("bridge")=="yes" and not TABLIERS.buffer(1).covers(l) else 0
    rues.append([c,large(e["t"]),pont,code(l.simplify(.2).coords)])
for e in ponts:                                    # ponts routiers à l'écart du tram
    l=LineString(G(e))
    if e["t"].get("highway") in AUTO and not TABLIERS.buffer(2).covers(l):rues.append([0,large(e["t"]),1,code(l.coords)])
reels=[]
for e in E:
    if e["type"]=="node" and e["t"].get("railway")=="tram_level_crossing":
        p=xz(e)
        if Point(p).distance(VOIES)<4 and not any(dist(p,q)<15 for q in reels):reels.append(p)
autres=[LineString(G(e)) for e in W if e["t"].get("railway")=="tram"]
RELEVE=unary_union(RELEVE).buffer(.12);autres=[r for r in autres if r.difference(RELEVE).length>3]

def cases(p,c=200):
    """le jeu range chaque morceau de chaussée dans la case de 200 m de son centre : aucun ne doit en déborder"""
    x0,y0,x1,y1=p.bounds;return [r for i in range(math.floor(x0/c),math.floor(x1/c)+1) for q in polys(p.intersection(box(i*c,y0,i*c+c,y1))) for j in range(math.floor(q.bounds[1]/c),math.floor(q.bounds[3]/c)+1) for r in polys(q.intersection(box(i*c,j*c,i*c+c,j*c+c)))]
rnd=lambda l:[[round(a,1),round(b,1)] for a,b in l]
s1n=[n for n,_ in S1];A,B=s1n[0],s1n[-1]
MONDE=dict(main=code(v1,100),ret=code(v2,100),st=[q for _,q in S1],st2=[q for _,q in S2],vit=VIT,
  rues=rues,bat=BAT,rails=[code(r.coords,100) for r in autres],eau=[[d,anneaux(p)] for d,p in eau],sol=[anneaux(p) for p in polys(sol)],
  tabliers=[anneaux(p) for p in tabliers],reels=rnd(reels),
  parcs=plats(lambda t:t.get("leisure") in("park","garden"),250),herbe=plats(lambda t:t.get("landuse") in("grass","flowerbed","meadow","allotments") or t.get("natural")=="shrubs"),
  bois=plats(lambda t:t.get("landuse")=="forest" or t.get("natural")=="wood",60),
  aires=plats(lambda t:t.get("highway")=="pedestrian" and t.get("area")=="yes" or t.get("place")=="square",40),
  parkings=plats(lambda t:t.get("amenity")=="parking" and "building" not in t and t.get("parking") in(None,"surface"),60),
  terrains=plats(lambda t:t.get("leisure")=="pitch",60),haies=[code(G(e)) for e in W if e["t"].get("barrier")=="hedge" and dist(G(e)[0],G(e)[-1])>1],
  toits=[code(list(p.simplify(.2).exterior.coords)[:-1]) for p,_ in toits if p.area<2000 and p.distance(VOIES)<150],
  quais=[anneaux(q) for e in W if "platform" in(e["t"].get("highway"),e["t"].get("public_transport"),e["t"].get("railway")) and (p:=surface(e)) is not None for q in polys(p) if q.area>8],
  arbres=code(arbres),
  res=dict(st={},h={A+"|"+B:[[n,m*60] for n,m in zip(s1n,CONF["minutes1"])],B+"|"+A:[[n,m*60] for n,m in zip(s1n[::-1],CONF["minutes2"])]}),
  gare=[round(v,2) for v in REPERE],partages=Z,
  **{k:[] for k in("fer","coupe","passer","fosse","creux","ponts","stade")})
ROUTE=dict(trot=[anneaux(p) for p in polys(trot) if p.area>2],files=[[code(p),s,g] for p,s,g in files],sol=[anneaux(q) for p in polys(route) if p.area>1 for q in cases(p) if q.area>.05],rives=[code(r) for r in rives],tirets=code(tirets))
retoucher(N,MONDE,ROUTE)
js=lambda o:json.dumps(o,ensure_ascii=False,separators=(",",":"))
sortie=re.sub(r"[^/]*$","",sys.argv[0])+"../js/ligne%d-donnees.js"%N
open(sortie,"w").write("/* ligne %d : produit par outils/osm.py, ne pas modifier à la main. © contributeurs OpenStreetMap (ODbL), horaires Naolib (GTFS) */\n"%N
  +"export const LIGNE="+js(dict(stops=[dict(n=n,t=m*60) for n,m in zip(s1n,CONF["minutes1"])]))+";\nexport const ROUTE="+js(ROUTE)+";\nexport const MONDE="+js(MONDE)+";\nexport const FRACHON=null;\n")
print("voies",round(L1.length),round(L2.length),"| partage",Z,"| bâtiments",len(BAT),"percés",[(t.get("name"),round(p.area)) for p,t in perces],"| files",len(files),collections.Counter(f[2] for f in files),"| eau",[(d,round(p.area)) for d,p in eau if p.area>3000],"| ponts",[round(p.area) for p in tabliers],"| rues",len(rues),"| arbres",len(arbres),"| reels",len(reels))
for (n,a),(_,b) in zip(S1,S2[::-1]):print(n.ljust(26),a,b)
print(VIT)
print({k:len(js(v)) for k,v in {**MONDE,**{"R."+k:v for k,v in ROUTE.items()}}.items() if len(js(v))>4000})
