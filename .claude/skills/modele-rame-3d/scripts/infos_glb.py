"""python infos_glb.py <rame.glb> [...] : triangles, objets, matières, formes, animations et oublis courants (sans Blender)."""
import sys,json,struct,re,collections
for f in sys.argv[1:]:
    b=open(f,"rb").read();g=json.loads(b[20:20+struct.unpack("<I",b[12:16])[0]]);N=[n for n in g["nodes"] if "mesh" in n];M=g["meshes"];c=collections.Counter();sans=[]
    for n in N:
        for p in M[n["mesh"]]["primitives"]:c[re.sub(r"^\w+?_|_?\d+_?","",n["name"])]+=g["accessors"][p.get("indices",p["attributes"]["POSITION"])]["count"]//3;sans+=[] if "material" in p else [n["name"]]
    print(f"\n{f} : {len(b)/1e6:.1f} Mo, {sum(c.values())} triangles, {len(N)} objets maillés, {len(g['materials'])} matières")
    print("  plus lourds :",c.most_common(12));print("  formes :",[n["name"] for n in N if M[n["mesh"]]["primitives"][0].get("targets")])
    print("  animations :",[(a["name"],sorted({k["target"]["path"] for k in a["channels"]})) for a in g.get("animations",[])],"(« weights » = l'animation bloquerait le soufflet)")
    print("  à corriger : sans matière",sans,"| noms .001",[n["name"] for n in g["nodes"] if re.search(r"\.\d{3}$",n["name"])],"| extensions",g.get("extensionsUsed",[]))
