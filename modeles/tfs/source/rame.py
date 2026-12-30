import sys
S=sys.argv[1];N=int(sys.argv[2]) if len(sys.argv)>2 else 2;NOM=("eco","standard","ultra")[N];K=lambda e,s,u:(e,s,u)[N]    # finesse
exec(open(S+"/nez.py").read().split("bpy.ops.file.pack_all")[0])
import re
T=S+"/tex/";mm=.087
# ================= matières texturées =================
def image(f,donnee=False):
    i=D.images.get(f) or D.images.load(T+f)
    if donnee:i.colorspace_settings.name="Non-Color"
    return i
def texture(m,coul,facteur=None,rug=None,relief=None,force=.5):
    nt=m.node_tree;b=next(n for n in nt.nodes if n.type=="BSDF_PRINCIPLED");t=nt.nodes.new("ShaderNodeTexImage");t.image=image(coul)
    if facteur:
        x=nt.nodes.new("ShaderNodeMix");x.data_type="RGBA";x.blend_type="MULTIPLY";x.inputs[0].default_value=1;x.inputs[7].default_value=b.inputs["Base Color"].default_value[:]
        nt.links.new(t.outputs[0],x.inputs[6]);nt.links.new(x.outputs[2],b.inputs["Base Color"])
    else:nt.links.new(t.outputs[0],b.inputs["Base Color"])
    if rug:
        r=nt.nodes.new("ShaderNodeTexImage");r.image=image(rug,True);s=nt.nodes.new("ShaderNodeSeparateColor");nt.links.new(r.outputs[0],s.inputs[0]);nt.links.new(s.outputs[1],b.inputs["Roughness"])
    if relief:
        r=nt.nodes.new("ShaderNodeTexImage");r.image=image(relief,True);n=nt.nodes.new("ShaderNodeNormalMap");n.inputs[0].default_value=force;nt.links.new(r.outputs[0],n.inputs[1]);nt.links.new(n.outputs[0],b.inputs["Normal"])
for k in("blanc","vert"):texture(M[k],"patine.jpg",True,"patine_rugosite.jpg","patine_relief.png")
texture(M["gris"],"gris_poussiere.jpg")
M["fer"]=mat("Bogies","26221f",.8);texture(M["fer"],"bogie.jpg")
M["acier"]=mat("Roues_acier","8d9094",.35,1,0,.8);M["marche"]=mat("Marche_antiderapant","55595e",.9);M["jaune"]=mat("Nez_de_marche","f2c53a",.6);M["baguette"]=mat("Baguettes_vitres","aeb4b8",.35,1,0,.5)
M["glace"]=mat("Vitres","131c22",.04,.5);M["grille"]=mat("Ouies","15181b",.8)
M["console"]=mat("Console","5b6272",.38);M["sombre"]=mat("Cabine_sombre","17191d",.85);M["paroi"]=mat("Cabine_parois","3a3e46",.8);M["manette"]=mat("Manette","cfd6a0",.4);M["urgence"]=mat("Arret_urgence","d5281c",.3);M["touche"]=mat("Touches","e9ead0",.4);M["touchej"]=mat("Touches_jaunes","ecd35a",.4)
M["touchev"]=mat("Touches_vertes","cfe3bd",.4);M["tabcab"]=mat("Boitier_jaune","f2d411",.4);M["combi"]=mat("Combine","0f1012",.35);M["levier"]=mat("Commutateur","8b9080",.5);M["siegen"]=mat("Cabine_siege","1b1c20",.95)
TAB=D.materials.new("Tableau_de_bord");TAB.use_nodes=True;texture(TAB,"tableau.jpg")
for nom,f in(("Sol","sol.jpg"),):texture(D.materials[nom],f)
M["SOL"]=D.materials["Sol"]
M["inox"]=mat("Salon_inox","b9bcbe",.28,1,0,.85);M["bronze"]=mat("Portes_interieur","5f554a",.55);M["marcheb"]=mat("Salon_nez_marche","b9a888",.7);M["creme"]=D.objects["Av_Habillage_creme"].data.materials[0]
# ================= ménage : ce qui est remplacé =================
EFF=re.compile(r"^(Av|Ce|Ar)_(Flanc_.*|Vitres|Seuils|Plafond_grilles|Toit_blanc|Bogies|Roues|Chassis|Sieges_\w+|Barres|Habillage_creme|Sol|Nez_de_marche|Plafond|Coffres_toit_grilles)$|^S\d_(Bogies|Roues|Toit_blanc|Soufflet)$|_Porte_\d+_|_Poste_")
for o in [o for o in D.objects if o.type=="MESH" and EFF.search(o.name)]:D.objects.remove(o)
P.clear();bpy.context.view_layer.update()
for o in D.objects:      # habillage intérieur : ne dépasse plus au ras des vitres abaissées
    if o.name.endswith("Habillage_creme"):
        h=1.24 if o.name[:2]=="Ce" else 1.62
        for v in o.data.vertices:
            if abs(v.co.x)>1.1 and 1.2<v.co.z<1.95:v.co.z=h
            elif abs(v.co.x)>1.1 and v.co.z<.6:v.co.z=.67
def vider(parent,arriere,pre):
    r=[pose(pre+"_"+n,p,parent,arriere) for n,p in P.items()];P.clear();return r
# ================= panneaux en relief =================
def panneau(couches,fond,contour,pos,trous=None,bord=.05,coupes=()):
    """couches : (nom, matière, forme, relief) du dessus vers le dessous ; trous : zone sans matière"""
    pts=[];ed=[]
    def lg(l,ferme=True):n=len(pts);pts.extend(V(p) for p in l);k=len(l);ed.extend((n+i,n+(i+1)%k) for i in range(k if ferme else k-1))
    polys=lambda f:[g for g in getattr(f,"geoms",[f]) if g.geom_type=="Polygon" and g.area>1e-7]
    couches=[(n,m,f.intersection(contour),o) for n,m,f,o in couches]
    for f in [contour]+([trous.intersection(contour)] if trous else [])+[c[2] for c in couches]:
        for g in polys(f):
            for r in [g.exterior,*g.interiors]:lg(list(r.coords)[:-1])
    for l in coupes:lg(l,False)
    vs,_,fs,*_=delaunay_2d_cdt(pts,ed,[],0,1e-5);par={};ar={}
    def zone(q):
        if not contour.contains(q) or trous and trous.contains(q):return None
        return next((i for i,c in enumerate(couches) if c[2].contains(q)),-1)
    inf=lambda k:fond if k<0 else couches[k]
    for f in fs:
        a,b,c=(vs[i] for i in f)
        if abs((b-a).cross(c-a))<1e-8:continue
        k=zone(Point((a+b+c)/3))
        if k is None:continue
        par.setdefault(k,[]).append(f)
        for i in range(3):ar.setdefault(frozenset((f[i],f[(i+1)%3])),[]).append((k,f[i],f[(i+1)%3]))
    for k,l in par.items():
        n,m,_,o=inf(k);ix={};ff=[[ix.setdefault(i,len(ix)) for i in f] for f in l];ajoute(n,m,[pos(*vs[i],o) for i in ix],ff)
    for l in ar.values():
        if len(l)==2 and l[0][0]!=l[1][0]:
            a,b=sorted(l,key=lambda t:-inf(t[0])[3]);oa,ob=inf(a[0])[3],inf(b[0])[3]
            if oa-ob<1e-6:continue
        elif len(l)==1 and bord:a=l[0];oa=inf(a[0])[3];ob=-bord
        else:continue
        n,m=inf(a[0])[:2]
        if len(l)==1 and trous and trous.distance(Point((vs[a[1]]+vs[a[2]])/2))<1e-4:n,m="Embrasures","bronze";ajoute(n,m,[pos(*vs[a[1]],oa),pos(*vs[a[1]],ob),pos(*vs[a[2]],ob),pos(*vs[a[2]],oa)],[(0,1,2,3)])
R2=lambda a,b,z0,z1,r=0,q=K(2,3,5):box(a,z0,b,z1).buffer(-r,join_style=2).buffer(r,quad_segs=q) if r else box(a,z0,b,z1)
LIGNE=(1.49,1.60);BANDE=(.67,1.0);BAS=.66            # trait vert, bande en relief, limite du gris : alignés sur le nez
VIT=(1.665,2.76);BASSE=(1.31,2.42);HP=2.90;ZM=(.37,.56)     # vitres, vitres basses de la voiture centrale, haut des portes, marchepied
def virgule(o):   # grande courbe verte : part dans la vitre, retombe sur la porte arrière ; o = bord avant de la porte
    h=courbe((o-2.35,1.97),(o-.95,2.13),(o+.16,1.47),7)+courbe((o+.16,1.47),(o+.78,1.13),(o+1.27,.88),3)[1:]
    b=courbe((o-2.31,1.85),(o-1.05,1.97),(o+.05,1.42),7)+courbe((o+.05,1.42),(o+.68,1.09),(o+1.27,.88),3)[1:-1]
    return Polygon(h+b[::-1])
def habille(vitres,z,verre="Vitrage",creux=K(0.,-.014,-.014)):
    c=[]
    for a,b,h in vitres:
        c.append(("Baguettes","baguette",box(a,h-.012,b,h+.012),creux)) if h else None
        c.append((verre,"glace",R2(a,b,*z,.07),creux));
    for a,b,h in vitres:c.append(("Joints","joint",R2(a-.035,b+.035,z[0]-.035,z[1]+.035,.10),0.))
    return c
HAB=lambda:[("Trait_vert","vert",box(-99,LIGNE[0],99,LIGNE[1]),0.),("Bande_basse","blanc",box(-99,BANDE[0],99,BANDE[1]),.018),("Bas_gris","gris",box(-99,0,99,BAS),-.004)]
BL=("Flanc","blanc",None,0.)
PORTES={};POIGNEES=[]
for o in D.objects:
    if o.type=="EMPTY" and re.match(r"^(Av|Ce|Ar)_Porte_\d+$",o.name):PORTES[o.name]=o
def voiture(pre,parent,arriere,milieu,d0,d1,portes,vit,basses,creux,courbeverte,ouies):
    pd=[(milieu+y*mm,w*mm) for y,w in portes];mi=pre=="Ce"
    for c in(-1,1):
        pos=lambda d,z,o,c=c:(c*(1.2+o),d,z)
        v=[(milieu+a*mm,milieu+b*mm,2.50) for a,b in vit];vb=[(milieu+a*mm,milieu+b*mm,2.18) for a,b in basses]
        tr=unary_union([box(d-w/2,.1,d+w/2,HP) for d,w in pd]+[Polygon(q) for q in creux])
        dec=virgule(pd[courbeverte][0]-pd[courbeverte][1]/2) if courbeverte is not None else None
        co=([("Courbe_verte","vert",dec,0.)] if dec else [])+habille(v,VIT)+habille(vb,BASSE)+HAB()
        jv=[R2(a-.03,b_+.03,z[0]-.03,z[1]+.03,.095) for l_,z in((v,VIT),(vb,BASSE)) for a,b_,_ in l_]
        panneau([],("Doublure_flanc","creme",None,-.005),box(d0+.01,.675,d1-.01,2.84),pos,unary_union([box(d-w/2-.002,.1,d+w/2+.002,HP) for d,w in pd]+jv),0)
        # sous les portes, la jupe grise descend sous le marchepied
        panneau(co,BL,box(d0,.204,d1,3.045),pos,tr,.045,[[(x,.204),(x,3.045)] for x in(d0+1e-4,d1-1e-4)])
        for d,w in pd:
            ajoute("Bas_gris","gris",[pos(d-w/2,.204,-.004),pos(d+w/2,.204,-.004),pos(d+w/2,ZM[0]-.006,-.004),pos(d-w/2,ZM[0]-.006,-.004)],[(0,1,2,3)])
            for q in((d-w/2-.014,d-w/2,.36,HP+.014),(d+w/2,d+w/2+.014,.36,HP+.014),(d-w/2,d+w/2,HP,HP+.014)):ajoute("Encadrements","joint",[pos(q[0],q[2],.0015),pos(q[1],q[2],.0015),pos(q[1],q[3],.0015),pos(q[0],q[3],.0015)],[(0,1,2,3)])
        for do in ouies:
            for i in range(6):
                for j in range(3):a=do+i*.135;z=2.90+j*.038;ajoute("Ouies","grille",[pos(a,z,.002),pos(a+.10,z,.002),pos(a+.10,z+.02,.002),pos(a,z+.02,.002)],[(0,1,2,3)])
    # toit galbé, dans le prolongement du nez
    pr=[(1.2,3.045),(1.212,3.09),(1.208,3.14),(1.15,3.20),(1.06,3.25),(.88,3.285)];pr=pr+[(-x,z) for x,z in pr[::-1]];n=len(pr)
    ajoute("Toit_voiture","blanc",[(x,d,z) for d in(d0,d1) for x,z in pr],[(i,i+1,n+i+1,n+i) for i in range(n-1)]+[tuple(range(n)),tuple(range(n,2*n))])
    vider(parent,arriere,pre)
    # vantaux : chacun dans le groupe que le jeu fait coulisser
    k=0
    for d,w in pd:
        for a,b in([(d-w/2,d+w/2)] if w<1 else [(d-w/2,d),(d,d+w/2)]):
            for c in(-1,1):
                pos=lambda q,z,o,c=c:(c*(1.196+o),q,z);g=.10 if b-a<.75 else .15
                a1,b1=a+.007,b-.007;co=[("Courbe_verte","vert",dec,0.)] if dec and abs(d-pd[courbeverte][0])<.1 else []
                P.clear();panneau(co+habille([(a1+g,b1-g,None)],BASSE if mi else VIT)+HAB(),BL,box(a1,ZM[1]+.008,b1,HP-.007),pos,None,0)
                zb,zh=(BASSE if mi else VIT);panneau([],("Interieur","bronze",None,-.006),box(a,ZM[1]-.02,b,HP-.01),pos,R2(a1+g-.03,b1-g+.03,zb-.03,zh+.03,.095),0)      # face intérieure du vantail
                s=-1 if arriere else 1;w0=V((s*c*1.19,-LONG+(a+b)/2 if arriere else -(a+b)/2,0))
                e=min(PORTES.values(),key=lambda e:(e.matrix_world.translation-w0).length);assert (e.matrix_world.translation-w0).length<.03,(pre,w0,e.matrix_world.translation)
                vider(e,arriere,e.name)
                if w>1:POIGNEES.append((e,arriere,c,b-.05 if b==d else a+.05))
        for c in(-1,1):       # marchepied : charnière en bas, dessus antidérapant caché quand il est relevé
            k+=1;s=-1 if arriere else 1;e=D.objects.new(f"{pre}_Marchepied_{k}",None);COL.objects.link(e);e.parent=parent;e.empty_display_size=.15
            bpy.context.view_layer.update();e.matrix_world.translation=V((s*c*1.194,-LONG+d if arriere else -d,ZM[0]));bpy.context.view_layer.update();h=ZM[1]-ZM[0];w2=w/2-.012;X=lambda q:c*(1.194+q)
            q=lambda x0,x1,z0,z1,l:([(X(x),y,ZM[0]+z) for z in(z0,z1) for y in(d-l,d+l) for x in(x0,x1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)])
            ajoute("Tole","gris",*q(-.022,0,0,h,w2));ajoute("Dessus","marche",*q(-.028,-.022,.012,h-.04,w2-.02));ajoute("Bord","jaune",*q(-.029,-.022,h-.035,h-.004,w2-.02));vider(e,arriere,e.name)
            e.rotation_mode="XYZ"
            for im,an in((1,0),(24,s*c*math.pi/2)):e.rotation_euler.y=an;e.keyframe_insert("rotation_euler",index=1,frame=im)
            e.rotation_euler.y=0
MA=[(-50.5,9),(1,16),(55,16)];MV=[(-44,-27),(-25.5,-8.5),(11,27.5),(29,45),(65,76.5)]
CA=(3.03,4.95)                                          # carénage du bogie avant
creuxM=[[(CA[0]-.03,.1),(CA[1]+.02,.1),(CA[1]+.12,.655),(CA[0]-.03,.655)],[(13.42,.1),(14.3,.1),(14.3,.655),(13.32,.655)]]
R0=19.575;creuxR=[[(14.5,.1),(15.46,.1),(15.56,.655),(14.5,.655)],[(23.69,.1),(24.6,.1),(24.6,.655),(23.59,.655)]]
for pre,par,ar_ in(("Av","Voiture_avant",0),("Ar","Voiture_arriere",1)):voiture(pre,D.objects[par],ar_,6.96,PROF,14.20,MA,MV,[],creuxM,2,[5.2])
voiture("Ce",D.objects["Voiture_centrale"],0,R0,14.684,24.466,[(-25.5,15),(25.5,15)],[(-49.5,-35.5),(35.5,49.5)],[(-16,-.9),(.9,16)],creuxR,None,[15.6])
# ================= dessous =================
def tour(nom,m,o,axe,prof,seg=12):    # solide de révolution : prof = [(abscisse, rayon)]
    o,u,w,n=repere(o,axe);v=[];f=[]
    for a,r in prof:v+=[o+n*a+u*r*math.cos(2*math.pi*i/seg)+w*r*math.sin(2*math.pi*i/seg) for i in range(seg)]
    for j in range(len(prof)-1):f+=[(j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i) for i in range(seg)]
    ajoute(nom,m,v,f+[tuple(range(seg))[::-1],tuple(range((len(prof)-1)*seg,len(prof)*seg))])
def bogie(d,c0,c1):
    for e in(-.85,.85):
        tige("Essieux","fer",(-.70,d+e,.33),(.70,d+e,.33),.065,8)
        if N:bloc("Reducteurs","fer",-.24,.10,d+e-.17,d+e+.17,.17,.49)
        for c in(-1,1):tour("Roues","acier",(c*.69,d+e,.33),(c,0,0),K([(0,.355),(.034,.343),(.13,.328)],[(0,.355),(.03,.355),(.036,.332),(.13,.328),(.13,.26),(.11,.24)],[(0,.352),(.008,.357),(.026,.357),(.036,.332),(.13,.328),(.13,.27),(.11,.25),(.11,.11),(.15,.09)]),K(12,20,28))
    for c in(-1,1):
        bloc("Chassis_bogie","fer",min(c*.44,c*.57),max(c*.44,c*.57),d-1.10,d+1.10,.36,.50);bloc("Chassis_bogie","fer",min(c*.44,c*.57),max(c*.44,c*.57),d-.42,d+.42,.24,.36)
        if N:bloc("Patins_magnetiques","fer",min(c*.70,c*.78),max(c*.70,c*.78),d-.42,d+.42,.065,.18)
        for e in K((),(-.20,.20),(-.20,.20)):tour("Suspension","fer",(c*.50,d+e,.50),(0,0,1),[(0,.10),(.03,.10),(.03,.075),(.12,.075)],K(6,8,14))
        for e in K((),(-.33,.33),(-.33,.33)):bloc("Patins_magnetiques","fer",min(c*.57,c*.72),max(c*.57,c*.72),d+e-.03,d+e+.03,.16,.26)
        # carénage latéral aux angles abattus
        q=[(c0,.648),(c1,.648),(c1,.32),(c1-.13,.165),(c0+.13,.165),(c0,.32)];m0,m1=(c0+c1)/2,.40;k=len(q)
        an=[(c*x,m0+(a-m0)*f,m1+(z-m1)*g) for x,f,g in((.93,1,1),(1.10,1,1),(1.135,.975,.93)) for a,z in q]
        ajoute("Carenages","gris",an,[(j*k+i,j*k+(i+1)%k,(j+1)*k+(i+1)%k,(j+1)*k+i) for j in(0,1) for i in range(k)]+[tuple(range(2*k,3*k)),tuple(range(k))[::-1]])
    bloc("Moteur","fer",-.21,.21,d-.60,d+.60,.20,.50);bloc("Chassis_bogie","fer",-.57,.57,d-.11,d+.11,.30,.50)
def dessous(a,b,coffres):
    bloc("Chassis","fer",-1.13,1.13,a,b,.43,.53)
    for c in(-1,1):bloc("Longerons","fer",min(c*.62,c*.72),max(c*.62,c*.72),a,b,.31,.43)
    for x0,x1,d0,d1,z,m in coffres:bloc("Coffres_dessous",m,x0,x1,d0,d1,z,.44)
    if N:tige("Conduites","fer",(.45,a,.39),(.45,b,.39),.025,5);tige("Conduites","fer",(.36,a,.39),(.36,b,.39),.018,5)
for pre,par,ar_ in(("Av","Voiture_avant",0),("Ar","Voiture_arriere",1)):
    bogie(3.99,*CA);bloc("Chassis","fer",-1.1,1.1,PROF,2.72,.43,.53)
    dessous(5.12,13.2,[(-1.05,-.2,5.5,6.25,.23,"gris"),(-1.0,.25,8.0,9.5,.22,"fer"),(.55,1.05,8.1,9.3,.25,"gris"),(-1.0,-.1,9.7,10.6,.24,"gris"),(.0,1.0,9.6,10.7,.23,"fer"),(-.5,.3,11.5,12.4,.26,"fer")])
    vider(D.objects[par],ar_,pre)
dessous(15.75,23.4,[(-.9,.1,18.3,19.4,.24,"gris"),(.2,.95,18.4,20.0,.25,"fer"),(-.95,-.1,19.6,20.7,.23,"fer")]);vider(D.objects["Voiture_centrale"],0,"Ce")
for i,j in((1,14.442),(2,24.708)):
    bogie(j,j-.93,j+.93)
    n=K(7,13,15);st=[(j-.30+.60*i/(n-1),0 if i%2 else .045) for i in range(n)];pf=lambda e:[(c*x,z) for c,x,z in((-1,1.13-e,.60),(-1,1.13-e,2.90),(-1,1.0-e*.7,3.06-e),(1,1.0-e*.7,3.06-e),(1,1.13-e,2.90),(1,1.13-e,.60))]
    ajoute("Soufflet","joint",[(x,d,z) for d,e in st for x,z in pf(e)],[(a*6+i,a*6+i+1,a*6+7+i,a*6+6+i) for a in range(n-1) for i in range(5)])
    vider(D.objects[f"Soufflet_{i}"],0,f"S{i}")
# ================= cabine, d'après la photo =================
def lisse(l,n):   # courbe passant par tous les points donnés
    l=[tuple(2*a-b for a,b in zip(l[0],l[1]))]+l+[tuple(2*a-b for a,b in zip(l[-1],l[-2]))];r=[]
    for a,b,c,e in zip(l,l[1:],l[2:],l[3:]):r+=[tuple(.5*(2*y+(z-x)*t+(2*x-5*y+4*z-w)*t*t+(3*y-x-3*z+w)*t**3) for x,y,z,w in zip(a,b,c,e)) for t in[i/n for i in range(n)]]
    return r+[l[-2]]
EXg=[(-.32,.42),(-.60,.50),(-.75,.74),(-.87,1.15),(-.95,1.60)];INg=[(-.33,.695),(-.37,.75),(-.42,.95),(-.46,1.22),(-.52,1.60)]
EXd=[(.32,.42),(.60,.50),(.75,.74),(.87,1.15),(.95,1.60)];INd=[(.33,.695),(.335,.93),(.36,1.17),(.50,1.39),(.80,1.60)]
def cabine():
    ci=lambda p,k:(p[0]*k,p[1]+(1-k)*.9)
    def b(nom,m,l0,z0,l1,z1):n=len(l0);ajoute(nom,m,[(x,d,z0) for x,d in l0]+[(x,d,z1) for x,d in l1],[(i,i+1,n+1+i,n+i) for i in range(n-1)])
    ferme=[]
    for ex,in_ in((EXg,INg),(EXd,INd)):
        ex,in_=lisse(ex,K(2,3,6)),lisse(in_,K(2,3,6));E=lambda k:[ci(p,k) for p in ex[:-1]]+[(ex[-1][0]*k,ex[-1][1])];de=[(x*.985+(.0),d-.012) for x,d in in_]
        d0=[(p[0]+(q[0]-p[0])*.035,p[1]+(q[1]-p[1])*.035) for p,q in zip(in_,E(.90))];bas=[(x*1.06,d-.025) for x,d in in_];fond=[(x*1.45,d-.12) for x,d in in_]
        for a,za,c,zc in((bas,1.36,in_,1.562),(in_,1.562,d0,1.578),(d0,1.578,E(.90),1.590),(E(.90),1.590,E(.925),1.618),(E(.925),1.618,E(.95),1.735),(E(.95),1.735,E(.975),1.752),(E(.975),1.752,ex,1.742),(ex,1.742,ex,1.36)):b("Console","console",a,za,c,zc)
        b("Dessous_console","sombre",bas,1.36,fond,1.36);b("Dessous_console","sombre",fond,1.36,fond,.94);ferme.append((in_[0],bas[0],fond[0]))
        for i in(0,-1):ajoute("Console","console",[(*bas[i],1.36),(*in_[i],1.562),(*d0[i],1.578),(*E(.90)[i],1.590),(*E(.925)[i],1.618),(*E(.95)[i],1.735),(*E(.975)[i],1.752),(*ex[i],1.742),(*ex[i],1.36)],[tuple(range(9))])
    # bloc central, joint de 6 mm avec les ailes
    pr=[(.68,1.36),(.697,1.52),(.685,1.545),(.585,1.735),(.565,1.750),(.435,1.752),(.42,1.742),(.42,1.36)];k=len(pr);x=.324
    ajoute("Console","console",[(c*x,*p) for c in(-1,1) for p in pr],[(i,i+1,k+i+1,k+i) for i in range(k-1) if i!=2]+[tuple(range(k)),tuple(range(k,2*k))])
    ajoute("Dessous_console","sombre",[(q[0],q[1],z) for q in(ferme[0][2],ferme[1][2]) for z in(.94,1.36)]+[(ferme[0][1][0],.68,1.36),(ferme[1][1][0],.68,1.36)],[(0,1,3,2),(1,4,5,3)])
    # platine : la texture se lit sur les pièces en relief (compteur, radio, touches)
    TT=V((0,-.1,.19));TN=V((0,.885,.466));pl=lambda px,py,e:V(((px/1320-.5)*.648,.685,1.545))+TT*(1-py/430)+TN*e
    def relief(x0,y0,x1,y1,e,ch=0):
        ajoute("Tableau_de_bord","TAB",[pl(x,y,0) for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))]+[pl(x,y,e) for x,y in((x0+ch,y0+ch),(x1-ch,y0+ch),(x1-ch,y1-ch),(x0+ch,y1-ch))],[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]+[(4,5,6,7)])
    ajoute("Tableau_de_bord","TAB",[pl(0,430,0),pl(1320,430,0),pl(1320,0,0),pl(0,0,0)],[(0,1,2,3)])
    relief(300,40,780,380,.010,6)
    for q,r in [] if not N else([((862,90+i*122),36) for i in range(3)]+[((x,130),36) for x in(1020,1125,1230)]+[((1125,300),36)]):relief(q[0]-r,q[1]-r,q[0]+r,q[1]+r,.007,5)
    rc=(pl(150,165,0),V((1,0,0)),TT.normalized(),TN);rond("Compteur_cercle","combi",rc,.061,.055,0,.010,K(10,18,28),None);rond("Compteur_cercle","combi",rc,.055,.053,.010,.002,K(10,18,28),None)
    def dalle(nom,m,x,d,a,e,h,ang=0,z=None,ch=.0,arr_=None):
        t=math.radians(ang);u=V((math.cos(t),math.sin(t),0));w=V((-math.sin(t),math.cos(t),0));p=list(arr(box(-a,-e,a,e),arr_).exterior.coords)[:-1] if arr_ else [(-a,-e),(a,-e),(a,e),(-a,e)];k=len(p);o=V((x,d,1.584 if z is None else z))
        ajoute(nom,m,[o+u*q+w*r for q,r in p]+[o+u*q*(1-ch)+w*r*(1-ch)+V((0,0,h)) for q,r in p],[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]+[tuple(range(k,2*k))])
    def loft(nom,m,o,ang,st,seg=K(6,10,16)):   # st : (position, demi-largeur, z bas, z haut)
        t=math.radians(ang);u=V((math.cos(t),math.sin(t),0));w=V((-math.sin(t),math.cos(t),0));v=[]
        for l,a,z0,z1 in st:
            for i in range(seg):
                c,s_=math.cos(2*math.pi*(i+.5)/seg),math.sin(2*math.pi*(i+.5)/seg);g=lambda q:math.copysign(abs(q)**.6,q);v.append(V((o[0],o[1],0))+w*l+u*a*g(c)+V((0,0,(z0+z1)/2+(z1-z0)/2*g(s_))))
        n=len(st);ajoute(nom,m,v,[(j*seg+i,j*seg+(i+1)%seg,(j+1)*seg+(i+1)%seg,(j+1)*seg+i) for j in range(n-1) for i in range(seg)]+[tuple(range(seg))[::-1],tuple(range((n-1)*seg,n*seg))])
    # aile gauche : poignée moulée sur sa rainure, échelle de couleurs
    dalle("Rainure","sombre",-.66,1.10,.009,.19,.008,-12)
    loft("Manette","manette",(-.672,1.03),-12,[(-.040,.034,1.600,1.640),(-.034,.043,1.596,1.655),(-.005,.045,1.596,1.672),(.022,.045,1.596,1.668),(.036,.040,1.598,1.645)])
    for i,(nm,k) in enumerate((("verte","vert"),("verte","vert"),("jaune","touchej"),("jaune","touchej"),("rouge","orange"))):
        t=-.13+i*.066;dalle("Echelle_"+nm,k,-.588+t*.21,1.10+t,.011,.031,.0065,-12)
    # aile droite : étiquette, arrêt d'urgence, touches encastrées et alignées
    dalle("Etiquette","urgence",.495,.695,.068,.019,.006,20)
    for i in(-1,1):dalle("Etiquette_texte","touche",.495-i*.0024,.695+i*.0066,.052 if i<0 else .040,.0028,.0068,20)
    ru=repere((.530,.835,1.584),(0,0,1));rond("Arret_urgence","levier",ru,.056,.050,0,.012,K(10,18,28),0);rond("Arret_urgence_tete","urgence",ru,.030,.030,.012,.024,K(10,18,28),None);rond("Arret_urgence_tete","urgence",ru,.044,.046,.024,.036,K(10,18,28),None);rond("Arret_urgence_tete","urgence",ru,.046,.030,.036,.050,K(10,18,28),.004)
    t=math.radians(-20);u,w=(math.cos(t),math.sin(t)),(-math.sin(t),math.cos(t))
    for j,l in enumerate(("objo","bvjbo","v.b")):
        for i,k in enumerate(l):
            if k==".":continue
            i+=j==0;x=.43+u[0]*.050*i+w[0]*.062*j;d=.985+u[1]*.050*i+w[1]*.062*j
            if N:dalle("Touches_cadres","sombre",x,d,.0225,.0205,.006,-20);dalle({"b":"Touches","v":"Touches_vertes","j":"Touches_jaunes","o":"Touches_eteintes"}[k],{"b":"touche","v":"touchev","j":"touchej","o":"console"}[k],x,d,.018,.016,.010,-20,None,.12)
            else:ajoute({"b":"Touches","v":"Touches_vertes","j":"Touches_jaunes","o":"Touches_eteintes"}[k],{"b":"touche","v":"touchev","j":"touchej","o":"console"}[k],[(x+u[0]*p*.018+w[0]*q*.016,d+u[1]*p*.018+w[1]*q*.016,1.594) for p,q in((-1,-1),(1,-1),(1,1),(-1,1))],[(0,1,2,3)])
    # combiné moulé sur son berceau, cordon spiralé qui pend devant l'aile
    dalle("Combine","combi",.70,1.17,.036,.105,.014,38,None,.12,.02)
    loft("Combine","combi",(.70,1.17),38,[(-.128,.024,1.606,1.632),(-.112,.033,1.598,1.648),(-.070,.032,1.600,1.655),(-.045,.021,1.632,1.664),(.045,.021,1.632,1.664),(.070,.032,1.600,1.655),(.112,.033,1.598,1.648),(.128,.024,1.606,1.632)])
    if N==2:
        ax=lisse([(.622,1.272,1.618),(.575,1.345,1.606),(.515,1.425,1.590),(.485,1.462,1.500),(.480,1.466,1.390),(.500,1.470,1.335),(.520,1.466,1.390),(.505,1.462,1.480)],30);h=[];ph=0
        for i,p in enumerate(ax[:-1]):      # hélice de 5,5 mm de pas
            t=(V(ax[i+1])-V(p));ph+=t.length/.0055*2*math.pi;t.normalize();a=t.cross(V((.6,.75,.2))).normalized();b_=t.cross(a);h.append((V(p),a,b_,ph))
        pts=[];n_=int(ph/(2*math.pi)*8)
        for k in range(n_):
            f=k/8*2*math.pi;i=next(i for i,q in enumerate(h) if q[3]>=f);p,a,b_,_=h[i];g=0 if i==0 else h[i-1][3];u_=(f-g)/(h[i][3]-g);p=p.lerp(V(ax[i+1]),u_);pts.append(p+(a*math.cos(f)+b_*math.sin(f))*.0115)
        v=[];sg=4
        for i,p in enumerate(pts):
            o,a,c,_=repere(p,pts[min(i+1,n_-1)]-pts[max(i-1,0)]);v+=[o+a*.0027*math.cos(2*math.pi*k/sg)+c*.0027*math.sin(2*math.pi*k/sg) for k in range(sg)]
        ajoute("Cordon","combi",v,[(j*sg+i,j*sg+(i+1)%sg,(j+1)*sg+(i+1)%sg,(j+1)*sg+i) for j in range(n_-1) for i in range(sg)])
    else:       # cordon annelé, plus léger que la spirale
        ax=lisse([(.622,1.272,1.618),(.575,1.345,1.606),(.515,1.425,1.590),(.485,1.462,1.500),(.480,1.466,1.390),(.500,1.470,1.335),(.520,1.466,1.390),(.505,1.462,1.480)],K(2,5,0));sg=K(3,5,0);v=[]
        for i,p in enumerate(ax):
            o,a,c,_=repere(p,V(ax[min(i+1,len(ax)-1)])-V(ax[max(i-1,0)]));q=.0125 if i%2 or N==0 else .009;v+=[o+a*q*math.cos(2*math.pi*k/sg)+c*q*math.sin(2*math.pi*k/sg) for k in range(sg)]
        ajoute("Cordon","combi",v,[(j*sg+i,j*sg+(i+1)%sg,(j+1)*sg+(i+1)%sg,(j+1)*sg+i) for j in range(len(ax)-1) for i in range(sg)])
    # commutateur : embase ronde, corps, came et levier
    rc=repere((.775,1.335,1.584),(0,0,1));rond("Commutateur_embase","sombre",rc,.066,.060,0,.012,K(10,18,28),0);rond("Commutateur","levier",rc,.034,.030,.012,.045,10,0)
    loft("Commutateur","levier",(.775,1.335),35,[(-.040,.016,1.628,1.652),(-.030,.024,1.624,1.668),(.020,.026,1.622,1.676),(.040,.018,1.628,1.660)]);tige("Commutateur","levier",(.79,1.315,1.665),(.825,1.27,1.70),.007,6)
    rp=repere((.392,1.262,1.475),(-.82,.57,.05));pave("Touches_cadres","sombre",rp,.034,.034,.004);pave("Touches_jaunes","touchej",(rp[0]+rp[3]*.004,*rp[1:]),.021,.021,.006,.003)
    rb=repere((.22,.592,1.27),(0,1,0));rond("Bouche_air","combi",rb,.052,.046,0,.012,K(10,18,28),None);rond("Bouche_air","sombre",rb,.046,.046,.004,.004,K(10,18,28),0)
    # boîtier jaune du montant gauche, pédale encastrée, siège rembourré
    ry=repere((-.93,1.72,1.87),(1,0,0));pave("Boitier_jaune","tabcab",ry,.075,.105,.045,.006,.012);tour("Boitier_jaune","tabcab",(-.885,1.72,1.86),(1,0,0),[(0,.041),(.055,.038)],14);tour("Boitier_trou","sombre",(-.83,1.72,1.86),(1,0,0),[(0,.017),(.002,.017)],10)
    dalle("Pedale","sombre",.12,1.0,.13,.15,.025,0,.94,.12,.02);dalle("Pedale","acier",.12,1.0,.062,.095,.012,0,.965,.1,.03)
    k=[(x,z) for x,z in R2(-.24,.24,-.25,.25,.09,K(2,3,6)).exterior.coords[:-1]];m=len(k)
    anneaux=lambda n:[(j*m+i,j*m+(i+1)%m,(j+1)*m+(i+1)%m,(j+1)*m+i) for j in range(n-1) for i in range(m)]+[tuple(range(m))[::-1],tuple(range((n-1)*m,n*m))]
    ajoute("Siege","siegen",[(-.02+x*f,1.42+z*f,h) for h,f in((1.35,.90),(1.375,.99),(1.435,1),(1.468,.90)) for x,z in k],anneaux(4))
    k=[(x,z) for x,z in R2(-.23,.23,1.44,2.02,.09,K(2,3,6)).exterior.coords[:-1]];m=len(k)
    ajoute("Siege","siegen",[(-.02+x*f,d+(z-1.44)*.14+abs(x)**2*g,1.73+(z-1.73)*f) for d,f,g in((1.615,.90,-.5),(1.64,1,-.5),(1.71,1,0),(1.74,.93,0)) for x,z in k],anneaux(4))
    tour("Siege_pied","sombre",(-.02,1.45,.94),(0,0,1),[(0,.17),(.03,.15),(.05,.055),(.42,.055)],12)
    for c in(-1,1):ajoute("Paroi_basse","paroi",[(c*.985,1.30,.94),(c*1.150,1.97,.94),(c*1.150,2.125,.94),(c*1.150,2.125,1.45),(c*1.150,1.97,1.45),(c*.985,1.30,1.45)],[(0,1,4,5),(1,2,3,4)])
    # sol, plafond, caisson de girouette, vitre de la porte
    pl=[(.60,.44),(.84,.74),(1.10,1.70),(1.17,PROF)];ajoute("Sol_cabine","SOL",[(x,d,.94) for x,d in pl]+[(-x,d,.94) for x,d in pl[::-1]],[tuple(range(8))])
    pl=[(.56,.30),(.77,.70),(1.12,1.9),(1.15,PROF)];ajoute("Plafond_cabine","paroi",[(x,d,3.02) for x,d in pl]+[(-x,d,3.02) for x,d in pl[::-1]],[tuple(range(8))])
    bloc("Caisson_girouette","sombre",-.53,.53,.30,.52,2.64,3.01);ajoute("Vitre_porte","glace",[(-.27,2.075,1.75),(.27,2.075,1.75),(.27,2.075,2.5),(-.27,2.075,2.5)],[(0,1,2,3)])
def pose_tab(nom,p,par,ar_):
    p=dict(p,m="GIR");o=pose(nom,p,par,ar_);o.data.materials[0]=TAB;return o
for pre,ar_ in(("Av",0),("Ar",1)):
    P.clear();cabine();t=P.pop("Tableau_de_bord");par=D.objects.new(pre+"_Cabine",None);COL.objects.link(par);par.parent=D.objects["Voiture_avant" if not ar_ else "Voiture_arriere"];bpy.context.view_layer.update()
    pose_tab(pre+"_Tableau_de_bord",t,par,ar_);vider(par,ar_,pre)
    # doublure sombre : l'envers blanc et vert de la carrosserie ne se voit plus par les vitres
    for q in("Caisse","Vert"):
        o=D.objects[f"{pre}_{q}"];c=o.copy();c.data=o.data.copy();c.name=f"{pre}_Doublure_{q}";COL.objects.link(c);c.parent=par;c.matrix_world=o.matrix_world
        c.data.materials.clear();c.data.materials.append(M["paroi"])
        nn=[v.normal.copy() for v in c.data.vertices]
        for v,k in zip(c.data.vertices,nn):v.co-=k*.012
        c.data.flip_normals()
# ================= salon voyageurs, d'après la photo =================
exec(open(S+"/regions.py").read())
for k,n,f in(("salon","Salon","salon.jpg"),("grille","Salon_plafond","plafond.jpg")):M[k]=D.materials.new(n);M[k].use_nodes=True;texture(M[k],f)
QS={}
M["glace2"]=mat("Salon_vitre_cabine","10161a",.08)
def plaque(m,p,reg=None,uv=None):    # polygone : reg = région de la planche (les 4 premiers points = bg, bd, hd, hg)
    if reg:
        a,b,c,e=(q/1024 for q in REG[reg]);k=.002;uv=[(a+k+(c-a-2*k)*u,1-(e-k-(e-b-2*k)*v)) for u,v in(uv or((0,0),(1,0),(1,1),(0,1)))]
    QS.setdefault(m,[]).append((p,uv or [(0,0)]*len(p),False))
def tube(pts,r=.016,m="inox",seg=K(3,5,8),ferme=False):
    n=len(pts);an=[]
    for i,p in enumerate(pts):
        a,b=(pts[(i-1)%n],pts[(i+1)%n]) if ferme else (pts[max(i-1,0)],pts[min(i+1,n-1)])
        t=(V(b)-V(a)).normalized();u=t.cross(V((.31,.77,.55))).normalized() if i==0 else (u-t*u.dot(t)).normalized();w=t.cross(u);an.append([V(p)+(u*math.cos(2*math.pi*k/seg)+w*math.sin(2*math.pi*k/seg))*r for k in range(seg)])
    for i in range(n if ferme else n-1):
        A,B=an[i],an[(i+1)%n]
        for k in range(seg):QS.setdefault(m,[]).append(([A[k],A[(k+1)%seg],B[(k+1)%seg],B[k]],[(0,0)]*4,True))
def coude(a,b,c,r,n=K(1,3,5)):    # raccord arrondi au sommet b
    a,b,c=V(a),V(b),V(c);p=b+(a-b).normalized()*r;q=b+(c-b).normalized()*r;return [tuple(p.lerp(b,t).lerp(b.lerp(q,t),t)) for t in[i/n for i in range(n+1)]]
def arceau(x0,x1,d,z0,z1,p=0,c=.05):
    A,B_,C,E_=(x0,d,z0),(x0,d+p,z1),(x1,d+p,z1),(x1,d,z0);k=abs(c)*1.5;tube([A]+coude(A,B_,C,k)+coude(B_,C,E_,k)+[E_])
CARRE=((.24,.66),(.68,1.10));SOLO=CARRE[1:]      # deux places côte à côte, ou une seule côté vitre
def banquette(c,d,s,sol,pl=CARRE):     # pl = places ; dossier en d, assise du côté s, sol = hauteur du plancher
    for x0,x1 in pl:
        w=x1-x0;xm=(x0+x1)/2;h0,h1=sol+.49,sol+1.20;rc=.055;ca,cb=K(1,3,6),K(2,7,12)
        dos=lambda z:.045*math.exp(-((z-sol-.70)/.16)**2)-.075*max(0,(z-sol-.70)/.5)          # galbe lombaire puis inclinaison
        rows=[(h0+rc-rc*math.cos(i*math.pi/2/ca),w/2-rc+rc*math.sin(i*math.pi/2/ca)) for i in range(ca+1)]+[(h0+rc+(h1-h0-2*rc)*i/cb,w/2) for i in range(1,cb)]+[(h1-rc+rc*math.sin(i*math.pi/2/ca),w/2-rc+rc*math.cos(i*math.pi/2/ca)) for i in range(ca+1)]
        m_=(h0+h1)/2;n=len(rows)
        def anneau(f,e):q=[(k_*f,m_+(z-m_)*(1-(1-f)*w/(h1-h0))) for z,k_ in rows];return [(c*(xm+x),d+s*(dos(z)+e),z) for x,z in q]+[(c*(xm-x),d+s*(dos(z)+e),z) for x,z in q[::-1]]
        uvs=lambda A:[((c*p[0]-x0)/w,(p[2]-h0)/(h1-h0)) for p in A]
        def face(q,rg,u=None):plaque("salon",q,rg,u);QS["salon"][-1]=(*QS["salon"][-1][:2],True)
        an=K([anneau(1,0),anneau(1,.034),anneau(.88,.048)],[anneau(1,0),anneau(1,.030),anneau(.97,.042),anneau(.87,.049)],[anneau(1,0),anneau(1,.030),anneau(.97,.042),anneau(.90,.040),anneau(.86,.050)])
        for a,(A,B_) in enumerate(zip(an,an[1:])):
            for i in range(2*n):k=(i+1)%(2*n);q=[A[i],A[k],B_[k],B_[i]];face(q,"coque" if a<2 else "dos",None if a<2 else uvs(q))
        for A,rg in((an[-1],"dos"),(an[0],"coque")):
            for i in range(n-1):q=[A[i],A[i+1],A[2*n-2-i],A[2*n-1-i]];face(q,rg,uvs(q))
        if N or x0==pl[0][0]:arceau(c*(x0+.014),c*((x1 if N else pl[-1][1])-.014),d+s*-.045,h1-.06,h1+.115,-s*.012,.045*c)
    y=lambda q:d+s*q;xa,xb=pl[0][0]-.01,pl[-1][1]+.01;xp=xb-.30*len(pl);pf=K([(.03,.466),(.40,.488),(.45,.460),(.42,.420)],0,0) or [(.03,.468),(.12,.462),(.30,.478),(.40,.490),(.435,.482),(.45,.460),(.445,.432),(.40,.418),(.03,.412)]      # assise : creux puis bourrelet avant
    for (a,za),(b,zb) in zip(pf,pf[1:]):
        rg="assise" if za>.45 and zb>.45 else "coque";plaque("salon",[(c*xa,y(b),sol+zb),(c*xb,y(b),sol+zb),(c*xb,y(a),sol+za),(c*xa,y(a),sol+za)],rg,[(0,1-b/.46),(len(pl)/2,1-b/.46),(len(pl)/2,1-a/.46),(0,1-a/.46)]);QS["salon"][-1]=(*QS["salon"][-1][:2],True)
    for x in(xa,xb):plaque("salon",[(c*x,y(a),sol+z) for a,z in pf],"coque",[(.5,.5)]*len(pf))
    plaque("salon",[(c*xp,y(.30),sol),(c*xb,y(.30),sol),(c*xb,y(.38),sol+.43),(c*xp,y(.38),sol+.43)],"picots");plaque("salon",[(c*xp,y(.04),sol),(c*xp,y(.30),sol),(c*xp,y(.38),sol+.43),(c*xp,y(.04),sol+.43)],"picots")
def cloison(c,d,sol,x0=.60,h=.36,H=.93):      # panneau crème encadré sur soubassement à picots, arceau au-dessus
    plaque("salon",[(c*x0,d,sol),(c*1.15,d,sol),(c*1.15,d,sol+h),(c*x0,d,sol+h)],"picots");plaque("salon",[(c*x0,d,sol+h),(c*1.15,d,sol+h),(c*1.15,d,sol+H),(c*x0,d,sol+H)],"cloison");arceau(c*(x0+.01),c*1.13,d,sol+H-.03,sol+H+.14,0,.05*c)
def boucle(d,l=.55,x=.56,z=2.52):  # grande main courante suspendue au-dessus des plateformes
    k=.13;q=[(-x,d-l,z),(x,d-l,z),(x,d+l,z),(-x,d+l,z)];tube([p for i in range(4) for p in coude(q[i-1],q[i],q[(i+1)%4],k,K(1,4,7))],.018,ferme=True)
    for c in(-1,1):
        for e in(-1,1):tube([(c*x,d+e*(l-k),z),(c*.66,d+e*(l-k),2.925)],.014)
def plat(m,x0,x1,d0,d1,z):plaque(m,[(x0,d0,z),(x1,d0,z),(x1,d1,z),(x0,d1,z)])
def barre(x,d,z0,validation):
    tube([(x,d,z0),(x,d,2.985)],.018,seg=K(4,6,10))
    if validation:
        z=z0+.92;v=[(x+a*.07,d+b*.045,z+h*.24) for h in(0,1) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]
        for q in((0,1,5,4),(2,3,7,6)):plaque("salon",[v[i] for i in q],"valideur")
        for q in((1,2,6,5),(3,0,4,7),(4,5,6,7)):plaque("salon",[v[i] for i in q],"coque")
def murs(zones,d0,d1):
    for a,b,z0,h in zones:
        for c in(-1,1):
            for q in(a,b):plaque("creme",[(c*1.155,q,z0),(c*1.196,q,z0),(c*1.196,q,h),(c*1.155,q,h)])
            plaque("creme",[(c*1.155,a,z0),(c*1.155,b,z0),(c*1.155,b,h),(c*1.155,a,h)]);plaque("creme",[(c*1.155,a,h),(c*1.155,b,h),(c*1.193,b,h),(c*1.193,a,h)])
    for c in(-1,1):       # corniche et caissons inclinés de part et d'autre de la grille
        pr=[(1.185,2.80),(1.02,2.865),(.80,2.865),(.50,2.985)]
        for p,q in zip(pr,pr[1:]):plaque("creme",[(c*p[0],d0,p[1]),(c*p[0],d1,p[1]),(c*q[0],d1,q[1]),(c*q[0],d0,q[1])])
    plaque("grille",[(-.5,d0,2.985),(.5,d0,2.985),(.5,d1,2.985),(-.5,d1,2.985)],None,[(0,0),(1,0),(1,(d1-d0)/1.2),(0,(d1-d0)/1.2)])
def montants(l,z=1.632):
    return      # remplacé par la doublure découpée
    for a,b in l:
        for c in(-1,1):plaque("creme",[(c*1.19,a,z),(c*1.19,b,z),(c*1.19,b,2.82),(c*1.19,a,2.82)])
def alarme(q):
    for c in(-1,1):plaque("salon",[(c*1.184,q+c*.045,1.95),(c*1.184,q-c*.045,1.95),(c*1.184,q-c*.045,2.09),(c*1.184,q+c*.045,2.09)],"alarme")
def plans(d):
    for c in(-1,1):e=c*.62;q=[(c*.775,d-c*e,2.872),(c*.775,d+c*e,2.872),(c*.60,d+c*e,2.942),(c*.60,d-c*e,2.942)];plaque("salon",[(x,y,z-.004) for x,y,z in q],"plan")
def portique(d,s,rg="entete"):      # encadrement clair de l'articulation, affiches, numéro
    for c in(-1,1):plaque("creme",[(c*1.18,d,.93),(c*.66,d,.93),(c*.66,d,2.87),(c*1.18,d,2.87)]);plaque("inox",[(c*.66,d-.05,.93),(c*.66,d+.05,.93),(c*.66,d+.05,2.62),(c*.66,d-.05,2.62)]);a,b=(c*.92+s*.20,c*.92-s*.20);plaque("salon",[(a,d-s*.006,1.86),(b,d-s*.006,1.86),(b,d-s*.006,2.44),(a,d-s*.006,2.44)],"affiche")
    plaque("salon",[(s*.66,d,2.62),(-s*.66,d,2.62),(-s*.66,d,2.985),(s*.66,d,2.985)],rg,[(0,.0),(1,0),(1,1),(0,1)])
def pose_salon(par,arriere,pre):
    bpy.context.view_layer.update();inv=par.matrix_world.inverted()
    for m,l in QS.items():
        vs=[];fs=[];uv=[];lis=[]
        for p,u,t in l:n=len(vs);vs+=[inv@(V((-q[0],-LONG+q[1],q[2])) if arriere else V((q[0],-q[1],q[2]))) for q in p];fs.append(tuple(range(n,n+len(p))));uv+=list(u);lis.append(t)
        nm=f"{pre}_{M[m].name if M[m].name.startswith('Salon') or m=='SOL' else 'Salon_'+m}";me=D.meshes.new(nm);me.from_pydata(vs,[],fs);me.materials.append(M[m]);w=me.uv_layers.new()
        for k in range(len(uv)):w.data[k].uv=uv[k]
        for f,t in zip(me.polygons,lis):f.use_smooth=t
        if m in("inox","salon"):
            b=bmesh.new();b.from_mesh(me);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5);b.to_mesh(me);b.free()
        o=D.objects.new(nm,me);COL.objects.link(o);o.parent=par
        if m in("inox","salon"):
            b=bmesh.new();b.from_mesh(me);bmesh.ops.recalc_face_normals(b,faces=[f for f in b.faces if f.smooth]);b.to_mesh(me);b.free();me.set_sharp_from_angle(angle=math.radians(50 if m=="salon" else 130))
    QS.clear()
import bmesh
for o in [o for o in D.objects if o.name.endswith("_Interieur")]:
    b=bmesh.new();b.from_mesh(o.data);bmesh.ops.reverse_faces(b,faces=[f for f in b.faces if f.normal.x*(o.matrix_world@f.calc_center_median()).x>0]);b.normal_update();b.to_mesh(o.data);b.free()
for pre,par,ar_ in(("Av","Voiture_avant",0),("Ar","Voiture_arriere",1)):
    Z=.93;dp=[(2.2,2.94),(6.37,7.72),(11.07,12.42)]
    plat("SOL",-.57,.57,2.09,14.20,Z);z0=2.09
    for a,b in dp+[(14.20,0)]:
        for c in(-1,1):plat("SOL",c*.57,c*1.17,z0,a,Z)
        z0=b
    for a,b in dp:                       # emmarchements : contremarches à picots, nez clairs
        for c in(-1,1):
            for x,z in((.57,.83),(.77,.73),(.97,.63)):
                plat("SOL",c*x,c*(x+.20),a,b,z);plaque("salon",[(c*x,a,z),(c*x,b,z),(c*x,b,z+.10),(c*x,a,z+.10)],"picots");plat("marcheb",c*(x-.045),c*x,a,b,z+.103)
            for q in(a,b):plaque("salon",[(c*.57,q,.55),(c*1.17,q,.55),(c*1.17,q,Z),(c*.57,q,Z)],"picots")
    plaque("creme",[(-1.17,2.13,Z),(1.17,2.13,Z),(1.17,2.13,3.0),(-1.17,2.13,3.0)])
    murs([(2.96,6.35,Z,1.632),(7.74,11.05,Z,1.632),(12.44,14.19,Z,1.632)],2.13,14.19)
    montants([(2.96,3.095),(4.65,4.705),(6.26,6.355),(7.735,7.88),(9.385,9.445),(10.915,11.055),(12.435,12.58),(13.655,14.19)])
    for q in(6.31,10.99,7.80):alarme(q)
    plaque("salon",[(-.38,2.137,.95),(.38,2.137,.95),(.38,2.137,1.72),(-.38,2.137,1.72)],"cloison");plaque("inox",[(-.38,2.137,1.72),(.38,2.137,1.72),(.38,2.137,2.72),(-.38,2.137,2.72)]);plaque("glace2",[(-.33,2.141,1.77),(.33,2.141,1.77),(.33,2.141,2.67),(-.33,2.141,2.67)])
    for d,s in((3.30,1),(5.98,-1),(8.10,1),(10.68,-1),(12.62,1),(14.03,-1)):
        banquette(-1,d,s,Z);banquette(1,d,s,Z,SOLO)
    for d in(3.065,6.245,7.845,10.945,12.545):cloison(-1,d,Z,.25);cloison(1,d,Z,.67)
    cloison(-1,14.13,Z,.25,.36,1.16)
    for d in(7.045,11.745):boucle(d);plans(d);barre(0,d,Z,True)
    portique(14.17,1);pose_salon(D.objects[par],ar_,pre)
B=.55;Z=.93
for g in(1,-1):          # voiture centrale : symétrique autour de R0
    Y=lambda q:R0+g*(q-R0)
    plat("SOL",-1.17,1.17,Y(14.684),Y(16.10),Z)
    for a,b,z in((16.10,16.36,.803),(16.36,16.62,.677)):plat("SOL",-.57,.57,Y(a),Y(b),z)
    for q,z in((16.10,.803),(16.36,.677),(16.62,B)):plaque("salon",[(-.57,Y(q),z),(.57,Y(q),z),(.57,Y(q),z+.127),(-.57,Y(q),z+.127)],"picots");plat("marcheb",-.57,.57,Y(q-.05),Y(q),z+.130)
    for c in(-1,1):
        plat("SOL",c*.57,c*1.17,Y(16.10),Y(16.62),Z)
        for a,z in((16.10,.803),(16.36,.677)):plaque("salon",[(c*.57,Y(a),z),(c*.57,Y(a+.26),z),(c*.57,Y(a+.26),Z),(c*.57,Y(a),Z)],"picots")
        cloison(c,Y(16.625),B,.57,.83,1.55)
        tube(lisse([(c*.60,Y(16.10),1.60),(c*.585,Y(16.10),1.88),(c*.585,Y(16.20),1.93),(c*.585,Y(16.52),1.58),(c*.585,Y(16.63),1.42)],K(1,3,5)))
        tube([(c*1.17,Y(16.66),1.86),(c*1.10,Y(16.69),1.82),(c*1.10,Y(16.69),1.04),(c*1.17,Y(16.66),1.00)],.014)
        banquette(c,Y(16.50),-g,Z,((.62,1.04),));banquette(c,Y(18.24),g,B,CARRE if c>0 else SOLO)
        for k in range(4):plat("marcheb",c*(.94+.05*k),c*(.965+.05*k),Y(16.80),Y(17.90),B+.004)
    x,y=-g*.74,Y(16.634);plaque("salon",[(x-g*.075,y,1.52),(x+g*.075,y,1.52),(x+g*.075,y,1.76),(x-g*.075,y,1.76)],"valideur");alarme(Y(18.075))
    montants([sorted((Y(a),Y(b))) for a,b in((14.69,15.235),(16.525,16.695))]);alarme(Y(16.60));boucle(Y(17.36),.50);plans(Y(17.36));portique(Y(14.71),-g,"entete_c");c=g;q=Y(14.71)+g*.007;plaque("salon",[(c*.92-g*.17,q,2.54),(c*.92+g*.17,q,2.54),(c*.92+g*.17,q,2.64),(c*.92-g*.17,q,2.64)],"video")
plat("SOL",-1.17,1.17,16.62,22.53,B)
murs([(14.69,16.70,Z,1.632),(18.01,21.14,B,1.275),(22.45,24.46,Z,1.632)],14.69,24.46)

pose_salon(D.objects["Voiture_centrale"],0,"Ce")
for e,ar_,c,q in POIGNEES:
    plaque("salon",[(c*1.180,q+c*.022,1.42 if e.name[:2]!="Ce" else 1.02),(c*1.180,q-c*.022,1.42 if e.name[:2]!="Ce" else 1.02),(c*1.180,q-c*.022,1.60 if e.name[:2]!="Ce" else 1.20),(c*1.180,q+c*.022,1.60 if e.name[:2]!="Ce" else 1.20)],"poignee");pose_salon(e,ar_,e.name)
for i,j in((1,14.442),(2,24.708)):       # plateau tournant de l'articulation
    plat("SOL",-1.09,1.09,j-.31,j+.31,.926);nd=K(12,24,40);an=[2*math.pi*k/nd for k in range(nd)];plaque("salon",[(.64*math.cos(t),j+.64*math.sin(t),.938) for t in an],"disque",[(.5+.49*math.cos(t),.5+.49*math.sin(t)) for t in an]);plaque("creme",[(-1.05,j-.31,2.93),(1.05,j-.31,2.93),(1.05,j+.31,2.93),(-1.05,j+.31,2.93)]);pose_salon(D.objects[f"Soufflet_{i}"],0,f"S{i}")
# grilles des coffres de toit : lames dessinées sur le dessus
for o in [o for o in D.objects if o.name.endswith("_Coffres_toit")]:
    b=bmesh.new();b.from_mesh(o.data);haut=[f for f in b.faces if (o.matrix_world.to_3x3()@f.normal).z>.9 and f.calc_area()>.3];par=o.parent;L=[]
    for f in haut:
        W=[o.matrix_world@v.co for v in f.verts];x0,x1=min(w.x for w in W)+.12,max(w.x for w in W)-.12;y0,y1=min(w.y for w in W)+.08,max(w.y for w in W)-.08;z=W[0].z+.004;L.append([(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)])
    b.free();QS.clear()
    if L:
        me=D.meshes.new("g");inv=par.matrix_world.inverted();me.from_pydata([inv@V(p) for q in L for p in q],[],[tuple(range(4*i,4*i+4)) for i in range(len(L))]);me.materials.append(M["grille"]);w=me.uv_layers.new()
        for k,l in enumerate(L):
            for j,(u,v) in enumerate(((.04,0),(.44,0),(.44,1),(.04,1))):w.data[4*k+j].uv=(u,v*(l[2][1]-l[0][1])/1.2*.5)
        g=D.objects.new(o.name+"_grilles",me);COL.objects.link(g);g.parent=par
# ================= orientation des peaux et coordonnées de texture =================
bpy.context.view_layer.update()
for o in D.objects:
    if o.type!="MESH" or "Doublure" in o.name:continue
    if re.search(r"_(Flanc|Trait_vert|Bande_basse|Bas_gris|Vitrage|Joints|Baguettes|Encadrements|Courbe_verte|Ouies)$",o.name) and o.parent.name[3:]!="Nez":
        nm=o.matrix_world.to_3x3();s=[p for p in o.data.polygons if abs(p.normal.x)>.7]
        if o.name.split("_")[1]!="Porte" and len(s):       # deux flancs dans le même objet : chaque face regarde dehors
            import bmesh
            b=bmesh.new();b.from_mesh(o.data);bmesh.ops.reverse_faces(b,faces=[f for f in b.faces if abs(f.normal.x)>.7 and f.normal.x*(o.matrix_world@f.calc_center_median()).x<0]);b.to_mesh(o.data);b.free()
        elif len(s) and sum(p.area*p.normal.x for p in s)*(o.matrix_world@s[0].center).x<0:o.data.flip_normals()
for pre in("Av","Ar"):
    o=D.objects[pre+"_Tableau_de_bord"];u=o.data.uv_layers.active or o.data.uv_layers.new();W=[o.matrix_world@v.co for v in o.data.vertices]
    for l in o.data.loops:
        x,y,z=W[l.vertex_index];x,d=(x,-y) if pre=="Av" else (-x,LONG+y);u.data[l.index].uv=(x/.648+.5,((d-.685)*-.1+(z-1.545)*.19)/.0461)
UV={"Nez_blanc":0,"Nez_vert":0,"Nez_gris":0,"Bogies":1,"Sieges_tissu":2,"Sol":3}
for o in D.objects:
    if o.type!="MESH" or o.data.materials[0].name not in UV:continue
    k=UV[o.data.materials[0].name];u=o.data.uv_layers.active or o.data.uv_layers.new();W=[o.matrix_world@v.co for v in o.data.vertices]
    for l in o.data.loops:
        x,y,z=W[l.vertex_index];u.data[l.index].uv=((-y+abs(x))/4,z/3.4) if k==0 else (-y/1.2,(z+x)/1.2) if k==1 else (x/.5,(z-y)/.5) if k==2 else (x/.8,y/.8)
# un jeu ne dessine que l'endroit des faces : planchers vers le haut, parois crème vers le couloir, et les deux côtés visibles (fosse)
bpy.context.view_layer.update()
for o in D.objects:
    if o.type!="MESH" or o.data.materials[0].name not in("Sol","Habillage_creme"):continue
    sol=o.data.materials[0].name=="Sol";W=o.matrix_world;b=bmesh.new();b.from_mesh(o.data);b.normal_update();L=[]
    for f in b.faces:
        n=W.to_3x3()@f.normal;c=W@f.calc_center_median()
        if (abs(n.z)>.3 and n.z<0) if sol else V((-c.x,0,1.9-c.z)).dot(V((n.x,0,n.z)))<-1e-4:L.append(f)
    bmesh.ops.reverse_faces(b,faces=L);b.to_mesh(o.data);b.free()
for m in D.materials:
    if m.name in("Sol","Habillage_creme","Coffres_toit","Retro_miroir"):m.use_backface_culling=False
# faces jamais visibles (dessous des sièges, des nez de marche) : retirées pour alléger
import bmesh
for o in D.objects:
    k=re.search(r"_(Nez_de_marche|Sieges_tissu|Sieges_socle|Sieges_coque|Sieges_poignee|Coffres_toit|Coffres_toit_grilles)$",o.name)
    if o.type=="MESH" and k:
        k=k[1];b=bmesh.new();b.from_mesh(o.data);bmesh.ops.delete(b,geom=[f for f in b.faces if f.normal.z<-.5 or k=="Nez_de_marche" and (abs(f.normal.y)>.5 or f.normal.x*f.calc_center_median().x<-.0001 and abs(f.normal.x)>.5) or k=="Sieges_poignee" and abs(f.normal.z)<.5 and f.calc_area()<.004 or k=="Sieges_socle" and f.normal.z>.5],context="FACES");b.to_mesh(o.data);b.free()
from mathutils.bvhtree import BVHTree
bpy.context.view_layer.update();vv=[];ff=[];mob=re.compile("_Porte_|Marchepied|Vitr")
for o in D.objects:
    if o.type=="MESH" and not mob.search(o.name):n=len(vv);vv+=[o.matrix_world@v.co for v in o.data.vertices];ff+=[[n+i for i in p.vertices] for p in o.data.polygons]
arbre=BVHTree.FromPolygons(vv,ff);RY=[V((x,y,z)).normalized() for x in(-1,0,1) for y in(-1,0,1) for z in(-1,0,1) if (x,y,z)!=(0,0,0)];ote=0
for o in D.objects:    # une face est enfouie si, de son côté visible, tout bute à moins de 5 cm
    if o.type!="MESH" or not re.search("Essieux|Reduct|Chassis|Longerons|Suspens|Patins|Moteur|Conduites|Coffres|Nez_de_marche|Sieges|Barres|Siege|Combine|Commut",o.name):continue
    b=bmesh.new();b.from_mesh(o.data);mo=o.matrix_world;mort=[]
    for f in b.faces:
        n=(mo.to_3x3()@f.normal).normalized();c=mo@f.calc_center_median();P_=[c]+[c.lerp(mo@v.co,.7) for v in f.verts]
        if all(arbre.ray_cast(p+n*.0015,r_,.05)[0] is not None for p in P_ for r_ in RY if r_.dot(n)>.5):mort.append(f);ote+=len(f.verts)-2
    bmesh.ops.delete(b,geom=mort,context="FACES");b.to_mesh(o.data);b.free()
print("RES faces enfouies",ote)
for o in D.objects:o.name=o.name.replace("_Vitrage.001","_Vitres_flancs")
EF=re.compile(r"_(Chassis|Chassis_bogie|Carenages|Roues|Longerons|Coffres_dessous|Conduites|Essieux|Moteur|Reducteurs|Patins_magnetiques|Suspension)$")
for o in [o for o in D.objects if o.type=="MESH" and EF.search(o.name)]:D.objects.remove(o)
if N<2:       # pièces fixes regroupées par matière, textures allégées
    for m in D.materials:
        if m.use_nodes:
            for n in [n for n in m.node_tree.nodes if n.type=="NORMAL_MAP" or N==0 and n.type=="SEPARATE_COLOR"]:
                src=n.inputs["Color" if n.type=="NORMAL_MAP" else 0].links[0].from_node;m.node_tree.nodes.remove(src);m.node_tree.nodes.remove(n)
            if N==0 and m.name in("Nez_blanc","Nez_vert"):next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED").inputs["Roughness"].default_value=.35
    for im in D.images:
        if im.name in("patine.jpg","patine_rugosite.jpg","salon.jpg","tableau.jpg") and N==0:im.scale(im.size[0]//2,im.size[1]//2)
    vl=bpy.context.view_layer;vl.update()
    fixe=lambda o:o.parent if re.search("_Porte_[0-9]+$|Marchepied",o.parent.name) else next(p for p in iter(lambda q=[o]:q.__setitem__(0,q[0].parent) or q[0],None) if re.match("Voiture|Soufflet",p.name))
    gr={}
    for o in D.objects:
        if o.type=="MESH":
            try:p=fixe(o)
            except (AttributeError,StopIteration,TypeError):p=o.parent
            gr.setdefault((p.name if p else "",o.data.materials[0].name),[]).append(o)
    for (p,m),l in gr.items():
        for o in l:
            if len(l)>1 or True:
                w=o.matrix_world.copy();o.data=o.data.copy() if o.data.users>1 else o.data;P_=D.objects[p] if p else None;o.parent=P_;o.matrix_parent_inverse.identity();o.matrix_world=w
                if not o.data.uv_layers:o.data.uv_layers.new()
                for u in o.data.uv_layers[1:]:o.data.uv_layers.remove(u)
                o.data.uv_layers[0].name="UVMap"
        l=sorted(l,key=lambda o:"Girouette" in o.name)
        if len(l)>1:
            with bpy.context.temp_override(active_object=l[0],selected_editable_objects=l,object=l[0],selected_objects=l):bpy.ops.object.join()
    vide=[o for o in D.objects if o.type=="EMPTY" and not o.children and o.name.endswith(("_Nez","_Cabine"))]
    for o in vide:D.objects.remove(o)
J_FLIP=False;BUDGET_ECO=max(1500,24820-sum(len(p.vertices)-2 for o in D.objects if o.type=='MESH' for p in o.data.polygons));BUDGET_STD=18000;exec(open(S+"/dessous.py").read())
D.orphans_purge(do_recursive=True);bpy.ops.object.select_all(action="DESELECT");sc=bpy.context.scene;sc.frame_start=1;sc.frame_end=24;sc.frame_set(1)
tri=lambda f=lambda o:1:sum(len(p.vertices)-2 for o in D.objects if o.type=="MESH" and f(o) for p in o.data.polygons)
print("RES total",tri(),"cabine",tri(lambda o:o.parent and o.parent.name=="Av_Cabine"),"portes",tri(lambda o:"_Porte_" in o.name),"bogies",tri(lambda o:re.search("Essieux|Reduct|Roues|_bogie|Suspens|Patins|Caren|Moteur",o.name)),"flancs",tri(lambda o:o.parent and o.parent.name.startswith("Voiture") and re.search("Flanc|Trait|Bande|Bas_gris|Vitrage|Joints|Bagu|Encad|Courbe|Ouies",o.name)))
import collections;c=collections.Counter()
for o in D.objects:
    if o.type=="MESH":c[re.sub(r"^(Av|Ar|Ce|S\d)_|\d+_?","",o.name)]+=tri(lambda q:q==o)
print("RES",c.most_common(26))
exec(open(S+"/courbe.py").read())
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=S+"/rame-tfs-v5"+("" if N==2 else "-"+NOM)+".blend",compress=True)
