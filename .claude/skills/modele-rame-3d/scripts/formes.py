"""Bibliothèque de formes pour construire une rame par script (Blender via bpy + shapely). Points au repère glTF : (x, y hauteur, z recul depuis l'avant).
On décrit des pièces avec panneau(), tube(), tour()..., puis pose() les transforme en objets rangés sous une voiture. Exemple complet et test : python formes.py <dossier>."""
import bpy,bmesh,math,re,sys,os,json
from mathutils import Vector as V
from mathutils.geometry import delaunay_2d_cdt
from shapely.geometry import Polygon,Point,box
from shapely.ops import unary_union
N=2                                   # finesse : 0 éco, 1 standard, 2 ultra
K=lambda e,s,u:(e,s,u)[N]             # une valeur par finesse : un seul script, donc trois modèles qui restent la même rame
M={};P={}                             # matières ; pièces en attente {nom: [matière, sommets, faces]}
def matiere(cle,nom,hexa,rugosite=.5,alpha=1,metal=0,emission=0,deux_faces=False):
    m=bpy.data.materials.new(nom);m.use_nodes=True;b=m.node_tree.nodes["Principled BSDF"];c=[(v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4) for v in bytes.fromhex(hexa)]+[1]
    for k,v in(("Base Color",c),("Roughness",rugosite),("Metallic",metal),("Alpha",alpha)):b.inputs[k].default_value=v
    if emission:b.inputs["Emission Color"].default_value=c;b.inputs["Emission Strength"].default_value=emission
    if alpha<1:m.surface_render_method="BLENDED"
    m.diffuse_color=c[:3]+[alpha];m.use_backface_culling=not deux_faces;M[cle]=m;return m
def ajoute(nom,m,vs,fs):
    p=P.setdefault(nom,[m,[],[]]);n=len(p[1]);p[1]+=[tuple(v) for v in vs];p[2]+=[tuple(n+i for i in f) for f in fs]
def pose(prefixe,parent,demi_tour=None):
    """Crée les objets en attente sous « parent ». demi_tour = longueur de la rame : la voiture arrière est l'avant tourné de 180° (jamais un miroir)."""
    bpy.context.view_layer.update();inv=parent.matrix_world.inverted();r=[]
    f=(lambda p:V((-p[0],-demi_tour+p[2],p[1]))) if demi_tour else (lambda p:V((p[0],-p[2],p[1])))
    for nom,(m,vs,fs) in P.items():
        me=bpy.data.meshes.new(f"{prefixe}_{nom}");me.from_pydata([inv@f(v) for v in vs],[],fs);me.materials.append(M[m]);b=bmesh.new();b.from_mesh(me);bmesh.ops.remove_doubles(b,verts=b.verts,dist=2e-4)
        bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me);b.free();me.uv_layers.new(name="UVMap");me.polygons.foreach_set("use_smooth",[True]*len(me.polygons));me.set_sharp_from_angle(angle=math.radians(28))
        o=bpy.data.objects.new(me.name,me);bpy.context.collection.objects.link(o);o.parent=parent;r.append(o)
    P.clear();return r
def noeud(nom,z,parent=None):
    o=bpy.data.objects.new(nom,None);bpy.context.collection.objects.link(o);o.parent=parent;o.location=(0,-z,0);bpy.context.view_layer.update();return o
# ---- contours plans ----
def rect(a,b,y0,y1,r=0):return box(a+r,y0+r,b-r,y1-r).buffer(r,quad_segs=K(2,3,5)) if r else box(a,y0,b,y1)
def courbe(a,b,c,n=None):n=n or K(3,5,8);return [tuple((1-t)**2*p+2*t*(1-t)*q+t*t*s for p,q,s in zip(a,b,c)) for t in[i/n for i in range(n+1)]]
def lisse(l,n):
    """Courbe qui passe par tous les points donnés."""
    l=[tuple(2*a-b for a,b in zip(l[0],l[1]))]+list(l)+[tuple(2*a-b for a,b in zip(l[-1],l[-2]))];r=[]
    for a,b,c,e in zip(l,l[1:],l[2:],l[3:]):r+=[tuple(.5*(2*y+(z-x)*t+(2*x-5*y+4*z-w)*t*t+(3*y-x-3*z+w)*t**3) for x,y,z,w in zip(a,b,c,e)) for t in[i/n for i in range(n)]]
    return r+[l[-2]]
def panneau(couches,fond,contour,pos,trous=None,bord=.05,tableau=None,coupes=()):
    """Tôle découpée d'un seul tenant : couches = [(nom, matière, forme, relief en m)] du dessus vers le dessous ; fond = (nom, matière, None, relief).
    pos(u, v, relief) -> point ; trous = baies de porte ; bord = profondeur des tranches ; tableau = (nom, matière) des tranches des trous ; coupes = lignes où recouper la tôle quand pos() la courbe (nez, siège).
    Vitres, joints, bandes et livrée sortent du même découpage : ils ne se chevauchent pas, donc aucun scintillement."""
    pts=[];ar=[]
    polys=lambda f:[g for g in getattr(f,"geoms",[f]) if g.geom_type=="Polygon" and g.area>1e-7]
    couches=[(n,m,f.intersection(contour),o) for n,m,f,o in couches]
    for f in [contour]+([trous.intersection(contour)] if trous else [])+[c[2] for c in couches]:
        for g in polys(f):
            for r in [g.exterior,*g.interiors]:l=list(r.coords)[:-1];n=len(pts);k=len(l);pts+=[V(p) for p in l];ar+=[(n+i,n+(i+1)%k) for i in range(k)]
    for l in coupes:n=len(pts);pts+=[V(p) for p in l];ar+=[(n+i,n+i+1) for i in range(len(l)-1)]
    vs,_,fs,*_=delaunay_2d_cdt(pts,ar,[],0,1e-5);par={};cotes={};inf=lambda k:fond if k<0 else couches[k]
    for f in fs:
        a,b,c=(vs[i] for i in f);q=Point((a+b+c)/3)
        if abs((b-a).cross(c-a))<1e-8 or not contour.contains(q) or trous and trous.contains(q):continue
        k=next((i for i,c_ in enumerate(couches) if c_[2].contains(q)),-1);par.setdefault(k,[]).append(f)
        for i in range(3):cotes.setdefault(frozenset((f[i],f[(i+1)%3])),[]).append((k,f[i],f[(i+1)%3]))
    for k,l in par.items():
        n,m,_,o=inf(k);ix={};ff=[[ix.setdefault(i,len(ix)) for i in f] for f in l];ajoute(n,m,[pos(*vs[i],o) for i in ix],ff)
    for l in cotes.values():          # tranches entre deux reliefs, et au bord des trous
        if len(l)==2 and l[0][0]!=l[1][0]:
            a,b=sorted(l,key=lambda t:-inf(t[0])[3]);oa,ob=inf(a[0])[3],inf(b[0])[3]
            if oa-ob<1e-6:continue
        elif len(l)==1 and bord:a=l[0];oa=inf(a[0])[3];ob=-bord
        else:continue
        n,m=inf(a[0])[:2]
        if len(l)==1 and trous and tableau and trous.distance(Point((vs[a[1]]+vs[a[2]])/2))<1e-4:n,m=tableau
        ajoute(n,m,[pos(*vs[a[1]],oa),pos(*vs[a[1]],ob),pos(*vs[a[2]],ob),pos(*vs[a[2]],oa)],[(0,1,2,3)])
# ---- volumes ----
def bloc(nom,m,x0,x1,y0,y1,z0,z1):ajoute(nom,m,[(x,y,z) for y in(y0,y1) for z in(z0,z1) for x in(x0,x1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)])
def plaque(nom,m,pts):ajoute(nom,m,pts,[tuple(range(len(pts)))])
def repere(o,axe,haut=(0,1,0)):n=V(axe).normalized();h=V((0,0,1)) if abs(n.dot(V(haut)))>.99 else V(haut);u=h.cross(n).normalized();return V(o),u,n.cross(u),n
def tour(nom,m,o,axe,profil,seg=None):
    """Solide de révolution : profil = [(abscisse le long de l'axe, rayon)]. Roues, phares, boutons, ressorts."""
    seg=seg or K(8,12,20);o,u,w,n=repere(o,axe);v=[o+n*a+u*r*math.cos(2*math.pi*i/seg)+w*r*math.sin(2*math.pi*i/seg) for a,r in profil for i in range(seg)];k=len(profil)
    ajoute(nom,m,v,[(j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i) for j in range(k-1) for i in range(seg)]+[tuple(range(seg))[::-1],tuple(range((k-1)*seg,k*seg))])
def coude(a,b,c,r,n=None):n=n or K(1,3,5);a,b,c=V(a),V(b),V(c);p=b+(a-b).normalized()*r;q=b+(c-b).normalized()*r;return [tuple(p.lerp(b,t).lerp(b.lerp(q,t),t)) for t in[i/n for i in range(n+1)]]
def tube(nom,m,pts,r=.016,seg=None,ferme=False):
    """Barre ou câble le long de « pts » ; passer les angles par coude() pour des mains courantes vraiment cintrées."""
    seg=seg or K(3,5,8);n=len(pts);u=None;v=[]
    for i in range(n):
        a,b=(pts[(i-1)%n],pts[(i+1)%n]) if ferme else (pts[max(i-1,0)],pts[min(i+1,n-1)]);t=(V(b)-V(a)).normalized();u=(t.cross(V((.31,.77,.55))) if u is None else u-t*u.dot(t)).normalized();w=t.cross(u)
        v+=[V(pts[i])+(u*math.cos(2*math.pi*k/seg)+w*math.sin(2*math.pi*k/seg))*r for k in range(seg)]
    f=[(i*seg+k,i*seg+(k+1)%seg,((i+1)%n)*seg+(k+1)%seg,((i+1)%n)*seg+k) for i in range(n if ferme else n-1) for k in range(seg)];ajoute(nom,m,v,f if ferme else f+[tuple(range(seg))[::-1],tuple(range((n-1)*seg,n*seg))])
def soufflet(z,demi,w,y0,y1,m="joint",pli=.045):
    """Tunnel plissé centré en z ; demi = demi-longueur, à prendre supérieure d'au moins 5 cm au demi-écart entre caisses."""
    n=K(7,13,15);pr=lambda e:[(c*x,y) for c,x,y in((-1,w-e,y0),(-1,w-e,y1-.16),(-1,w-.13-e*.7,y1-e),(1,w-.13-e*.7,y1-e),(1,w-e,y1-.16),(1,w-e,y0))]
    ajoute("Soufflet",m,[(x,y,z-demi+2*demi*i/(n-1)) for i in range(n) for x,y in pr(0 if i%2 else pli)],[(a*6+i,a*6+i+1,a*6+7+i,a*6+6+i) for a in range(n-1) for i in range(5)])
def cadre_bout(z,w,y0,y1,vide,m="joint"):
    """Anneau noir au bout d'une caisse, autour du soufflet : en courbe, on ne voit plus la tranche claire des garnitures. vide = (demi-largeur, bas, haut) du passage."""
    a,b,c=vide;e=[(-w,y0),(-w,y1),(w,y1),(w,y0)];i=[(-a,b),(-a,c),(a,c),(a,b)];ajoute("Cadre_soufflet",m,[(*p,z) for p in e+i],[(k,k+1,k+5,k+4) for k in range(3)])
# ---- finitions sur les objets posés ----
def orienter(objets,vers):
    """Retourne chaque face dont l'endroit ne regarde pas vers(centre) (vecteur Blender : z en haut). À faire sur planchers, plafonds, garnitures, doublures : « recalculer les normales » se trompe sur les surfaces ouvertes."""
    bpy.context.view_layer.update()
    for o in objets:
        W=o.matrix_world;b=bmesh.new();b.from_mesh(o.data);b.normal_update();bmesh.ops.reverse_faces(b,faces=[f for f in b.faces if (W.to_3x3()@f.normal).dot(V(vers(W@f.calc_center_median())))<-1e-5]);b.to_mesh(o.data);b.free()
VERS_HAUT=lambda c:(0,0,1)
VERS_COULOIR=lambda c:(-c.x,0,(1.9-c.z)*.6)
VERS_DEHORS=lambda c:(c.x,0,0)
def uv_monde(o,echelle_u,echelle_v):
    """Même densité de texture partout : UV tirées de la position (u le long de la rame, v = hauteur)."""
    u=o.data.uv_layers.active;W=[o.matrix_world@v.co for v in o.data.vertices]
    for l in o.data.loops:x,y,z=W[l.vertex_index];u.data[l.index].uv=((-y+abs(x))/echelle_u,z/echelle_v)
def regrouper(racines,garder=r"_Porte_\d+$|Marchepied|Retro_"):
    """Standard et Éco : joint les pièces fixes par (voiture, matière). Ne traverse jamais un nœud animé (garder). Le nombre d'objets pèse autant que les triangles sur téléphone."""
    g={}
    for o in [o for o in bpy.data.objects if o.type=="MESH"]:
        p=o.parent
        while p and p not in racines and not re.search(garder,p.name):p=p.parent
        if p:g.setdefault((p,o.data.materials[0].name),[]).append(o)
    for (p,_),l in g.items():
        for o in l:w=o.matrix_world.copy();o.parent=p;o.matrix_parent_inverse.identity();o.matrix_world=w
        if len(l)>1:
            with bpy.context.temp_override(active_object=l[0],object=l[0],selected_objects=l,selected_editable_objects=l):bpy.ops.object.join()
def exporter(f):bpy.context.scene.frame_set(1);bpy.ops.export_scene.gltf(filepath=f,export_apply=True,export_morph_animation=False,export_animation_mode="SCENE",export_anim_scene_split_object=False,export_image_format="AUTO")
def triangles():return sum(len(p.vertices)-2 for o in bpy.data.objects if o.type=="MESH" for p in o.data.polygons)
if __name__=="__main__":              # mini-rame de deux voitures : sert d'exemple et de test aux autres scripts
    D=sys.argv[1];N=int(sys.argv[2]) if len(sys.argv)>2 else 2;L=20.44;bpy.ops.wm.read_factory_settings(use_empty=True)
    for a in(("blanc","Caisse","f4f5f2",.35),("bande","Livree","d08a2a",.35),("joint","Joint","0c0d0f",.6),("verre","Vitres","16222b",.05,.5),("creme","Habillage","e3dab2",.7),("sol","Sol","4a4d52",.9),("fer","Chassis","26221f",.8)):matiere(*a,deux_faces=a[0] in("creme","sol","blanc","bande"))      # vraie rame : doublure intérieure plutôt que tôle à deux faces
    rame=noeud("Rame",0);av,so,ar=noeud("Voiture_1",5,rame),noeud("Soufflet_1",10.22,rame),noeud("Voiture_2",15.44,rame)
    for pre,par,dt in(("V1",av,None),("V2",ar,L)):
        vit=[rect(z,z+1.8,1.6,2.7,.08) for z in(1.,3.4,5.8,7.9)];j=unary_union([v.buffer(.035) for v in vit])
        for c in(-1,1):
            panneau([("Vitres","verre",unary_union(vit),-.012),("Joints","joint",j,0.),("Bande","bande",box(-1,1.35,11,1.5),.002)],("Flanc","blanc",None,0.),box(0,.5,10,3.1),lambda z,y,o,c=c:(c*(1.2+o),y,z))
            panneau([],("Garniture","creme",None,-.03),box(.02,.9,9.98,2.95),lambda z,y,o,c=c:(c*(1.2+o),y,z),j,0)
        plaque("Toit","blanc",[(-1.2,3.1,0),(1.2,3.1,0),(1.2,3.1,10),(-1.2,3.1,10)]);plaque("Plafond","creme",[(-1.19,2.95,0),(1.19,2.95,0),(1.19,2.95,9.98),(-1.19,2.95,9.98)]);plaque("Sol","sol",[(-1.19,.9,0),(1.19,.9,0),(1.19,.9,10),(-1.19,.9,10)])
        bloc("Nez","blanc",-1.2,1.2,.5,3.1,-.02,.02);bloc("Longeron_Chassis","fer",-1,1,.45,.6,1,8.5);cadre_bout(10.002,1.19,.55,3.09,(1.05,.88,2.94))
        l=pose(pre,par,dt);orienter([o for o in l if o.name.endswith("_Sol")],VERS_HAUT);orienter([o for o in l if re.search("Garniture|Plafond",o.name)],VERS_COULOIR);orienter([o for o in l if re.search("Flanc|Vitres|Joints|Bande",o.name)],lambda c:(c.x,0,0))
    soufflet(10.22,.30,1.13,.55,3.05);plaque("Sol","sol",[(-1.09,.896,9.91),(1.09,.896,9.91),(1.09,.896,10.53),(-1.09,.896,10.53)]);plaque("Plafond","creme",[(-1.05,2.93,9.91),(1.05,2.93,9.91),(1.05,2.93,10.53),(-1.05,2.93,10.53)])
    l=pose("S1",so);M["joint"].use_backface_culling=False;orienter([o for o in l if o.name=="S1_Sol"],VERS_HAUT)
    if N<2:regrouper([av,so,ar])
    print("RES",triangles(),"triangles",sum(o.type=="MESH" for o in bpy.data.objects),"objets");bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(D+"/mini.blend"));exporter(os.path.abspath(D+"/mini-droite.glb"))
    json.dump({"longueur":L,"demi_largeur":1.2,"cabine":.5,"sol":[[0,L,.9]],"articulations":[{"z":10.22,"avant":"Voiture_1","soufflet":"Soufflet_1","arriere":"Voiture_2"}],"lacet_max":16,"pente_max":1.6,"lacet_forme":24,"soufflet_y":[.55,3.05],"vitres":["Vitres"],"dessous":"_Chassis$","souples":"_(Soufflet|Sol|Plafond)$"},open(D+"/rame.json","w"),indent=1)
