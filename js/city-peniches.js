/* péniches à quai : elles prennent la place des bâtiments que la carte dessine sur l'eau.
   Formes et couleurs d'après les photos libres de l'Erdre (Wikimedia Commons, « Boats on the Erdre river in Nantes ») */
import {quad,poutre} from "./textures.js";
import {yEau,profEau} from "./city-sol.js";

const VITRE=0x26343b,BOIS=0x8a5a33,CREME=0xe6e0cf,BLANC=0xe9eae6,NOIR=0x1d2022;
/* [coque, liseré, cabine] */
const TEINTES=[[0x9c2f2a,BLANC,0xa63a30],[0xdcdeda,0x7e2430,BLANC],[0x24427c,BLANC,CREME],[0x33383b,0xc9a53c,CREME],[0x2f5546,BLANC,BOIS],[0x8f9698,NOIR,0xcfd2cd]];

export function peniche(r,n){
  /* repère du bateau : u vers la proue, v vers bâbord */
  let ux=1,uz=0,lm=0;r.forEach((a,i)=>{const b=r[(i+1)%r.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>lm){lm=l;ux=(b[0]-a[0])/l;uz=(b[1]-a[1])/l;}});
  const U=r.map(p=>p[0]*ux+p[1]*uz),V=r.map(p=>-p[0]*uz+p[1]*ux),u0=Math.min(...U),u1=Math.max(...U),v0=Math.min(...V),v1=Math.max(...V),L=u1-u0,W=v1-v0,cu=(u0+u1)/2,cv=(v0+v1)/2;
  /* la proue est au bout le plus étroit du contour */
  const large=c=>{const q=V.filter((_,i)=>(U[i]-cu)*c>L*.44);return q.length>1?Math.max(...q)-Math.min(...q):0;},carre=r.length===4,s=large(1)<large(-1)?1:large(1)>large(-1)?-1:n%2?1:-1;
  const x0=cu*ux-cv*uz,z0=cu*uz+cv*ux,e=yEau(5),p=(u,v,y)=>[x0+s*(u*ux-v*uz),e+y,z0+s*(u*uz+v*ux)];
  const H=L/2,B=W/2,[COQUE,LISERE,CABINE]=TEINTES[n%6];
  /* demi-largeur et hauteur du pont le long de la coque : poupe ronde, proue pointue et relevée */
  const w=u=>{const t=(u+H)/L;return B*(carre?1:t>.72?Math.sqrt(Math.max(0,1-((t-.72)/.28)**2.2)):t<.12?.62+.38*Math.sqrt(1-(1-t/.12)**2):1);},pont=u=>{const t=(u+H)/L;return 1.05+(carre?0:t>.7?.75*((t-.7)/.3)**2:t<.15?.25*(1-t/.15):0);};
  const N=22,us=Array.from({length:N+1},(_,i)=>-H+L*(carre?i/N:1-(1-i/N)**1.25));
  for(let i=0;i<N;i++){const a=us[i],b=us[i+1],wa=w(a),wb=w(b),ya=pont(a),yb=pont(b);
    for(const c of[1,-1]){const bande=(ka,kb,fa,fb,col)=>quad("plat",p(a,c*wa*fa,ka*ya),p(b,c*wb*fa,ka*yb),p(b,c*wb*fb,kb*yb),p(a,c*wa*fb,kb*ya),col);
      bande(-.4,.22,.88,.93,NOIR);bande(.22,.8,.93,.99,COQUE);bande(.8,.9,.99,1,LISERE);bande(.9,1.16,1,1,COQUE);bande(1.16,1.16,1,.95,LISERE);bande(1.16,1,.95,.95,CABINE);}
    quad("plat",p(a,-wa*.95,ya),p(b,-wb*.95,yb),p(b,wb*.95,yb),p(a,wa*.95,ya),0x7d7466);}
  for(const c of[-H,...carre?[H]:[]]){const g=w(c),y=pont(c);quad("plat",p(c,-g*.93,.22*y),p(c,g*.93,.22*y),p(c,g,1.16*y),p(c,-g,1.16*y),COQUE);quad("plat",p(c,-g*.88,-.4),p(c,g*.88,-.4),p(c,g*.93,.22*y),p(c,-g*.93,.22*y),NOIR);}
  /* caisson : u de a à b, demi-largeur g, y0 à y1 ; le toit peut déborder */
  const boite=(a,b,g,y0,y1,col,toit=col,bord=0)=>{for(const c of[1,-1])quad("plat",p(a,c*g,y0),p(b,c*g,y0),p(b,c*g,y1),p(a,c*g,y1),col);for(const k of[a,b])quad("plat",p(k,-g,y0),p(k,g,y0),p(k,g,y1),p(k,-g,y1),col);
    const h=bord?.1:0;quad("plat",p(a-bord,-g-bord,y1+h),p(b+bord,-g-bord,y1+h),p(b+bord,g+bord,y1+h),p(a-bord,g+bord,y1+h),toit);
    if(bord){for(const c of[1,-1])quad("plat",p(a-bord,c*(g+bord),y1),p(b+bord,c*(g+bord),y1),p(b+bord,c*(g+bord),y1+h),p(a-bord,c*(g+bord),y1+h),toit);for(const k of[a-bord,b+bord])quad("plat",p(k,-g-bord,y1),p(k,g+bord,y1),p(k,g+bord,y1+h),p(k,-g-bord,y1+h),toit);}};
  const vitres=(a,b,g,y0,y1,pas,la,cadre)=>{const m=Math.max(1,Math.floor((b-a)/pas)),q=(b-a)/m;for(const c of[1,-1])for(let i=0;i<m;i++){const k=a+(i+.5)*q;
    if(cadre!==undefined)quad("plat",p(k-la/2-.07,c*(g+.012),y0-.07),p(k+la/2+.07,c*(g+.012),y0-.07),p(k+la/2+.07,c*(g+.012),y1+.07),p(k-la/2-.07,c*(g+.012),y1+.07),cadre);
    quad("plat",p(k-la/2,c*(g+.025),y0),p(k+la/2,c*(g+.025),y0),p(k+la/2,c*(g+.025),y1),p(k-la/2,c*(g+.025),y1),VITRE);}};
  /* vitre d'une face avant ou arrière */
  const face=(k,d,g,y0,y1)=>quad("plat",p(k+d,-g,y0),p(k+d,g,y0),p(k+d,g,y1),p(k+d,-g,y1),VITRE);
  const garde=(a,b,g,y)=>{for(const c of[1,-1]){for(const h of[.45,.9])poutre(p(a,c*g,y+h),p(b,c*g,y+h),.035,BLANC);const m=Math.max(1,Math.round((b-a)/1.6));for(let i=0;i<=m;i++){const k=a+(b-a)*i/m;poutre(p(k,c*g,y),p(k,c*g,y+.9),.035,BLANC);}}};
  const genre=carre||W>5.5?0:L>20&&n%5===2?1:2,d=1.05;
  if(genre===0){ /* longue cabine vitrée et toit sombre débordant : bateaux-logements et restaurants */
    const a=-H+L*.06,b=H-L*(carre?.12:.3),g=B*.86;boite(a,b,g,d,d+2.15,CABINE,0x3a4147,.18);vitres(a+.3,b-.3,g,d+.85,d+1.75,1.9,1.55,0x4a5054);face(b,.02,g*.8,d+.5,d+1.8);face(a,-.02,g*.6,d+.85,d+1.75);
    garde(b+.2,H-L*(carre?.02:.12),w(H-L*.12)*.9,d);
  }else if(genre===1){ /* pont-terrasse sous pergola, passerelle en poupe */
    boite(-H*.8,-H*.45,B*.62,d,d+2.1,CABINE,BLANC,.15);vitres(-H*.78,-H*.47,B*.62,d+1.05,d+1.8,1.2,.95);face(-H*.45,.02,B*.5,d+1.05,d+1.8);
    const g=B*.8;for(let u=-H*.35;u<H*.55;u+=2.8){for(const c of[1,-1])poutre(p(u,c*g,d),p(u,c*g,d+2.3),.09,BLANC);poutre(p(u,-g,d+2.3),p(u,g,d+2.3),.09,BLANC);}
    for(const c of[1,-1])poutre(p(-H*.35,c*g,d+2.3),p(H*.55,c*g,d+2.3),.09,BLANC);garde(-H*.4,H*.6,B*.88,d);
    for(let u=-H*.3;u<H*.5;u+=2.6)for(const c of[1,-1]){const q=c*B*.35;boite2(u,q,.45,d+.72,d+.78,0xb98a55);poutre(p(u,q,d),p(u,q,d+.72),.08,NOIR);}
    for(const u of[-H*.38,H*.62])for(const c of[1,-1])boite2(u,c*B*.5,.35,d,d+.75,0x4e7a3a);
  }else{ /* automoteur : cale basse à hublots, timonerie de bois à l'arrière, mât couché sur le toit */
    const a=-H+L*.3,b=H-L*.26,g=B*.74;boite(a,b,g,d,d+.85,CABINE,CREME,.08);vitres(a+.4,b-.4,g,d+.28,d+.66,1.9,.8,BLANC);face(b,.02,g*.5,d+.3,d+.65);
    const c0=-H+L*.13,c1=a-.25,t=B*.66;boite(c0,c1,t,d,d+2.05,BOIS,BLANC,.14);vitres(c0+.12,c1-.12,t,d+1.1,d+1.8,1.15,.95);face(c1,.02,t*.82,d+1.1,d+1.8);face(c0,-.02,t*.7,d+1.1,d+1.8);
    poutre(p(a+.6,0,d+1.25),p(b-.4,0,d+1.1),.14,BOIS);poutre(p(b+.3,0,d),p(b+.3,0,d+1.2),.12,NOIR);
    boite2(H-L*.12,0,.32,pont(H-L*.12),pont(H-L*.12)+.4,NOIR);poutre(p(-H+.35,0,d),p(-H+.35,0,d+1.9),.04,0xd8d4c8);
    garde(-H+L*.02,c0-.1,w(-H+L*.03)*.86,d);
    vitres(a,b,B*.985,.5,.72,2.6,.24);                          // hublots de la coque
  }
  function boite2(u,v,g,y0,y1,col){const q=(i,j,y)=>p(u+i*g,v+j*g,y);quad("plat",q(-1,-1,y1),q(1,-1,y1),q(1,1,y1),q(-1,1,y1),col);for(const[i,j,k,l]of[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])quad("plat",q(i,j,y0),q(k,l,y0),q(k,l,y1),q(i,j,y1),col);}
  /* défenses, amarres et passerelle du côté du quai */
  const aQuai=c=>{for(let v=B+.3;v<B+7;v+=.3){const q=p(-H*.1,c*v,0);if(!profEau(q[0],q[2]))return v;}return null;},k1=aQuai(1),k2=aQuai(-1),c=k1!==null&&(k2===null||k1<=k2)?1:k2!==null?-1:0;
  for(const u of[-H*.55,-H*.1,H*.35])for(const q of[1,-1])poutre(p(u,q*(w(u)+.1),.35),p(u,q*(w(u)+.1),1),.2,BLANC);
  if(!c)return;
  const v=(c>0?k1:k2)+.5,u=-H*.1,sol=-e+.02;
  for(const[a,b]of[[-H+.8,-H-1.5],[H-1.6,H+1.5]]){const q=p(b,c*v,0);if(!profEau(q[0],q[2]))poutre(p(a,c*w(a)*.9,pont(a)+.1),p(b,c*v,sol),.035,0xcfc6ae);}
  quad("plat",p(u-.45,c*B*.9,d+.2),p(u+.45,c*B*.9,d+.2),p(u+.45,c*v,sol),p(u-.45,c*v,sol),0x9a9c98);
  for(const o of[-.45,.45])poutre(p(u+o,c*B*.9,d+1.15),p(u+o,c*v,sol+.95),.04,BLANC);
}
