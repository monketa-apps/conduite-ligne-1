"""Retouches de la carte demandées à la relecture du jeu : points de contour à retirer de l'eau, du sol et des chaussées.
   osm.py les applique en fin de travail ; seul, le script retouche les données déjà produites :
     python3 outils/retouches.py 2        puis relancer outils/sol.py"""
import json,os,sys

OTES={2:[
  # Erdre, rive droite : l'avancée sous le long « bâtiment » du bord de l'eau ; la rive passe derrière lui
  (133.1,326.7),(142.9,393.7),
  # quai de l'Erdre : la voie de service sans issue, et le décrochement de la rive à son bout
  (109.8,399.6),(110.9,379.4),(110.9,374.1),(110.7,372.4),(110.1,371.7),(109.5,371.5),(103.8,371.2),(102.9,371.7),(102.5,372.6),(102.5,387.2),(102.1,394.7),(102.1,399.9),(102.2,400.0),(109.7,400.0),
  (107.0,417.2),(107.4,401.3),(109.1,400.8),(109.6,400.3),(102.6,401.0),(103.9,401.7),(103.5,417.2),(103.3,434.8),(109.2,374.1),(109.1,379.3)]}

def retoucher(n,MONDE,ROUTE):
    otes={(round(x*10),round(z*10)) for x,z in OTES.get(n,[])};vus=set()
    def anneau(a):
        x=y=u=v=0;o=[]
        for i in range(0,len(a),2):
            x+=a[i];y+=a[i+1]
            if (x,y) in otes:vus.add((x,y));continue
            o+=[x-u,y-v];u,v=x,y
        return o
    piece=lambda p:[q for q in map(anneau,p) if len(q)>=6]
    MONDE["eau"]=[[d,q] for d,p in MONDE["eau"] if (q:=piece(p))]
    MONDE["sol"]=[q for p in MONDE["sol"] if (q:=piece(p))]
    ROUTE["sol"]=[q for p in ROUTE["sol"] if (q:=piece(p))]
    if otes-vus:print("points déjà retirés ou absents :",sorted(otes-vus))

if __name__=="__main__":
    n=int(sys.argv[1]);f=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","js","ligne%d-donnees.js"%n);L=open(f).read().split("\n")
    i,j=[next(k for k,l in enumerate(L) if l.startswith("export const %s="%m)) for m in("ROUTE","MONDE")]
    R,M=[json.loads(L[k].split("=",1)[1].rstrip(";")) for k in(i,j)];retoucher(n,M,R)
    for k,m,o in((i,"ROUTE",R),(j,"MONDE",M)):L[k]="export const %s=%s;"%(m,json.dumps(o,ensure_ascii=False,separators=(",",":")))
    open(f,"w").write("\n".join(L))
