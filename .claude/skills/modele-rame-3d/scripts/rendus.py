"""python rendus.py <rame.blend|.glb> <rame.json> <planche.png> [vues séparées par des virgules] [échantillons]
Vues toutes faites : face, profil, troisquarts, dessus, dessous, salon, et pour l'articulation n : ext_n, int_n, toit_n, art_n (rame pliée à lacet_max).
Vues propres au modèle dans rame.json : "vues":{"photo":{"de":[x,y,z],"vers":[x,y,z],"focale":27,"image":1,"plie":false}}."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from commun import *
from PIL import Image,ImageDraw,ImageFont
f,cf,sortie=sys.argv[1:4];ouvrir(f);c=config(cf);L=c["longueur"];A=c["articulations"];V={}
def v(n,de,vers,fo=35,plie=False,image=1):V[n]=dict(de=de,vers=vers,focale=fo,plie=plie,image=image)
v("face",(0,1.9,-9),(0,1.7,0),70);v("profil",(-30,1.8,L/2),(0,1.8,L/2),26);v("troisquarts",(-5.5,2.4,-6),(0,1.6,3),35);v("dessus",(6,9,-5),(0,2,10),32)
v("dessous",(.35,-.75,L*.24),(-.1,.55,L*.08),20);s=hauteur_sol(c,L*.45);v("salon",(0,s+1.6,L*.45),(0,s+1.1,L*.25),20)
for i,a in enumerate(A,1):
    z=a["z"];s=hauteur_sol(c,z);v(f"ext_{i}",(5.6,2.6,z-.25),(.9,1.9,z),36,True);v(f"int_{i}",(-5.2,2.6,z-.25),(-.9,1.9,z),36,True);v(f"toit_{i}",(2.6,6.2,z-1.45),(.7,2.6,z),34,True);v(f"art_{i}",(-.3,s+1.6,z+1.5),(.6,s+.1,z-.1),20,True)
for n,q in c.get("vues",{}).items():v(n,q["de"],q["vers"],q.get("focale",35),q.get("plie",False),q.get("image",1))
noms=sys.argv[4].split(",") if len(sys.argv)>4 else ["face","profil","troisquarts","dessous","salon","ext_1"]
sc=bpy.context.scene;r=sc.render;r.engine="CYCLES";y=sc.cycles;y.device="CPU";y.samples=int(sys.argv[5]) if len(sys.argv)>5 else 12;y.use_denoising=True;y.denoiser="OPENIMAGEDENOISE";y.max_bounces=5;sc.view_settings.view_transform="Standard";r.resolution_x,r.resolution_y=1000,640
w=bpy.data.worlds.new("fond");sc.world=w;w.use_nodes=True;fd=w.node_tree.nodes["Background"];fd.inputs[0].default_value=(.75,.82,.9,1)
so=bpy.data.objects.new("soleil",bpy.data.lights.new("soleil","SUN"));so.data.energy=2.2;sc.collection.objects.link(so)
la=bpy.data.objects.new("lampe",bpy.data.lights.new("lampe","POINT"));la.data.shadow_soft_size=.3;la.visible_glossy=False;sc.collection.objects.link(la)
cam=bpy.data.objects.new("cam",bpy.data.cameras.new("cam"));cam.data.clip_start=.02;sc.collection.objects.link(cam);sc.camera=cam
im=[]
for n in noms:
    q=V[n];sc.frame_set(q["image"]);plier(c,[c["lacet_max"] if q["plie"] else 0]*len(A));p,b=B(q["de"]),B(q["vers"]);bas=q["de"][1]<.1;dedans=not bas and abs(q["de"][0])<1.1 and 0<q["de"][2]<L and q["de"][1]<3
    fd.inputs[1].default_value=1.6 if bas else .75;so.rotation_euler=(2.6,-.4,0) if bas else(.6,-.75,.2);la.data.energy=110 if dedans else 0;la.location=p
    cam.location=p;cam.data.lens=q["focale"];cam.rotation_euler=(b-p).to_track_quat("-Z","Y").to_euler();t=f"{sortie}.{n}.png";r.filepath=os.path.abspath(t);bpy.ops.render.render(write_still=True);im.append((n,Image.open(t).convert("RGB")));os.remove(t)
P=Image.new("RGB",(2010,650*((len(im)+1)//2)-10),"white");F=ImageFont.load_default(26)
for i,(n,m) in enumerate(im):d=ImageDraw.Draw(m);d.rectangle((0,600,d.textlength(n,font=F)+28,640),fill="#15181c");d.text((14,604),n,fill="white",font=F);P.paste(m,(1010*(i%2),650*(i//2)))
P.save(sortie);print("RES",sortie,noms)
