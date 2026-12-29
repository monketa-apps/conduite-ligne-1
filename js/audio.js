/* sons fabriqués par le navigateur */
import {gameState} from "./state.js";
import {$} from "./outils.js";
import {tang,cap} from "./city-trace.js";
import {E} from "./tram-conduite.js";

/* ---------- sons fabriqués par le navigateur (aucun enregistrement) ---------- */
export const son=(()=>{
  const AC=window.AudioContext||window.webkitAudioContext;
  let a=null,sortie,mesure,moteur,sifflet,roule,courbe,coupe=false,avant=null,etaitArret=true,bips=0;
  try{coupe=localStorage.getItem("tram-son")==="0";}catch(e){}
  const borne=(v,m=0,M=1)=>Math.max(m,Math.min(M,v));
  function gain(v,vers){const g=a.createGain();g.gain.value=v;g.connect(vers||sortie);return g;}
  function filtre(type,f,q,vers){const n=a.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(vers);return n;}
  function osc(type,f,vers){const o=a.createOscillator();o.type=type;o.frequency.value=f;o.connect(vers);o.start();return o;}
  let bruit;
  function souffle(vers){const n=a.createBufferSource();n.buffer=bruit;n.loop=true;n.connect(vers);n.start();return n;}
  function monter(){
    if(a||!AC)return;
    try{a=new AC();}catch(e){return}
    const comp=a.createDynamicsCompressor();comp.connect(a.destination);
    mesure=a.createAnalyser();mesure.fftSize=2048;mesure.connect(comp);
    const doux=filtre("lowpass",2600,.5,mesure);sortie=a.createGain();sortie.gain.value=coupe?0:.6;sortie.connect(doux);
    bruit=a.createBuffer(1,a.sampleRate*2,a.sampleRate);
    const d=bruit.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    /* moteur : deux voix graves filtrées */
    {const g=gain(0),f=filtre("lowpass",250,.5,g);moteur={g,f,o1:osc("triangle",45,f),o2:osc("sine",68,f)};}
    /* sifflement de l'onduleur, plus fort en traction et au freinage */
    {const g=gain(0);sifflet={g,o1:osc("sine",200,g)};}
    /* roulement */
    {const g=gain(0),f=filtre("lowpass",200,.7,g);souffle(f);roule={g,f};}
    /* crissement en courbe serrée */
    {const g=gain(0),f=filtre("bandpass",1800,12,g);souffle(f);const s=gain(.04,g);courbe={g,f,o:osc("sine",1780,s)};}
  }
  /* note brève : gong, bips */
  function note(f,debut,duree,v,type="sine"){
    const g=a.createGain(),t=a.currentTime+debut;g.connect(sortie);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+duree);
    const o=a.createOscillator();o.type=type;o.frequency.value=f;o.connect(g);o.start(t);o.stop(t+duree+.02);
  }
  function gong(){if(!a||coupe)return;for(const d of[0,.45])for(const[f,v]of[[587,.13],[1174,.03]])note(f,d,1,v);}
  function fermeture(){if(!a||coupe)return;bips++;for(let i=0;i<4;i++)note(880,i*.3,.2,.055);}
  function ouverture(){
    if(!a||coupe)return;note(659,0,.5,.06);note(880,.2,.6,.06);
    const g=a.createGain(),t=a.currentTime;g.connect(sortie);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.02,t+.25);g.gain.exponentialRampToValueAtTime(.001,t+1);
    const f=filtre("bandpass",1500,.6,g),n=a.createBufferSource();n.buffer=bruit;n.connect(f);n.start(t);n.stop(t+1.05);
  }
  /* choc de tôles, de 0 (léger) à 1 ; et deux-tons des pompiers */
  function fracas(force){if(!a||coupe)return;const t=a.currentTime,l=.4+force*1.6,g=a.createGain();g.connect(sortie);g.gain.setValueAtTime(.15+force*.7,t);g.gain.exponentialRampToValueAtTime(.001,t+l);
    const n=a.createBufferSource();n.buffer=bruit;n.connect(filtre("lowpass",300+force*1200,.8,g));n.start(t);n.stop(t+l);
    for(let i=0;i<1+force*5;i++)note(140+Math.random()*700,i*.09,.25+force*.3,.03+force*.05,"square");}
  function sirene(){if(!a||coupe)return;for(let i=0;i<16;i++)note(i%2?488:435,i*.55,.6,.03+.04*Math.min(1,i/10),"triangle");}
  const vers=(p,v,tc=.08)=>p.setTargetAtTime(v,a.currentTime,tc);
  function maj(pause){
    const portes=E.portes;
    if(avant!==null&&a){
      if(portes&&!avant)ouverture();
      if(!portes&&avant&&E.quai>0)fermeture();
    }
    avant=portes;
    if(!a)return;
    if(a.state==="suspended"&&!coupe&&!document.hidden)a.resume();
    vers(sortie.gain,coupe||pause||document.hidden?0:.6,.15);
    /* gong au départ d'une station */
    if(E.v<.05&&E.servi)etaitArret=true;
    else if(etaitArret&&E.v>.4){etaitArret=false;if(E.servi)gong();}
    const v=E.v,acc=borne(Math.abs(E.a)/1.1),marche=borne(v/1.5);
    const f=42+v*4.5;
    vers(moteur.o1.frequency,f);vers(moteur.o2.frequency,f*1.5);vers(moteur.f.frequency,180+v*12);
    vers(moteur.g.gain,.012+marche*(.018+acc*.03),.25);
    const h=170+v*24;                                             // chant de l'onduleur
    vers(sifflet.o1.frequency,h,.15);
    vers(sifflet.g.gain,borne(v/1.5)*acc*.014*(1-borne((v-10)/10)*.7),.3);
    vers(roule.f.frequency,110+v*16,.2);vers(roule.g.gain,borne(v/18)**1.4*.2,.25);
    /* rayon de la courbe sous la rame */
    let r=1e9;
    for(const d of[4,22,40]){const s=Math.max(10,E.s-d);let e=Math.abs(cap(tang(s+7))-cap(tang(s-7)));if(e>Math.PI)e=2*Math.PI-e;r=Math.min(r,14/Math.max(e,1e-4));}
    const serre=borne((190-r)/90)*borne((v-1.5)/3.5);
    vers(courbe.g.gain,serre*(.55+.45*Math.sin(a.currentTime*9)*Math.sin(a.currentTime*3.3))*.12,.3);
    vers(courbe.f.frequency,1700+v*25,.3);vers(courbe.o.frequency,1680+v*25,.3);
  }
  document.addEventListener("visibilitychange",()=>{if(!a)return;if(document.hidden)a.suspend();else if(!coupe)a.resume();});
  function bouton(){$("son").textContent=coupe?"Remettre le son":"Couper le son";}
  function basculer(){coupe=!coupe;try{localStorage.setItem("tram-son",coupe?"0":"1");}catch(e){}monter();if(a&&!coupe)a.resume();bouton();}
  const reveil=()=>{monter();if(a&&a.state==="suspended")a.resume();};
  for(const ev of["pointerdown","keydown","touchend"])addEventListener(ev,reveil,{passive:true});
  $("son").onclick=basculer;bouton();
  return{maj,gong,fracas,sirene,etat:()=>({pret:!!a,etat:a&&a.state,coupe,bips}),
    niveau(){if(!a)return 0;const d=new Float32Array(mesure.fftSize);mesure.getFloatTimeDomainData(d);let s=0,m=0;for(const x of d){s+=x*x;m=Math.max(m,Math.abs(x));}return[Math.sqrt(s/d.length),m];}};
})();gameState.son=son;
