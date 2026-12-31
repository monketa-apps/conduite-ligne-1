# soufflet, sol et plafond de l'articulation suivent la courbe : forme « Courbe », 1 = 24° de lacet entre les deux voitures
bpy.context.view_layer.update()
for i in(1,2):
    piv=D.objects[f"Soufflet_{i}"].matrix_world.translation
    for o in D.objects:
        if o.type=="MESH" and o.name in(f"S{i}_Soufflet",f"S{i}_Sol",f"S{i}_Salon_creme"):
            if o.data.users>1:o.data=o.data.copy()
            if not o.name.endswith("_Soufflet"):      # le bord plie comme le soufflet
                b=bmesh.new();b.from_mesh(o.data);inv=o.matrix_world.inverted()
                for y in(-.15,0,.15):bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=inv@(piv+V((0,y,0))),plane_no=inv.to_3x3()@V((0,1,0)))
                b.to_mesh(o.data);b.free()
            o.shape_key_add(name="Basis");k=o.shape_key_add(name="Courbe");k.slider_min=-1;w=o.matrix_world;inv=w.inverted()
            for v,q in zip(o.data.vertices,k.data):
                p=w@v.co-piv;a=math.sin(math.radians(12)*max(-1,min(1,p.y/.30)));q.co=inv@(V((p.x-p.y*a,p.y+p.x*a,p.z))+piv)
            k.value=0
# cadre noir au bout des caisses, autour du soufflet (on voyait la tranche crème en courbe)
for pre,par,so,d in(("Av","Voiture_avant",1,14.203),("Ce","Voiture_centrale",1,14.681),("Ce","Voiture_centrale",2,24.469),("Ar","Voiture_arriere",2,24.947)):
    q=sorted({(round(p.x,3),round(p.z,3)) for t in D.objects if t.type=="MESH" and t.name in(f"{pre}_Toit_voiture",f"{pre}_Bande_basse") for p in(t.matrix_world@v.co for v in t.data.vertices) if abs(-p.y-d)<.02 and p.z>3.03},key=lambda p:math.atan2(p[0],p[1]-2.5))
    ext=[(-1.194,.68)]+[(x*.985,z-.006) for x,z in q]+[(1.194,.68)];n=len(ext);dem=lambda x,z:(max(-1.07,min(1.07,x*.9)),.68 if z<1 else min(z-.1,2.95))
    co=[(x,-d,z) for x,z in ext]+[(a,-d,b_) for a,b_ in(dem(*p) for p in ext)];s_=1 if d in(14.203,24.469) else -1
    fa=[(i,i+1,n+i+1,n+i) for i in range(n-1)];o=D.objects[par];inv=o.matrix_world.inverted();me=D.meshes.new(f"{pre}_Cadre_soufflet_{so}");me.from_pydata([inv@V(p) for p in co],[],fa);me.uv_layers.new()
    b=bmesh.new();b.from_mesh(me);bmesh.ops.triangulate(b,faces=b.faces);W=o.matrix_world.to_3x3()
    for f in b.faces:
        if (W@f.normal).y*s_>0:f.normal_flip()
    b.to_mesh(me);b.free();me.materials.append(D.objects[f"S{so}_Soufflet"].data.materials[0]);x=D.objects.new(me.name,me);COL.objects.link(x);x.parent=o
    print("RES cadre",pre,len(q),[round(v,2) for v in(min(p[0] for p in q),max(p[1] for p in q),min(p[1] for p in q))])
print("RES courbe",[o.name for o in D.objects if o.type=="MESH" and o.data.shape_keys])
