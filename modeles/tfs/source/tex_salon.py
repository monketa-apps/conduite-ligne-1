import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
S=sys.argv[1];D=S+"/tex/";exec(open(S+"/regions.py").read());rng=np.random.default_rng(4)
F=lambda k:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",k)
CR=(214,200,170);im=Image.new("RGB",(1024,1024),CR);d=ImageDraw.Draw(im)
def tissu(w,h):   # bleu pétrole à petits losanges
    y,x=np.mgrid[0:h,0:w];g=1+.10*np.sin(x*.9+(y//4%2)*3.14)*np.sin(y*.8)+.03*rng.standard_normal((h,w));return Image.fromarray(np.clip(np.array([26,112,150])*g[...,None],0,255).astype("uint8"))
def coussin(x0,y0,x1,y1,r):
    d.rectangle((x0,y0,x1,y1),fill=(30,158,72));w,h=x1-x0,y1-y0;b=int(w*.055);m=Image.new("L",(w-2*b,h-2*b),0);ImageDraw.Draw(m).rounded_rectangle((0,0,w-2*b-1,h-2*b-1),r,fill=255)
    d.rounded_rectangle((x0+b-3,y0+b-3,x1-b+3,y1-b+3),r+3,fill=(18,96,48));t=tissu(w-2*b,h-2*b);o=np.array(t).astype(float);yy,xx=np.mgrid[0:h-2*b,0:w-2*b];k=np.minimum(np.minimum(xx,w-2*b-xx),np.minimum(yy,h-2*b-yy));o*=(.72+.28*np.clip(k/14,0,1))[...,None];im.paste(Image.fromarray(o.astype("uint8")),(x0+b,y0+b),m)
coussin(*REG["dos"],34);coussin(300,0,500,300,28);coussin(500,0,700,300,28)
x0,y0,x1,y1=REG["cloison"];d.rectangle((x0,y0,x1,y1),fill=(112,112,114));d.rectangle((x0+20,y0+20,x1-20,y1-20),fill=(150,142,126));d.rectangle((x0+24,y0+24,x1-24,y1-24),fill=(208,190,160))
x0,y0,x1,y1=REG["picots"];d.rectangle((x0,y0,x1,y1),fill=(66,56,52))
for j,y in enumerate(range(y0+8,y1,14)):
    for x in range(x0+6+(j%2)*7,x1-3,14):d.ellipse((x-4,y-4,x+4,y+4),fill=(48,40,37));d.ellipse((x-3,y-4,x+3,y+2),fill=(96,84,78))
x0,y0,x1,y1=REG["plan"];d.rectangle((x0,y0,x1,y1),fill=(238,240,236));d.rectangle((x0,y0,x0+150,y1),fill=(38,160,80))
for k,(c,yy) in enumerate((((30,150,75),26),((215,45,50),56),((30,110,185),86))):
    p=[(x,y0+yy+(8 if (x//170)%2 else 0)) for x in range(180,1010,34)];d.line(p,fill=c,width=6)
    for q in p:d.ellipse((q[0]-5,q[1]-5,q[0]+5,q[1]+5),fill="white",outline=(40,40,40),width=2);d.line((q[0]+3,q[1]-8,q[0]+13,q[1]-17),fill=(110,110,110),width=2)
x0,y0,x1,y1=REG["affiche"];d.rectangle((x0,y0,x1,y1),fill=(232,232,226));d.rectangle((x0+8,y0+8,x1-8,y1-8),fill=(40,160,84));d.rectangle((x0+8,y0+8,x0+44,y1-8),fill=(24,92,52));d.text(((x0+x1)//2+16,y0+38),"TRAM",fill="white",font=F(30),anchor="mm")
for j in range(6):
    for i in range(4):d.rectangle((x0+60+i*26,y0+70+j*20,x0+78+i*26,y0+82+j*20),fill="white")
x0,y0,x1,y1=REG["entete"];d.text(((x0+x1)//2,(y0+y1)//2),"302",fill=(50,48,46),font=F(42),anchor="mm");d.rounded_rectangle((x1-250,y0+26,x1-100,y1-26),4,fill=(196,44,40));d.ellipse((x0+90,y0+20,x0+140,y1-20),fill="white",outline=(200,40,40),width=7);d.line((x0+100,y0+30,x0+130,y1-30),fill=(200,40,40),width=6)
[d.line((x1-236,y0+k,x1-114,y0+k),fill="white",width=4) for k in(38,50)]
x0,y0,x1,y1=REG["disque"];cx,cy=(x0+x1)//2,(y0+y1)//2;d.rectangle((x0,y0,x1,y1),fill=(78,70,66))
for r,c in((130,(150,146,140)),(125,(70,62,58)),(118,(104,97,92)),(113,(74,66,62))):d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=c)
for k in range(-100,101,10):w=int((108**2-k*k)**.5);d.line((cx-w,cy+k,cx+w,cy+k),fill=(92,84,79),width=2)
d.line((cx-130,cy,cx+130,cy),fill=(150,146,140),width=4)
x0,y0,x1,y1=REG["valideur"];d.rectangle((x0,y0,x1,y1),fill=(36,170,84));d.rounded_rectangle((x0+16,y0+24,x1-16,y0+130),8,fill=(28,44,60));d.rounded_rectangle((x0+24,y0+34,x1-24,y0+118),5,fill=(150,196,214));d.ellipse((x0+34,y0+150,x1-34,y0+194),fill="white")
x0,y0,x1,y1=REG["alarme"];d.rounded_rectangle((x0+4,y0+4,x1-4,y1-4),18,fill=(196,184,158),outline=(120,112,98),width=4);d.rectangle((x0+30,y0+22,x1-30,y0+48),fill=(200,44,40));d.rounded_rectangle((x0+52,y0+60,x1-52,y0+130),14,fill=(38,38,40));d.rectangle((x0+44,y0+150,x1-44,y1-20),fill=(204,42,38));d.polygon([(x0+66,y0+178),(x0+66,y0+216),(x0+106,y0+197)],fill="white")
x0,y0,x1,y1=REG["poignee"];d.rectangle((x0,y0,x1,y1),fill=(88,78,68));d.rounded_rectangle((x0+18,y0+8,x1-18,y1-8),14,fill=(158,152,142));d.rounded_rectangle((x0+27,y0+22,x1-27,y1-22),8,fill=(28,25,23))
x0,y0,x1,y1=REG["coque"];d.rectangle((x0,y0,x1,y1),fill=(30,158,72))
x0,y0,x1,y1=REG["entete"];h=im.crop((x0,y0,x1,y1));e=ImageDraw.Draw(h);e.rectangle((340,10,504,80),fill=CR);e.text((422,45),"R 302",fill=(50,48,46),font=F(42),anchor="mm");X0,Y0,X1,Y1=REG["entete_c"];im.paste(h.resize((X1-X0,Y1-Y0),3),(X0,Y0))
x0,y0,x1,y1=REG["video"];d.rectangle((x0,y0,x1,y1),fill=(226,214,186),outline=(200,80,60),width=2);d.text(((x0+x1)//2,y0+20),"rame sous",fill=(200,60,44),font=F(17),anchor="mm");d.text(((x0+x1)//2,y0+45),"surveillance vidéo",fill=(200,60,44),font=F(21),anchor="mm")
im.save(D+"salon.jpg",quality=92)
# plafond : grille ajourée noire à reflets verts, barre centrale ; 1 tuile = largeur x 1,2 m
a=np.zeros((256,256,3))+np.array([14,30,31]);a[::8]=[34,66,64];a[1::8]=[24,48,48];a[:,116:140]=[52,56,58];a[:,(0,1,2,253,254,255)]=[90,92,90];a[0:6]=[60,64,64];Image.fromarray(a.astype("uint8")).save(D+"plafond.jpg",quality=92)
n=256;b=np.asarray(Image.fromarray((rng.random((32,32))*255).astype("uint8")).resize((n,n),3))/255-.5;s=np.array([.205,.185,.175])*(1+.10*b[...,None]);s[::16]*=.86;q=rng.random((n,n));s[q>.99]*=1.5;Image.fromarray(np.clip(s*255,0,255).astype("uint8")).save(D+"sol.jpg",quality=90)
