"""python separer.py <rame.glb> <dossier> : sort les images du .glb (il n'en garde que l'adresse) et retire les coordonnées de texture inutiles.
Un fichier par image, sous la taille limite des hébergeurs. La rugosité est rangée dans la transparence de la couleur (.webp) : une texture 4K de moins par matière dans la carte graphique."""
import json,struct,sys,os,io
from PIL import Image
f,D=sys.argv[1:3];b=open(f,"rb").read();l=struct.unpack("<I",b[12:16])[0];G=json.loads(b[20:20+l]);B=b[28+l:];ou=os.path.join(os.path.dirname(f) or ".",D);os.makedirs(ou,exist_ok=True)
for n in os.listdir(ou):os.remove(os.path.join(ou,n))
def octets(k):v=G["bufferViews"][G["images"][k]["bufferView"]];o=v.get("byteOffset",0);return B[o:o+v["byteLength"]]
src=lambda t:G["textures"][t["index"]]["source"]
paire={src(r["baseColorTexture"]):src(r["metallicRoughnessTexture"]) for M in G["materials"] if "metallicRoughnessTexture" in(r:=M["pbrMetallicRoughness"])}
moyenne={};neuves=[]
for k,i in enumerate(G["images"]):
    if k in paire.values():continue
    if k in paire:
        c=Image.open(io.BytesIO(octets(k))).convert("RGB");r=Image.open(io.BytesIO(octets(paire[k]))).convert("RGB").getchannel(1).resize(c.size);moyenne[k]=sum(j*n for j,n in enumerate(r.histogram()))/(r.size[0]*r.size[1]*255)
        c.putalpha(r);n=i["name"]+".webp";c.save(os.path.join(ou,n),quality=88,alpha_quality=80,method=3)
    else:n=i["name"]+(".png" if "png" in i["mimeType"] else ".jpg");open(os.path.join(ou,n),"wb").write(octets(k))
    neuves.append((k,{"name":i["name"],"uri":D+"/"+n}))
rang={k:j for j,(k,_) in enumerate(neuves)}
for M in G["materials"]:
    r=M["pbrMetallicRoughness"]
    if r.pop("metallicRoughnessTexture",None):r["roughnessFactor"]=moyenne[src(r["baseColorTexture"])]      # pour les logiciels qui ne lisent pas la transparence
sert={t["index"] for M in G["materials"] for t in(M["pbrMetallicRoughness"].get("baseColorTexture"),M.get("normalTexture"),M.get("emissiveTexture")) if t}
for j,t in enumerate(G["textures"]):
    k=t.pop("source")
    if k in paire:t["extensions"]={"EXT_texture_webp":{"source":rang[k]}}
    elif k in rang:t["source"]=rang[k]
G["images"]=[i for _,i in neuves];G["extensionsUsed"]=sorted({*G.get("extensionsUsed",[]),"EXT_texture_webp"});G["extensionsRequired"]=["EXT_texture_webp"]
tx={a:i for i,a in enumerate(sorted(sert))};G["textures"]=[G["textures"][a] for a in sorted(sert)]
for M in G["materials"]:
    for t in(M["pbrMetallicRoughness"].get("baseColorTexture"),M.get("normalTexture"),M.get("emissiveTexture")):
        if t:t["index"]=tx[t["index"]]
for m in G["meshes"]:
    for p in m["primitives"]:
        M=G["materials"][p["material"]]
        if "normalTexture" not in M and "baseColorTexture" not in M["pbrMetallicRoughness"]:p["attributes"].pop("TEXCOORD_0",None)
sert=set()
for m in G["meshes"]:
    for p in m["primitives"]:sert|={p["indices"],*p["attributes"].values(),*(a for t in p.get("targets",[]) for a in t.values())}
for a in G.get("animations",[]):
    for s in a["samplers"]:sert|={s["input"],s["output"]}
ac={a:i for i,a in enumerate(sorted(sert))};bv={};neuf=bytearray();vues=[]
def vue(k):
    if k not in bv:
        v=dict(G["bufferViews"][k]);o=v.get("byteOffset",0);v["byteOffset"]=len(neuf);neuf.extend(B[o:o+v["byteLength"]]);neuf.extend(b"\0"*(-len(neuf)%4));bv[k]=len(vues);vues.append(v)
    return bv[k]
A=[]
for a in sorted(sert):
    x=dict(G["accessors"][a]);A.append(x)
    if "bufferView" in x:x["bufferView"]=vue(x["bufferView"])
    if "sparse" in x:x["sparse"]={**x["sparse"],**{k:{**x["sparse"][k],"bufferView":vue(x["sparse"][k]["bufferView"])} for k in("indices","values")}}
for m in G["meshes"]:
    for p in m["primitives"]:
        p["indices"]=ac[p["indices"]];p["attributes"]={k:ac[v] for k,v in p["attributes"].items()}
        if "targets" in p:p["targets"]=[{k:ac[v] for k,v in t.items()} for t in p["targets"]]
for a in G.get("animations",[]):
    for s in a["samplers"]:s["input"]=ac[s["input"]];s["output"]=ac[s["output"]]
G["accessors"]=A;G["bufferViews"]=vues;G["buffers"]=[{"byteLength":len(neuf)}]
j=json.dumps(G,separators=(",",":"),ensure_ascii=False).encode();j+=b" "*(-len(j)%4);open(f,"wb").write(struct.pack("<4sII",b"glTF",2,28+len(j)+len(neuf))+struct.pack("<I4s",len(j),b"JSON")+j+struct.pack("<I4s",len(neuf),b"BIN\0")+neuf)
print("RES",len(neuf)>>20,"Mo de formes,",len(G["images"]),"images dans",D)
