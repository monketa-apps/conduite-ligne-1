# textures peintes de la rame (numpy + Pillow) ; la « patine » est neutre : elle multiplie la couleur du blanc et du vert
import numpy as np,sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter
D=sys.argv[1]+"/tex/";rng=np.random.default_rng(7)
def bruit(h,w,e):       # bruit doux raccordable, e = taille des taches en pixels
    a=np.fft.rfft2(rng.standard_normal((h,w)));fy=np.fft.fftfreq(h)[:,None];fx=np.fft.rfftfreq(w)[None];ey,ex=e if isinstance(e,tuple) else(e,e)
    a*=np.exp(-((fy*ey)**2+(fx*ex)**2)*8);b=np.fft.irfft2(a,(h,w));return b/b.std()
sauve=lambda n,a,**k:Image.fromarray(np.clip(a*255,0,255).astype("uint8")).save(D+n,**k)
N=1024;z=(1-np.arange(N)[:,None]/N)*3.4;y=np.arange(N)[None]/N*4        # 4 m de long, 3,4 m de haut
coul=np.stack([1.005+.010*bruit(N,N,90)]*3,-1);rug=.27+.03*bruit(N,N,14);haut=.02*bruit(N,N,5)
crasse=np.clip((1.02-z)/.55,0,1)**1.3*.21+np.clip((1.62-z)/.9,0,1)*.03;crasse=crasse*(1+.35*bruit(N,N,40)+.2*bruit(N,N,9))
coulure=np.clip(bruit(N,N,(260,5))-1.1,0,2)*.055*((z<1.6)|(z>2.85))
sale=np.clip(crasse+coulure,0,.6)[...,None];coul=coul*(1-sale*np.array([.42,.52,.68]));rug=rug+sale[...,0]*.9
for zz in(.955,.715):                                  # vis des panneaux bas, tous les 50 cm
    for yy in np.arange(.25,4,.5):
        d=np.hypot(z-zz,y-yy);r=.011;haut+=np.clip(1-d/r,0,1)**.5*1.2;coul*=1-.30*np.exp(-((d-r)/.004)**2)[...,None]
sauve("patine.jpg",coul,quality=90)
def normale(h,f):gx=(np.roll(h,-1,1)-np.roll(h,1,1))*f;gy=(np.roll(h,1,0)-np.roll(h,-1,0))*-f;n=np.stack([-gx,gy,np.ones_like(h)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return n*.5+.5
sauve("patine_relief.png",normale(haut,.6));O=np.zeros_like(rug);sauve("patine_rugosite.jpg",np.stack([O+1,rug,O],-1),quality=88)
# gris du bas de caisse : poussière claire de freins et de chaussée
n=512;z=(1-np.arange(n)[:,None]/n)*3.4;g=np.array([.225,.24,.265])*(1+.05*bruit(n,n,30)[...,None]);p=np.clip((.62-z)/.42,0,1)*(.28+.12*bruit(n,n,22)+.08*bruit(n,n,4));p+=np.clip(bruit(n,n,(80,4))-1.2,0,2)*.08*(z<.66)
p=np.clip(p,0,.7)[...,None];sauve("gris_poussiere.jpg",g*(1-p)+np.array([.44,.38,.31])*p,quality=90)
# métal des bogies : noir gras, rouille et poussière
n=512;m=np.array([.115,.11,.11])*(1+.14*bruit(n,n,10)[...,None]);r=np.clip(bruit(n,n,45)*.25+bruit(n,n,7)*.14+.22,0,.8)[...,None];sauve("bogie.jpg",m*(1-r)+np.array([.30,.215,.15])*r,quality=88)
# tissu des sièges, sol, toit
n=256;t=np.ones((n,n,3))*np.array([.09,.43,.60]);t*=1+.10*(np.sin(np.arange(n)*np.pi/2)[:,None]*np.cos(np.arange(n)*np.pi/2)[None])[...,None]+.05*bruit(n,n,3)[...,None]
im=Image.fromarray(np.clip(t*255,0,255).astype("uint8"));d=ImageDraw.Draw(im)
for i in range(46):
    a,b=rng.integers(0,n,2);c=[(70,190,120),(20,60,110),(235,200,70)][i%3];d.line([(a,b),(a+int(rng.integers(6,16)),b-int(rng.integers(4,12)))],fill=c,width=3)
im.save(D+"tissu.jpg",quality=90)
s=np.ones((n,n,3))*np.array([.27,.285,.30])*(1+.05*bruit(n,n,20)[...,None]);q=rng.random((n,n));s[q>.985]*=1.7;s[q<.012]*=.55;sauve("sol.jpg",s,quality=90)
# platine centrale, relevée sur la photo : compteur, radio-billettique, 3 touches, puis 3 touches et 1 rouge
W,H=1320,430;im=Image.new("RGB",(W,H),"#646b7c");d=ImageDraw.Draw(im);F=lambda k:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",k)
cx,cy,R=150,165,112;d.ellipse((cx-R-12,cy-R-12,cx+R+12,cy+R+12),fill="#1b1e23");d.ellipse((cx-R,cy-R,cx+R,cy+R),fill="#0e1013")
for v in range(0,81,5):
    a=np.radians(-225+v/80*270);c,e=np.cos(a),np.sin(a);l=22 if v%10==0 else 12;d.line((cx+c*(R-6-l),cy+e*(R-6-l),cx+c*(R-6),cy+e*(R-6)),fill="#e8eef0",width=5 if v%10==0 else 3)
    if v%20==0:d.text((cx+c*66,cy+e*66),str(v),fill="#e8eef0",font=F(22),anchor="mm")
d.ellipse((cx-40,cy-40,cx+40,cy+40),outline="#b9822e",width=4);d.text((cx,cy+82),"km/h",fill="#e8eef0",font=F(17),anchor="mm");a=np.radians(-225);d.line((cx,cy,cx+np.cos(a)*84,cy+np.sin(a)*84),fill="#ff5a36",width=7);d.ellipse((cx-12,cy-12,cx+12,cy+12),fill="#3a3f46")
d.rectangle((300,40,780,380),fill="#131518");d.rectangle((372,82,712,200),fill="#3d443f");d.rectangle((384,94,700,188),fill="#59625a")
for q in((318,60),(762,60),(318,360),(762,360)):d.ellipse((q[0]-8,q[1]-8,q[0]+8,q[1]+8),fill="#4a4f57")
B,Rr,Bl,J,Ve="#e6e6e0","#c93a2c","#3d66b0","#e8cf4c","#3f9a57"
for j,l in enumerate(([J,Rr,B,Bl,B,B,B,Rr,J,Ve],[Rr,B,B,B,B,B,J,J,Bl,Ve])):
    for i,k in enumerate(l):d.rounded_rectangle((328+i*43,228+j*64,364+i*43,278+j*64),6,fill=k);d.text((346+i*43,253+j*64),"KPITSNE0MC"[i] if j else "1234567890"[i],fill="#22262b" if k in(B,J) else "#f2f2ee",font=F(24),anchor="mm")
d.rounded_rectangle((950,28,1300,402),22,outline="#4a5060",width=5)
def touche(x,y,k,s=36):d.rectangle((x-s-7,y-s-7,x+s+7,y+s+7),fill="#23262c");d.rectangle((x-s,y-s,x+s,y+s),fill=k)
N="#25282d"
for i in range(3):touche(862,90+i*122,"#d9b93a")
d.line((842,90,882,90),fill=N,width=7);d.line((852,196,852,228),fill=N,width=7);d.line((872,196,872,228),fill=N,width=7);d.line((844,334,880,334),fill=N,width=7);d.line((862,316,862,352),fill=N,width=7)
for x in(1020,1125,1230):touche(x,130,"#e3cb52")
d.text((1020,130),"!",fill=N,font=F(54),anchor="mm");d.text((1125,130),"T",fill=N,font=F(50),anchor="mm");d.polygon([(1230,106),(1206,152),(1254,152)],outline=N,width=6)
touche(1125,300,"#c5322a");d.text((1125,300),"!",fill="#5e120e",font=F(50),anchor="mm")
im.save(D+"tableau.jpg",quality=92)
