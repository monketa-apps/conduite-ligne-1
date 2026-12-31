# ================= dessous de caisse : repris de l'Atelier Tramway (relevé dans le jeu), découpé par voiture =================
import json,collections
bpy.context.view_layer.update()
for o in D.objects:      # la jupe est ouverte entre les deux bogies moteurs, comme dans le jeu
    if o.type!="MESH" or not re.search("_Bas_(de_caisse|gris)$",o.name) or "_Porte_" in o.name:continue
    b=bmesh.new();b.from_mesh(o.data);W=o.matrix_world
    if any(len(f.verts)>3 for f in b.faces):bmesh.ops.triangulate(b,faces=b.faces)
    bmesh.ops.delete(b,geom=[f for f in b.faces if all(abs(p.x)<1.06 and abs(-p.y-R0)<14.7 for p in(W@v.co for v in f.verts))],context="FACES");b.to_mesh(o.data);b.free()
J=json.load(__import__("gzip").open(S+"/dessous/dessous.json.gz"));MJ={}
TXT={}
def matiere(u):
    q=J["mats"][u];n=q["n"] if not re.match(r"M\d+$",q["n"]) else "etiquette_"+q["n"][1:]
    if n in MJ:return n
    m=D.materials.new("Dessous_"+n.replace(" ","_"));m.use_nodes=True;t=m.node_tree;p=t.nodes["Principled BSDF"];c=[int(q["c"][i:i+2],16)/255 for i in(0,2,4)];c=[(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c]
    p.inputs["Roughness"].default_value=q["r"];p.inputs["Metallic"].default_value=q["m"];p.inputs["Base Color"].default_value=(*c,1);m.use_backface_culling=False;MJ[n]=m;src=None
    if q.get("f"):
        i=t.nodes.new("ShaderNodeTexImage");i.image=D.images.load(S+"/dessous/"+q["f"]);i.image.name="dessous_"+n.replace(" ","_");i.image.pack();src=i.outputs["Color"]
        if n.startswith("decalque"):       # autocollants détourés
            t.links.new(i.outputs["Alpha"],p.inputs["Alpha"]);m.surface_render_method="BLENDED"
    if n in VC:      # usure et poussière peintes sur les sommets
        a=t.nodes.new("ShaderNodeVertexColor");a.layer_name="Col";x=t.nodes.new("ShaderNodeMix");x.data_type="RGBA";x.blend_type="MULTIPLY";x.inputs["Factor"].default_value=1
        if src:t.links.new(src,x.inputs[6])
        else:x.inputs[6].default_value=(*c,1)
        t.links.new(a.outputs["Color"],x.inputs[7]);src=x.outputs[2]
    if src:t.links.new(src,p.inputs["Base Color"])
    return n
nomde=lambda o:J["mats"][o["mat"][0]]["n"];VC={nomde(o) for o in J["out"] if o["col"]}
PAR=dict(Av="Voiture_avant",S1="Soufflet_1",Ce="Voiture_centrale",S2="Soufflet_2",Ar="Voiture_arriere")
def zone(d):return "S1" if abs(d-14.442)<1.3 else "S2" if abs(d-24.708)<1.3 else "Av" if d<14.442 else "Ar" if d>24.708 else "Ce"
SEUIL=K(.45,.075,0);GR=collections.defaultdict(lambda:[[],[],[],[]]);stat=collections.Counter()
def plafond(p):
    x,d=abs(p[0]),-p[1];s_=.55 if 16.10<d<23.05 and(x<.57 or 16.62<d<22.53) else .93
    if s_==.93 and x>.57:
        for a,b_ in((2.2,2.94),(6.37,7.72),(11.07,12.42),(26.73,28.08),(31.43,32.78),(36.21,36.95)):
            if a<d<b_:s_=.83 if x<.77 else .73 if x<.97 else .63
    return s_-.008
abaisse=[]
ILOTS=[]
for o in J["out"]:
    if nomde(o).startswith("decalque"):continue      # taches et autocollants des flancs : posés par le jeu
    P=o["pos"];ps=[(P[i+2],P[i]-39.22,P[i+1]) for i in range(0,len(P),3)];ix=o["idx"] or list(range(len(ps)));n=matiere(o["mat"][0]);cl={};pid=[cl.setdefault(tuple(round(c,4) for c in p),len(cl)) for p in ps]
    pere=list(range(len(cl)))
    def r_(a):
        while pere[a]!=a:pere[a]=pere[pere[a]];a=pere[a]
        return a
    T3=[ix[i:i+3] for i in range(0,len(ix),3)]
    for a,b_,c in T3:
        a,b_,c=r_(pid[a]),r_(pid[b_]),r_(pid[c]);pere[b_]=a;pere[r_(c)]=r_(a)
    IL=collections.defaultdict(list)
    for t in T3:IL[r_(pid[t[0]])].append(t)
    for ts in IL.values():
        ts=[t for t in ts if len({pid[i] for i in t})==3]
        if not ts:continue
        q=[ps[i] for t in ts for i in t];lo=[min(p[k] for p in q) for k in range(3)];hi=[max(p[k] for p in q) for k in range(3)];dg=math.dist(lo,hi);e=[b_-a for a,b_ in zip(lo,hi)]
        if n.startswith("etiquette") and N==0 or not n.startswith("etiquette") and dg<SEUIL:stat["petits"]+=len(ts);continue
        roue=n in("poli","acier","fonte") and .55<e[1]<.8 and .55<e[2]<.8
        trav=lo[0]<-.6 and hi[0]>.6
        def pose(p):
            m=plafond(p)
            if p[2]<=m:return p
            abaisse.append((round(p[2]-m,3),n,round(-p[1],2)))
            return (math.copysign(.565,p[0]),*p[1:]) if trav and p[2]-m>.03 and abs(p[0])>.57 and p[2]<=plafond((0,p[1],0)) else (p[0],p[1],m)
        ILOTS.append((9 if roue else e[0]*e[1]+.6*e[1]*e[2]+.3*e[0]*e[2],n,zone(-(lo[1]+hi[1])/2),dg,roue,[(pose(ps[i]),(o["uv"][2*i],o["uv"][2*i+1]) if o["uv"] else (0,0),tuple(o["col"][1+o["col"][0]*i:4+o["col"][0]*i]) if o["col"] else (1,1,1)) for t in ts for i in t]))
if N==0:      # une seule galette par roue
    vu={}
    for i in sorted((i for i in ILOTS if i[4]),key=lambda i:-max(c[0][0] for c in i[5])+min(c[0][0] for c in i[5])):
        k=(round(sum(c[0][0] for c in i[5])/len(i[5])*.8),round(sum(c[0][1] for c in i[5])/len(i[5])/.6));vu.setdefault(k,i)
    ILOTS=[i for i in ILOTS if not i[4]]+list(vu.values());stat["roues"]=len(vu)
ILOTS.sort(key=lambda i:-i[0]);BUD=K(BUDGET_ECO,BUDGET_STD,10**9);pris=0
def alleger(co,cible):      # réduit un morceau à « cible » triangles
    n=len(co);me=D.meshes.new("t");me.from_pydata([c[0] for c in co],[],[(i,i+1,i+2) for i in range(0,n,3)]);w=me.uv_layers.new();a=me.color_attributes.new("Col","FLOAT_COLOR","CORNER")
    for i,c in enumerate(co):w.data[i].uv=c[1];a.data[i].color=(*c[2],1)
    b=bmesh.new();b.from_mesh(me);bmesh.ops.remove_doubles(b,verts=b.verts,dist=2e-4);b.to_mesh(me);b.free()
    o=D.objects.new("t",me);COL.objects.link(o);m=o.modifiers.new("d","DECIMATE");m.ratio=min(1,cible/(n/3));m.use_collapse_triangulate=True;dg=bpy.context.evaluated_depsgraph_get();dg.update();q=D.meshes.new_from_object(o.evaluated_get(dg));q.calc_loop_triangles()
    r=[(tuple(q.vertices[q.loops[l].vertex_index].co),tuple(q.uv_layers[0].data[l].uv),tuple(q.color_attributes[0].data[l].color)[:3]) for t in q.loop_triangles for l in t.loops];D.objects.remove(o);D.meshes.remove(me);D.meshes.remove(q);return r
for aire,n,z,dg,roue,co in ILOTS:
    t=len(co)//3;cap=K(44 if roue else 12 if t<60 else 36 if dg>.9 else 20,t if t<=44 else max(44,int(t*.4)),t)
    if t>cap:co=alleger(co,cap)
    if pris+len(co)//3>BUD:stat["hors budget"]+=t;continue
    pris+=len(co)//3;G=GR[z,n]
    for i in range(0,len(co),3):k=len(G[0]);G[0]+=[c[0] for c in co[i:i+3]];G[1].append((k,k+1,k+2));G[2]+=[c[1] for c in co[i:i+3]];G[3]+=[c[2] for c in co[i:i+3]]
haut=[]
for (z,n),(vs,fs,uv,co) in GR.items():
    if z in("S1","S2"):vs=[(math.copysign(.82+(abs(p[0])-.82)*.645,p[0]) if abs(p[0])>.82 else p[0],*p[1:]) for p in vs]      # le bogie tourne sous la jupe sans la percer
    par=D.objects[PAR[z]];inv=par.matrix_world.inverted();nm=f"{z}_{n.replace(' ','_')}_Chassis";me=D.meshes.new(nm);me.from_pydata([inv@V(p) for p in vs],[],fs);me.materials.append(MJ[n]);w=me.uv_layers.new()
    for i,(a,b_) in enumerate(uv):w.data[i].uv=(a,1-b_) if J_FLIP else (a,b_)
    if n in VC:
        a=me.color_attributes.new("Col","BYTE_COLOR","CORNER")
        for i,c in enumerate(co):a.data[i].color=(*c,1)
        me.color_attributes.active_color=a
    b=bmesh.new();b.from_mesh(me);bmesh.ops.remove_doubles(b,verts=b.verts,dist=2e-4);b.to_mesh(me);b.free();me.polygons.foreach_set("use_smooth",[True]*len(me.polygons));me.set_sharp_from_angle(angle=math.radians(35))
    o=D.objects.new(nm,me);COL.objects.link(o);o.parent=par
print("RES dessous",sum(len(g[1]) for g in GR.values()),dict(stat),"abaissés",len(abaisse),sorted(abaisse)[-3:])
