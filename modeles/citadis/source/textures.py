"""python textures.py <dossier source> : peint toutes les textures de la rame (numpy + Pillow), 4096 pixels pour l'Ultra. Aucune photo n'entre dans ces images.
rame.py les réduit pour Standard et Éco. Les rugosités sont en 2048 : l'œil n'y voit pas la différence et la mémoire graphique est divisée par quatre."""
import numpy as np,sys
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont,ImageFilter
Image.MAX_IMAGE_PIXELS=None
D=sys.argv[1]+"/tex/";rng=np.random.default_rng(11);G="/usr/share/fonts/truetype/";N=4096
F=lambda k,f="dejavu/DejaVuSans-Bold.ttf":ImageFont.truetype(G+f,k)
def bruit(h,w,e):       # bruit doux raccordable, e = taille des taches en pixels
    a=np.fft.rfft2(rng.standard_normal((h,w),dtype=np.float32));fy=np.fft.fftfreq(h)[:,None];fx=np.fft.rfftfreq(w)[None];ey,ex=e if isinstance(e,tuple) else(e,e)
    a*=np.exp(-((fy*ey)**2+(fx*ex)**2)*8);b=np.fft.irfft2(a,(h,w)).astype(np.float32);return b/b.std()
sauve=lambda n,a,**k:Image.fromarray(np.clip(a*255+rng.random(a.shape[:2]+(1,)*(a.ndim-2))-.5,0,255).astype("uint8")).save(D+n,**k)     # tramage : pas de paliers dans les dégradés
def relief(nom,h,pas,q=90):
    """Hauteur h en millimètres, pas = millimètres par pixel : pentes réelles."""
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*pas);gy=(np.roll(h,1,0)-np.roll(h,-1,0))/(2*pas);n=np.stack([-gx,-gy,np.ones_like(h)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);Image.fromarray(np.clip(n*127.5+127.5,0,255).astype("uint8")).save(D+nom+"_relief.jpg",quality=q,subsampling=0)
def rugosite(nom,r):Image.fromarray(np.clip(np.stack([np.ones_like(r),r,np.zeros_like(r)],-1)*255,0,255).astype("uint8")).resize((2048,2048),Image.BOX).save(D+nom+"_rugosite.jpg",quality=88)
teinte=lambda c,k:np.array(c,np.float32)*k[...,None]
def lisse(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def peinture():     # sortie d'usine : couleur unie, peau d'orange très fine, voile de poussière au ras de la jupe ; 4 m x 3,4 m
    z=((1-np.arange(N)[:,None]/N)*3.4).astype(np.float32);p=np.clip((.62-z)/.5,0,1)**1.8*.10*(1+.25*bruit(N,N,160)+.12*bruit(N,N,20));p=np.clip(p,0,.3)
    sauve("patine.jpg",(1+.004*bruit(N,N,500))[...,None]*(1-p[...,None]*np.array([.42,.5,.62],np.float32)),quality=92);rugosite("patine",.15+.008*bruit(N,N,60)+p*1.6);relief("patine",.0045*bruit(N,N,(7,7))+.012*bruit(N,N,60),.9,92)
def bois():         # chêne clair verni, 1 m : cernes, fibres, pores, mailles ; fil dans le sens de u
    y=np.arange(N,dtype=np.float32)[:,None]/N;c=y*22+.95*bruit(N,N,(520,2600))+.16*bruit(N,N,(90,1500));t=c-np.floor(c);cerne=lisse(0,.72,t)*(1-lisse(.90,1,t))
    fil=bruit(N,N,(5,420));fin=bruit(N,N,(1.6,170));pore=lisse(1.35,2.1,bruit(N,N,(1.5,48))+.75*(1-cerne));maille=lisse(1.9,2.8,bruit(N,N,(26,9)))
    k=1-.105*cerne+.026*fil+.020*fin+.030*bruit(N,N,(300,1500))+.03*maille-.17*pore;a=teinte([.80,.655,.485],k);a[...,2]-=.022*cerne+.012*pore;sauve("bois.jpg",a,quality=91)
    relief("bois",-.055*pore+.007*fin-.010*cerne,.244);rugosite("bois",.40+.05*cerne+.22*pore-.05*maille)
def allee():        # revêtement façon bois clair, 2,2 m : lames de 13,75 cm décalées, fil en long
    m=2200/N;x=np.arange(N,dtype=np.float32)[None];y=np.arange(N,dtype=np.float32)[:,None];nl=16;l=N//nl;li=(x//l).astype(int);dec=rng.integers(0,N,nl);ton=rng.normal(0,.028,(nl,2));q=(y+dec[li])%N;bo=(q//(N//2)).astype(int);k=ton[li,bo]
    f=bruit(N,N,(520,4));g=bruit(N,N,(190,1.5));h=np.clip(bruit(N,N,(46,2.6))*.6+bruit(N,N,(130,6))*.4,-2.2,2.2);d=np.minimum(x%l,l-x%l)*m;e=np.minimum(q%(N//2),N//2-q%(N//2))*m;j=np.clip(1-np.minimum(d,e)/1.1,0,1)
    sauve("allee.jpg",teinte([.745,.648,.53],1+k+.045*f+.028*g+.060*h-.30*j),quality=90);relief("allee",.020*h+.010*g-.16*j,m,88);rugosite("allee",.50+.04*h+.25*j)
def velours():      # 56 cm : bouclettes tissées en quinconce, fils torsadés et fibres
    m=560/N;p=16;y,x=np.mgrid[0:N,0:N].astype(np.float32);x+=1.3*bruit(N,N,40);y+=1.3*bruit(N,N,40);r=np.floor(y/p);u=(x/p+(r%2)*.5)%1-.5;v=(y/p)%1-.5;h=np.sqrt(np.clip(1-(u*1.9)**2-(v*1.95)**2,0,1));tors=np.sin((u*2.2+v*1.2)*2*np.pi*2)*h;fib=bruit(N,N,1.6)
    sauve("velours.jpg",teinte([.125,.137,.178],.50+.62*h+.10*tors+.09*fib+.05*bruit(N,N,260)),quality=88);relief("velours",.55*h+.05*tors+.035*fib,m,74)
def sol():          # 1,2 m : caoutchouc anthracite moucheté, grains antidérapants
    m=1200/N;a=np.ones((N,N,3),np.float32)*np.array([.185,.197,.222],np.float32)*(1+.03*bruit(N,N,300)+.045*bruit(N,N,2.5))[...,None]
    for e,s_,c in((9,2.55,(.42,.44,.48)),(7,2.6,(.08,.085,.10)),(6,2.75,(.30,.36,.47)),(5,2.9,(.62,.63,.64))):k=lisse(s_,s_+.25,bruit(N,N,e))[...,None];a=a*(1-k)+np.array(c,np.float32)*k
    g=bruit(N,N,8);sauve("sol.jpg",a,quality=88);relief("sol",.10*np.tanh(g*1.4)+.02*bruit(N,N,2),m,86);rugosite("sol",.74+.07*g)
def bogie():        # 1 m : noir gras, rouille légère, poussière de frein
    t=np.clip(bruit(N,N,360)*.18+bruit(N,N,56)*.10+bruit(N,N,9)*.06+.12,0,.7);a=teinte([.115,.11,.11],1+.10*bruit(N,N,40)+.07*bruit(N,N,4));sauve("bogie.jpg",a*(1-t[...,None])+teinte([.29,.215,.155],1+.12*bruit(N,N,6))*t[...,None],quality=88)
    relief("bogie",.10*bruit(N,N,9)+.05*bruit(N,N,3)+.12*t,.244,84);rugosite("bogie",.55+.45*t+.05*bruit(N,N,12))
def grain():        # 64 cm : plastique moulé, galets séparés par de fins sillons
    m=640/N;a,b,c=bruit(N,N,11),bruit(N,N,11),bruit(N,N,17);s_=lisse(0,.34,np.minimum(np.minimum(abs(a),abs(b)),abs(c)));f=bruit(N,N,3)
    sauve("grain.jpg",np.repeat((.955+.022*(s_-.7)+.006*f)[...,None],3,-1),quality=90);rugosite("grain",.62-.10*s_+.02*f);relief("grain",.055*s_+.006*f,m,88)
def matieres():
    with Pool(4) as p:
        for q in[p.apply_async(f) for f in(allee,bois,peinture,velours,sol,bogie,grain)]:q.get()
class Loupe:
    """Dessine S fois plus grand avec les mêmes coordonnées."""
    def __init__(s,im,S):s.d=ImageDraw.Draw(im);s.S=S
    def __getattr__(s,n):
        S=s.S;g=lambda v:v*S if isinstance(v,(int,float,np.floating)) else type(v)(g(q) for q in v)
        def f(p,*a,**k):
            if n=="text":return s.d.text(g(p),*a,**{**k,"font":ImageFont.truetype(k["font"].path,int(k["font"].size*S))})
            if "width" in k or n in("line","arc"):k["width"]=int(k.get("width",1)*S)
            if n=="rounded_rectangle":return s.d.rounded_rectangle(g(p),a[0]*S,**k)
            return getattr(s.d,n)(g(p),*a,**k)
        return f
if __name__=="__main__":matieres()
# girouette à diodes ambrées
def girouette(txt,nom):
    p=Image.new("L",(160,18),0);d=ImageDraw.Draw(p);d.fontmode="1";d.text((80,9),txt,fill=255,font=F(14,"dejavu/DejaVuSans.ttf"),anchor="mm");a=np.asarray(p)>0
    im=Image.new("RGB",(3840,432),"#07090a");d=Loupe(im,3)
    for j in range(18):
        for i in range(160):d.ellipse((i*8+1,j*8+1,i*8+6,j*8+6),fill="#f3e58a" if a[j,i] else "#101413")
    im.save(D+nom)
girouette("1 F. MITTERRAND","girouette.png")
# écrans d'information voyageurs : vrais arrêts et vrais temps de parcours, lus dans les données GTFS du jeu
import re,json
arrets=max((json.loads(m) for m in re.findall(r'\[\["Beaujoire",\d+\](?:,\["[^"]+",\d+\])+\]',open(sys.argv[1]+"/../../../js/ligne1-donnees.js").read()) if "Mitterrand" in m),key=len);NOMS=[a for a,_ in arrets];ici=NOMS.index("Commerce");V_="#35d07f"
im=Image.new("RGB",(4096,2560),"#0a2a5a");d=ImageDraw.Draw(im)
def tete(y,g,dr):d.rectangle((0,y,4096,y+190),fill="#051a38");d.ellipse((50,y+22,196,y+168),fill=V_);d.text((123,y+95),"1",fill="#04140b",font=F(118),anchor="mm");d.text((240,y+95),g,fill="white",font=F(100),anchor="lm");d.text((4046,y+95),dr,fill="#9fe3ff",font=F(100),anchor="rm")
tete(0,"François Mitterrand","10:42");X=[110+i*(3420/(len(NOMS)-1)) for i in range(len(NOMS))];Y=850
def nom(x,y,t,passe,gras=False):
    f=F(min(66 if gras else 58,int(1560/len(t))),"dejavu/DejaVuSans-Bold.ttf" if gras else "dejavu/DejaVuSans.ttf");l=int(f.getlength(t))+30;b=Image.new("L",(2*l,120),0);ImageDraw.Draw(b).text((l+14,60),t,fill=255,font=f,anchor="lm");b=b.rotate(52,3,expand=True);im.paste(Image.new("RGB",b.size,"#7f97ba" if passe else "#ffe27a" if gras else "white"),(int(x-b.width/2),int(y-b.height/2)),b)
d.line((X[0],Y,X[ici],Y),fill="#5d7597",width=26);d.line((X[ici],Y,X[-1],Y),fill=V_,width=26)
jh=NOMS.index("Haluchère - Batignolles");jc=NOMS.index("Croix Bonneau")          # branches de Babinière et de Jamet
d.line((X[jh],Y,X[jh]-80,Y+95,X[0],Y+95),fill="#5d7597",width=20,joint="curve");d.line((X[jc],Y,X[jc]+80,Y+95,X[jc]+190,Y+95),fill="#7fb79a",width=20,joint="curve")
for x in(X[0],X[1],X[jc]+190):d.ellipse((x-20,Y+75,x+20,Y+115),fill="#a9bbd6")
d.text((X[jc]+230,Y+95),"Jamet",fill="#cfe0f5",font=F(46,"dejavu/DejaVuSans.ttf"),anchor="lm")
d.text((20,Y+150),"Babinière · Ranzay",fill="#a9bbd6",font=F(38,"dejavu/DejaVuSans.ttf"),anchor="lm")
for i,(x,t) in enumerate(zip(X,NOMS)):r=34 if i in(ici,len(NOMS)-1) else 22;d.ellipse((x-r,Y-r,x+r,Y+r),fill="#ffe27a" if i==ici else "#5d7597" if i<ici else "white",outline="#0a2a5a",width=6);nom(x+6,Y-44,t,i<ici,i in(ici,len(NOMS)-1))
# second affichage : prochain arrêt et suivants
o=1024;tete(o,"François Mitterrand","10:42");d.text((60,o+300),"Prochain arrêt",fill="#9fb4d6",font=F(84,"dejavu/DejaVuSans.ttf"),anchor="lm");d.text((55,o+480),NOMS[ici],fill="#ffe27a",font=F(230),anchor="lm")
mn=lambda i:round((arrets[i][1]-arrets[ici-1][1])/60);d.text((4040,o+480),f"{mn(ici)} min",fill="white",font=F(170),anchor="rm");suite=[ici-1+k for k in range(6)];xs=[230+k*590 for k in range(6)]+[3800];d.line((xs[0],o+740,xs[1],o+740),fill="#5d7597",width=34);d.line((xs[1],o+740,xs[5],o+740),fill=V_,width=34)
for x in np.linspace(xs[5]+60,xs[6]-70,6):d.ellipse((x-9,o+731,x+9,o+749),fill=V_)
for x,k in zip(xs,suite+[len(NOMS)-1]):
    p=k<ici;d.ellipse((x-40,o+700,x+40,o+780),fill="#5d7597" if p else "#ffe27a" if k==ici else "white",outline="#0a2a5a",width=8);t=NOMS[k].replace("François ","F. ");d.text((x,o+850),t,fill="#7f97ba" if p else "white",font=F(62),anchor="mm");d.text((x,o+940),"" if p else f"{mn(k)} min",fill="#9fe3ff",font=F(58,"dejavu/DejaVuSans.ttf"),anchor="mm")
# écran des valideurs
d.rectangle((0,2048,440,2560),fill="#0b1420");d.text((220,2110),"Validez ici",fill="white",font=F(56),anchor="mm");d.rounded_rectangle((70,2250,210,2450),16,outline="white",width=12)
for r in(50,95,140):d.arc((200-r,2350-r,200+r,2350+r),-42,42,fill=V_,width=16)
d.text((220,2512),"10:42",fill="#9fe3ff",font=F(52),anchor="mm")
im.save(D+"ecran.jpg",quality=91)
# marquages extérieurs détourés (u, v par région, voir REG dans rame.py)
im=Image.new("RGBA",(4096,4096),(255,255,255,0));d=Loupe(im,4);K=(22,26,28,255);B=(240,242,238,255)
def picto(i,*l):
    x0,y0=8+(i%4)*110,8+(i//4)*110
    for q in l:
        k=q[0];p=[(x0+a*.94,y0+b*.94) for a,b in q[1]]
        if k=="l":d.line(p,fill=K,width=7,joint="curve")
        elif k=="p":d.polygon(p,fill=K)
        elif k=="o":d.ellipse((*p[0],*p[1]),outline=K,width=7)
        else:d.ellipse((*p[0],*p[1]),fill=K)
boite=[(20,15),(80,15),(80,85),(20,85),(20,15)]
picto(0,("l",boite),("l",[(50,15),(50,85)]),("p",[(28,50),(42,38),(42,62)]),("p",[(72,50),(58,38),(58,62)]));picto(1,("l",boite),("l",[(50,15),(50,85)]),("p",[(44,50),(28,38),(28,62)]),("p",[(56,50),(72,38),(72,62)]));picto(2,("l",boite),("p",[(74,50),(48,30),(48,70)]),("l",[(28,50),(50,50)]))
picto(3,("l",[(22,70),(30,60),(32,38),(50,22),(68,38),(70,60),(78,70),(22,70)]),("f",[(43,72),(57,86)]));picto(4,("o",[(45,25),(90,75)]),("l",[(8,30),(38,34)]),("l",[(8,50),(38,50)]),("l",[(8,70),(38,66)]));picto(5,("l",[(12,60),(30,32),(50,24),(70,32),(88,60)]),("l",[(50,80),(70,36)]))
picto(6,("p",[(20,20),(80,20),(56,52),(44,52)]),("f",[(46,58),(54,66)]),("f",[(36,72),(44,80)]),("f",[(56,72),(64,80)]));picto(7,("l",[(10,75),(90,75)]),("l",[(18,68),(82,34)]));picto(8,("o",[(38,12),(62,52)]),("l",[(26,42),(32,62),(50,68),(68,62),(74,42)]),("l",[(50,68),(50,88)]))
picto(9,("l",[(55,90),(55,55),(28,20)]),("p",[(18,10),(44,18),(24,36)]));picto(10,("l",[(45,90),(45,55),(72,20)]),("p",[(82,10),(56,18),(76,36)]));picto(11,("o",[(42,42),(58,58)]),("o",[(42,8),(66,42)]),("o",[(34,58),(58,92)]),("o",[(8,34),(42,58)]),("o",[(58,42),(92,66)]))
d.text((640,120),"405",fill=K,font=F(130),anchor="mm")
def fauteuil(cx,cy,r):
    d.ellipse((cx-r*.12,cy-r*.95,cx+r*.16,cy-r*.67),fill=B);d.line((cx,cy-r*.6,cx+r*.05,cy,cx+r*.5,cy,cx+r*.68,cy+r*.62),fill=B,width=int(r*.17),joint="curve");d.line((cx,cy-r*.3,cx+r*.42,cy-r*.3),fill=B,width=int(r*.13));d.arc((cx-r*.62,cy-r*.3,cx+r*.42,cy+r*.78),40,265,fill=B,width=int(r*.15))
fauteuil(890,130,115)
# cartouche des portes : cadre crème, bouton cerclé, relief tactile (région 512 x 190)
C=(236,228,204,255);d.rounded_rectangle((8,400,504,590),26,fill=(9,10,11,255),outline=C,width=13);cx,cy=150,495
for r,c in((66,(86,96,96,255)),(56,(12,13,14,255)),(46,(120,132,130,255)),(34,(14,15,16,255)),(22,(176,196,188,255)),(12,(16,17,18,255))):d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=c)
for i in range(13):
    h=(30,46,62,40)[i%4];d.line((240+i*19,cy-h,240+i*19,cy+h),fill=(92,98,98,255),width=6)
d.rounded_rectangle((560,410,760,570),14,fill=(238,240,236,255));d.text((660,460),"R 405",fill=K,font=F(48),anchor="mm");d.text((660,525),"max 265 pers.",fill=K,font=F(22),anchor="mm")
d.rounded_rectangle((800,400,980,600),18,fill=(232,234,230,255));d.rectangle((826,430,954,520),fill=(200,36,32,255));d.text((890,560),"ALARME",fill=K,font=F(30),anchor="mm")
im.save(D+"marquages.png")
# afficheurs du pupitre (atlas, régions reprises dans rame.py) : caméras, terminal, radio, cadrans, étiquette
at=Image.new("RGB",(4096,2048),"#0a0b0c")
def camera(w,h,gauche):
    """Image de caméra latérale : flanc de rame, quai, voie, avec flou, grain et vignettage d'écran."""
    y,x=np.mgrid[0:h,0:w].astype(float);u=x/w if gauche else 1-x/w;v=y/h;hz=.24;a=np.zeros((h,w,3));ciel=np.clip(v/hz,0,1)[...,None];a[:]=np.array([.60,.68,.76])*(1-ciel)+np.array([.83,.85,.85])*ciel
    arb=(v>hz-.07-.02*bruit(h,w,(12,32)))&(v<hz);a[arb]=np.array([.20,.25,.18])*(1+.25*bruit(h,w,9)[arb])[:,None]
    sol=v>=hz;pr=1/np.maximum(v-hz,.012);lat=(u-.40)*pr;q=np.where(np.abs(lat)<1.1,.40,.56)*(1+.10*bruit(h,w,(4,8)));q=np.where(np.abs(lat-1.15)<.10,.80,q);q=np.where(np.abs(np.sin(pr*2.2))<.10,q*.86,q);s=q[...,None]*np.array([1,.96,.90]);a[sol]=s[sol]
    bord=.40*(1-np.clip((v-hz)/(1-hz),0,1)*.35)-.0;haut=hz-.24*(1-u/.40);fl=(u<bord)&(v>haut)&(u<.40)
    k=np.clip((v-haut)/(.95-haut),0,1);c=np.array([.03,.17,.12])*(1.1-.5*k)[...,None];vit=(k>.12)&(k<.48);c[vit]=(np.array([.24,.33,.36])*(1.3-1.3*k)[...,None])[vit];prf=1/np.maximum(.44-u,.02);c[(np.sin(prf*3.1)>.93)]*=.35;a[fl]=c[fl]
    a*=(1-.35*((x/w-.5)**2+(v-.5)**2)*2)[...,None];a+=.018*rng.standard_normal((h,w,1));return Image.fromarray(np.clip(a*235,0,255).astype("uint8")).filter(ImageFilter.GaussianBlur(1.6))
at.paste(camera(780,1240,True),(0,0));at.paste(camera(880,1360,False),(2420,0))
fin=lambda k:F(k,"dejavu/DejaVuSans.ttf");im=Image.new("RGB",(1600,1200),"#0b0e11");d=ImageDraw.Draw(im);d.rectangle((0,0,1600,120),fill="#161b20");d.text((50,60),"Ligne 1",fill="#e9edef",font=F(54),anchor="lm");d.text((1550,60),"10:42:08",fill="#c3ccd2",font=fin(54),anchor="rm")
d.text((50,215),"Prochain arrêt",fill="#8b979f",font=fin(46),anchor="lm");d.text((50,300),"Commerce",fill="#f3f5f6",font=F(84),anchor="lm");d.text((50,400),"dir. François Mitterrand",fill="#aab4bb",font=fin(48),anchor="lm")
d.text((1550,300),"+0:35",fill="#7fd29a",font=F(120),anchor="rm");d.text((1550,400),"avance / retard",fill="#8b979f",font=fin(40),anchor="rm");d.line((50,480,1550,480),fill="#2a3238",width=4)
d.line((110,640,1490,640),fill="#59656d",width=10);d.line((110,640,570,640),fill="#7fd29a",width=10)
for i,s_ in enumerate(("Duchesse Anne",*NOMS[ici-1:ici+2],"Chantiers Nav.")):x=110+i*345;d.ellipse((x-20,620,x+20,660),fill="#0b0e11" if i>1 else "#7fd29a",outline="#e9edef",width=6);d.text((x,715),s_,fill="#c3ccd2",font=fin(32),anchor="mm" if 0<i<4 else("lm" if i==0 else "rm"))
for i,s_ in enumerate(("Service","Messages","Portes","Climat","Alarmes")):x=50+i*304;d.rounded_rectangle((x,1010,x+284,1140),14,fill="#1b2127",outline="#38424a",width=3);d.text((x+142,1075),s_,fill="#dbe1e5",font=fin(42),anchor="mm")
d.text((50,870),"Traction  OK",fill="#aab4bb",font=fin(46),anchor="lm");d.text((560,870),"Freins  OK",fill="#aab4bb",font=fin(46),anchor="lm");d.text((1040,870),"Ligne aérienne  762 V",fill="#aab4bb",font=fin(46),anchor="lm");at.paste(im,(800,0))
im=Image.new("RGB",(776,660),"#0d0f0e");d=ImageDraw.Draw(im);d.rectangle((40,40,736,330),fill="#1d1a06");d.text((70,110),"PCC   canal 1",fill="#e8b829",font=fin(60),anchor="lm");d.text((70,200),"Rame 405",fill="#e8b829",font=fin(60),anchor="lm");d.text((70,285),"Veille",fill="#a88420",font=fin(48),anchor="lm")
for i in range(10):x=70+(i%5)*134;y=400+(i//5)*115;d.rounded_rectangle((x,y,x+100,y+80),12,fill="#24282b",outline="#3b4146",width=3);d.text((x+50,y+40),"1234567890"[i],fill="#c9cfd2",font=fin(40),anchor="mm")
at.paste(im,(3320,0))
def cadran(fond,encre,unite,mx,val,sub=5):
    im=Image.new("RGB",(1020,1020),fond);d=ImageDraw.Draw(im);c=510;an=lambda v:np.radians(135+v*270);p=lambda v,r:(c+np.cos(an(v))*r,c+np.sin(an(v))*r);m=8
    for i in range(m*sub+1):v=i/(m*sub);d.line((*p(v,480),*p(v,400 if i%sub==0 else 440)),fill=encre,width=14 if i%sub==0 else 6)
    for i in range(m+1):d.text(p(i/m,325),f"{mx*i/m:g}",fill=encre,font=fin(68),anchor="mm")
    d.text((c,720),unite,fill=encre,font=fin(74),anchor="mm");d.polygon([p(val,420),(c+np.cos(an(val)+1.57)*17,c+np.sin(an(val)+1.57)*17),p(val+.667,90),(c-np.cos(an(val)+1.57)*17,c-np.sin(an(val)+1.57)*17)],fill="#c8371f");d.ellipse((c-42,c-42,c+42,c+42),fill="#17191b");return im.resize((680,680),3)
for i,q in enumerate((("#8a8069","#1b1c1d","bar",16,.52),("#7f8483","#1b1c1d","V",1000,.76),("#7f8483","#1b1c1d","km/h",80,.0))):at.paste(cadran(*q),(700*i,1360))
im=Image.new("RGB",(880,240),"#c4c8c9");d=ImageDraw.Draw(im);d.text((40,75),"Rame 405",fill="#22272b",font=F(70),anchor="lm");d.text((40,170),"L 46 m   l 2,40 m   750 V",fill="#22272b",font=fin(46),anchor="lm");at.paste(im,(2140,1400))
at.save(D+"tableau.jpg",quality=93)
# plaques de commande sérigraphiées : tablette de droite, dessus de la console gauche
import commandes as C
k_=C.PX/1850
def plaque(e,fond):
    w,h=int((e[1]-e[0])*C.PX),int((e[3]-e[2])*C.PX);b=np.array(fond)*(1+.035*bruit(h,w,2.6)+.015*bruit(h,w,260))[...,None];im=Image.fromarray(np.clip(b*255,0,255).astype("uint8"));return im,ImageDraw.Draw(im),lambda x,z:((x-e[0])*C.PX,(z-e[2])*C.PX)
def texte(im,p,s,k,ang,coul=(196,204,210)):
    k=int(k*k_);t=Image.new("L",(k*len(s)+20,k*2),0);ImageDraw.Draw(t).text((t.width/2,k),s,fill=255,font=fin(k),anchor="mm");t=t.rotate(ang,3,expand=True);im.paste(Image.new("RGB",t.size,coul),(int(p[0]-t.width/2),int(p[1]-t.height/2)),t)
im,d,P_=plaque(C.TABLETTE,(.135,.165,.205));ang=float(np.degrees(np.arctan2(-C.M[1],C.M[0])))
def cadre(a0,a1,b0,b1):q=[P_(*C.lieu(a,b)) for a,b in((a0,b0),(a0,b1),(a1,b1),(a1,b0),(a0,b0))];d.line(q,fill=(92,104,116),width=int(2*k_),joint="curve")
cadre(-.030,.128,-.026,.120);cadre(.165,.325,-.022,.126)
for a,b,_,_,s_ in C.BOUTONS:texte(im,P_(*C.lieu(a+.0225,b)),s_,12,ang)
for a,b,_,s_ in C.LEVIERS:texte(im,P_(*C.lieu(a+.034,b)),s_,14,ang)
im2,d,P_=plaque(C.CONSOLE,(.135,.165,.205))
for x,z,w,h,s_ in((-.985,1.20,.12,.08,"RADIO"),(-.835,1.20,.12,.08,"ÉCLAIRAGE"),(-.985,1.33,.12,.08,"CLIMATISATION"),(-.835,1.33,.12,.08,"SONORISATION"),(-.91,1.61,.27,.27,"CLAVIER DE SERVICE"),(-.91,1.86,.27,.10,"DISJONCTEURS")):
    a,b=P_(x-w/2,z-h/2),P_(x+w/2,z+h/2);d.rounded_rectangle((*a,*b),12*k_,outline=(92,104,116),width=int(2*k_));d.text(((a[0]+b[0])/2,a[1]+16*k_),s_,fill=(196,204,210),font=fin(int(15*k_)),anchor="mm")
pl=Image.new("RGB",(im.width+im2.width+8,max(im.height,im2.height)),"#222a34");pl.paste(im,(0,0));pl.paste(im2,(im.width+8,0));pl.save(D+"commandes.jpg",quality=92)

