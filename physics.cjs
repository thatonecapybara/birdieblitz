const THREE=require('./three.cjs');
const $=id=>document.getElementById(id),G=10.7,SL=5,PI=Math.PI;
let AC,MG,WG,musicOn=false;
function au(){if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();MG.gain.value=SV.mute?0:.4;MG.connect(AC.destination);
 const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;AC.nb=b;
 const s=AC.createBufferSource();s.buffer=b;s.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=500;WG=AC.createGain();WG.gain.value=0;s.connect(f);f.connect(WG);WG.connect(MG);s.start();startMusic()}
 if(AC.state=='suspended')AC.resume()}
function tone(f,d,t='square',v=.12,sl=0,dl=0){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+dl;o.type=t;o.frequency.setValueAtTime(f,n);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+sl),n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g);g.connect(MG);o.start(n);o.stop(n+d+.02)}
function noise(d,v,f,t='lowpass'){if(!AC)return;const s=AC.createBufferSource(),g=AC.createGain(),fl=AC.createBiquadFilter();s.buffer=AC.nb;fl.type=t;fl.frequency.value=f;g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);s.connect(fl);fl.connect(g);g.connect(MG);s.start();s.stop(AC.currentTime+d)}
const SFX={click:()=>tone(660,.05,'square',.08),tick:()=>tone(300+Math.random()*50,.03,'square',.03),hit:()=>{noise(.1,.6,3500,'highpass');tone(200,.12,'triangle',.3,-120)},land:()=>noise(.15,.3,600),thunk:()=>{noise(.1,.4,400);tone(120,.1,'triangle',.3)},
 splash:()=>{noise(.6,.4,1500,'bandpass');tone(400,.4,'sine',.1,-300)},cup:()=>{tone(200,.15,'triangle',.3,-80);noise(.1,.3,800)},cheer:()=>noise(1.6,.28,1600,'bandpass'),groan:()=>{tone(260,.6,'sawtooth',.1,-150);noise(.8,.12,500)},
 jingle:()=>[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,.16,'square',.1,0,i*.1)),sad:()=>[400,330,260].forEach((f,i)=>tone(f,.25,'triangle',.15,0,i*.2))};
let mi=0;function startMusic(){const bass=[65,65,87,98],arp=[[262,330,392,523],[262,330,392,523],[349,440,523,698],[392,494,587,784]];
 setInterval(()=>{if(!musicOn||!AC)return;const b=(mi>>4)%4,s=mi%16;if(s%4==0)tone(bass[b],.22,'triangle',.12);tone(arp[b][s%4],.1,'square',.025);if(s%8==4)noise(.05,.08,6000,'highpass');mi++},150)}
function mk(s){return()=>(s=s*16807%2147483647)/2147483647}
const gy=z=>{const h=S.h;if(!h)return 0;const dd=-z,d=Math.max(0,Math.min(h.L+10,dd))/h.L;return h.e1*d+h.e2*Math.sin(PI*d)+(h.mound?Math.min(30,Math.pow(Math.max(0,dd-h.L-30),1.6)*.03):0)},gs=z=>(gy(z+1)-gy(z-1))/2,sg=v=>(v>0?'+':'')+v;
function wtex(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='#2f8fd0';x.fillRect(0,0,128,128);for(let i=0;i<70;i++){x.strokeStyle='rgba(255,255,255,'+(.08+Math.random()*.2)+')';x.lineWidth=1.5;const a=Math.random()*128,b=Math.random()*128;x.beginPath();x.moveTo(a,b);x.lineTo(a+6+Math.random()*12,b);x.stroke()}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function dimple(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#f4f4f8';x.fillRect(0,0,64,64);x.fillStyle='#b0b0c4';for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.beginPath();x.arc(4+i*8+(j%2)*4,4+j*8,1.9,0,7);x.fill()}return new THREE.CanvasTexture(c)}
const PARS=[4,4,3,5,4,4,3,4,5,4,3,5,4,4,3,4,4,5];
const COURSES=[{name:'CLASSIC COUNTRY CLUB',seed:7,sky:0x6ec6ff,fog:0xcfe8ff,rough:0x39963b,fair:0x70ba3c,holes:PARS.map((p,i)=>makeHole(i,p,7))}];
const CLUBS=[{n:'DRIVER',v:67.4,a:.3},{n:'3 WOOD',v:59.8,a:.34},{n:'5 IRON',v:49.3,a:.44},{n:'7 IRON',v:43,a:.5},{n:'9 IRON',v:37.1,a:.6},{n:'P WEDGE',v:32.4,a:.66},{n:'L WEDGE',v:25.4,a:.75},{n:'PUTTER',v:24,a:0}];
const carry=c=>c.a?c.v*c.v*Math.sin(2*c.a)/G:c.v/1.5;
const PT={},SPINS=['TOP','NONE','BACK'];
function makeHole(i,par,seed,off){const r=mk(seed*97+i*31+13),U=(a,b)=>a+r()*(b-a),Sg=()=>r()<.5?-1:1,ty=['str','dl','isl','dr','rr','elv','elv','spl','can','dn','carry','dr','dl','str','carry','dl','can','rr'][(i+(off||0))%18],sg=Sg(),th=['open','forest','lake','mount','forest','open','mount','forest','mount','forest','lake','coast','tight','open','lake','mount','tight','coast'][(i+(off||0))%18],sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 const L=par==3?U(165,215):par==4?U(420,490):U(570,660),turn=ty=='dl'||ty=='dr'||ty=='rr',bend=(ty=='dl'?-1:ty=='dr'?1:ty=='rr'?(i==4?-1:1):sg)*(turn?U(55,85):ty=='spl'?U(6,14):par==3?U(0,8):U(0,16));
 const h={i,par,L,ty,gr:par==3?15:17,water:[],sand:[],trees:[],rocks:[],lakes:[],alts:[],slope:{x:U(-.07,.07),z:U(-.07,.07)},wind:{s:U(0,14),a:U(0,6.28)}};
 h.cx=d=>bend*sm((d-L*.33)/(L*.34));
 h.fw=d=>ty=='isl'?(d<L-40?20:0):(ty=='can'&&d>L*.2&&d<L*.82)?16:d<40?20:par==3?21:(ty=='spl'&&d>L*.26&&d<L*.68)?17:27-(d>L-30?5:0);
 const k3=par==3?(ty=='elv'?.6:.3):1;h.e1=(ty=='elv'?U(14,20):ty=='dn'?-U(18,24):U(-7,7))*k3;h.e2=(ty=='elv'?U(-4,0):ty=='dn'?U(2,5):U(-2,5))*k3;h.pin={x:h.cx(L),z:-L};
 const W=(x,d,ra,rb)=>{const pts=[],ph=[U(0,6.28),U(0,6.28),U(0,6.28)];for(let k=0;k<32;k++){const a=k/32*6.283,f=1+.26*Math.sin(2*a+ph[0])+.17*Math.sin(3*a+ph[1])+.1*Math.sin(5*a+ph[2]);pts.push([x+ra*f*Math.cos(a),-(d+rb*f*Math.sin(a))])}const ko=ty=='isl'?h.gr+4:h.gr+14;for(const p of pts){const dx=p[0]-h.pin.x,dz=p[1]-h.pin.z,dd=Math.hypot(dx,dz);if(dd<ko){const k=ko/(dd||1);p[0]=h.pin.x+dx*k;p[1]=h.pin.z+dz*k}}if(ty!='carry'&&ty!='isl')for(const p of pts){const dm=-p[1],cd=Math.max(0,Math.min(h.L,dm)),w=h.fw(cd)+8;if(dm>-20&&dm<h.L+20&&Math.abs(p[0]-h.cx(cd))<w)p[0]=h.cx(cd)+(p[0]>=h.cx(cd)?1:-1)*w}h.water.push({x,z:-d,r:Math.max(ra,rb)*1.8,p:pts})},B=(x,d,rd)=>h.sand.push({x,z:-d,r:rd},{x:x+rd*.9,z:-d-rd*.5,r:rd*.7}),bd=(d,o,rd)=>B(h.cx(d)+o,d,rd),bs=Math.sign(bend)||sg;
 if(ty=='isl'){W(h.pin.x,L,h.gr+20,h.gr+20)}
 else if(ty=='carry'){const d=L*.5;W(h.cx(d),d,U(62,72),U(26,32))}
 else if(ty=='rr')W(h.cx(L*.5)+bs*(h.fw(L*.5)+49),L*.5,30,U(62,72));
 else if(ty!='can'&&ty!='spl')W(h.cx(L*.68)-bs*(h.fw(L*.68)+46),L*.68,U(22,28),U(55,70));
 h.th=th;const bk=Math.floor(U(0,4));h.mound=bk!=0;if(bk==0)W(h.pin.x+U(-12,12),L+U(64,76),U(32,40),U(17,23));if(th=='coast'||(th=='lake'&&ty!='isl'&&ty!='carry'))W(h.cx(L*.5)+sg*(th=='coast'?150:120),L*.5,th=='coast'?85:50,Math.min(L*.5,110));
 if(ty=='spl')h.alts.push({c:d=>h.cx(d)-sg*34*Math.sin(PI*Math.max(0,Math.min(1,(d-L*.26)/(L*.42)))),w:13,d1:L*.26,d2:L*.68});
 if(par>3&&ty!='can'){bd(235,-(h.fw(235)+3),6);bd(245,h.fw(245)+4,6);bd(L-80,-(h.fw(L-80)+3),5);bd(L-70,h.fw(L-70)+3,5)}
 if(ty!='isl'){B(h.pin.x-h.gr-9,L-10,6);B(h.pin.x+h.gr+9,L-12,6)}
 const ok=(x,d)=>Math.abs(x-h.cx(d))>h.fw(d)+11&&!h.alts.some(a=>d>a.d1-6&&d<a.d2+6&&Math.abs(x-a.c(d))<a.w+4)&&Math.hypot(x-h.pin.x,-d-h.pin.z)>h.gr+9&&!h.water.some(o=>inW(o,x,-d,3))&&!h.sand.some(o=>Math.hypot(o.x-x,o.z+d)<o.r+2);
 const T=(x,d,rad,n)=>{for(let k=0;k<n;k++){const a=U(0,6.28),rr=rad*Math.sqrt(r()),tx=x+Math.cos(a)*rr,td=d+Math.sin(a)*rr;if(ok(tx,td))h.trees.push({x:tx,z:-td,s:U(.9,1.45)})}};
 for(let d=-30;d<=L+70;d+=26)[-1,1].forEach(s=>{const c=h.cx(Math.max(0,Math.min(L,d))),w=h.fw(Math.max(0,Math.min(L,d)));T(c+s*(w+(th=='tight'?14:24)+U(0,14)),d,11,th=='open'?2:(th=='forest'||th=='tight')?8:5);T(c+s*(75+U(0,30)),d,16,th=='open'?3:th=='forest'?9:5)});
 T(h.pin.x,L+40,bk==2?30:bk==1?14:bk==3?12:5,bk==2?60:bk==1?18:bk==3?10:0);T(h.pin.x-28,L+8,10,8);T(h.pin.x+28,L+8,10,8);T(0,-22,14,12);T(-26,-4,9,7);T(26,-4,9,7);
 if(turn){const d=L*.5;T(h.cx(d)+bs*(h.fw(d)+24),d,14,18);T(h.cx(d)-bs*(h.fw(d)+22),d+14,10,10)}
 if(ty=='spl')T(h.cx(L*.47)-sg*17,L*.47,8,12);
 if(ty=='can')for(let d=L*.2;d<L*.84;d+=13)[-1,1].forEach(s=>{const c=h.cx(d);h.rocks.push({x:c+s*(h.fw(d)+9+U(0,3)),z:-d,r:U(6,10),h:1.5},{x:c+s*(h.fw(d)+22),z:-d-6,r:U(11,16),h:1.9})});
 if(bk==1)for(let k=0;k<10;k++)h.rocks.push({x:h.pin.x+U(-45,45),z:-(L+U(34,62)),r:U(4,9),h:1.5});
 h.water.forEach(w=>w.p.forEach((p,k)=>{if(k%6==0)h.rocks.push({x:p[0],z:p[1],r:U(.8,2),h:.8})}));
 return h}
function inW(o,x,z,m){m=m||0;if(Math.hypot(o.x-x,o.z-z)>o.r+m)return false;const p=o.p;let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>z)!=(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c}if(c)return true;if(m)for(const q of p)if(Math.hypot(q[0]-x,q[1]-z)<m)return true;return false}
function surf(x,z){const h=S.h,d=-z,dp=Math.hypot(x-h.pin.x,z-h.pin.z);if(dp<h.gr+3.5)return dp<h.gr?'green':'fair';
 if(h.water.some(o=>inW(o,x,z)))return'water';if(h.sand.some(o=>Math.hypot(o.x-x,o.z-z)<o.r))return'sand';
 if(d>-8&&d<h.L+6&&(Math.abs(x-h.cx(d))<h.fw(d)||h.alts.some(a=>d>a.d1&&d<a.d2&&Math.abs(x-a.c(d))<a.w)))return'fair';return'rough'}
COURSES.push({name:'DESERT CANYON',sky:0x7fc8f0,fog:0xf0dcb8,rough:0xb8964e,fair:0x9ccb52,tint:0xe0c070,wc:0x4aa0c8,holes:PARS.map((_,i)=>makeHole(i,PARS[(i+5)%18],11,5))},{name:'TROPICAL ISLAND',sky:0x40c8f0,fog:0xc8f4ff,rough:0x2aa050,fair:0x6ee060,tint:0xb0ffd0,wc:0x30e0d8,holes:PARS.map((_,i)=>makeHole(i,PARS[(i+9)%18],23,9))},{name:'MOUNTAIN RESORT',sky:0x74b0e8,fog:0xdce8ff,rough:0x2d6a3c,fair:0x56a84c,tint:0x90c8a0,wc:0x3a86c8,holes:PARS.map((_,i)=>makeHole(i,PARS[(i+13)%18],37,13))});
const ZT={A1:[8.5,-.03,0,'SLICE'],A2:[3.2,-.01,0,'FADE'],A3:[0,0,.09,'PUSH'],B1:[-3.2,.01,0,'DRAW'],B2:[0,0,0,'STRAIGHT'],B3:[3.2,-.01,0,'FADE'],C1:[0,0,-.09,'PULL'],C2:[-3.2,.01,0,'DRAW'],C3:[-8.5,.03,0,'HOOK']};
const oob=p=>{const d=-p.z;return Math.abs(p.x-S.h.cx(Math.max(0,Math.min(S.h.L,d))))>100||d<-40||d>S.h.L+90};
const V=(...a)=>new THREE.Vector3(...a),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),hex=c=>'#'+c.toString(16).padStart(6,'0'),clean=n=>String(n||'').toUpperCase().replace(/[^A-Z0-9 _-]/g,'').trim().slice(0,13)||'GOLFER',pad=i=>String(i).padStart(2,0);
let S={},b={p:V()};
const ground=(x,z)=>gy(z)+(Math.abs(x)<4.5&&z>=-.5&&z<=4.5?.13:({green:.064,fair:.046,rough:.008,sand:.093,water:.13}[surf(x,z)]));
const restPos=(x,z)=>V(x,ground(x,z)+.14,z);
const score=d=>d?sg(d):'E';
// Preserve the original seeded holes, with shaped landing lanes through the hazards.
function plot(h,p,ocean=false){
 let x=p.reduce((s,v)=>s+v[0],0)/p.length,z=p.reduce((s,v)=>s+v[1],0)/p.length;
 h.water.push({x,z,r:Math.max(...p.map(v=>Math.hypot(v[0]-x,v[1]-z)))+1,p,ocean})
}
function pond(h,x,d,w,l){
 let p=[];for(let i=0;i<48;i++){let a=PI*i/24,r=1+.065*Math.sin(3*a)+.06*Math.sin(5*a);p.push([x+w*r*Math.cos(a),-d+l*r*Math.sin(a)])}plot(h,p)
}
function cliff(h,s){
 let p=[];for(let d=-75;d<h.L+165;d+=6){
 let k=clamp(d,0,h.L),w= Math.max(h.fw(k)+5,23)+6+5*Math.sin(.035*d)+3*Math.cos(d*.09);
 if(h.i===0)w=23+6*Math.sin(.04*d)+Math.min(16,Math.abs(d)*.065);
 if(h.alts.length)w+=31;
 p.push([h.cx(k)+s*w,-d])}
 p.push([s*850,-h.L-220],[s*850,130]);plot(h,p,true)
}
for(let [idx,co] of COURSES.entries())for(let h of co.holes){
 let {i,L}=h,r=mk(420+i*7+idx*29),dir=(idx+i)%2?1:-1;
 if(h.i===0||h.ty==='str'&&h.par!==3){
 let strength=idx===0?33:idx===1?39:idx===2?36:40;
 let orig=h.cx;
 h.cx=d=>orig(d)+dir*strength*Math.sin(PI*clamp(d/L))**2;
 h.fw=d=>19+4*Math.cos(.025*d);
 h.sand=[];h.water=[];h.rocks=[];h.trees=[];
 h.wind={s:3+idx,a:dir*1.24};h.e1=1;h.e2=1.1;
 pond(h,-dir*5,255,24,66);pond(h,dir*59,131,26,76);
 pond(h,-dir*40,48,28,44);
 for(let j of [88,174,331,L-16]){let x=h.cx(j)+(j===174?-dir:dir)*23;h.sand.push({x,z:-j,r:7},{x:x+4,z:-j-6,r:5})}
 for(let d=-30;d<L+60;d+=5)for(let s of [-1,1])for(let k=0;k<3;k++)h.trees.push({x:h.cx(d)+s*(32+r()*49),z:-d-r()*6,s:.86+r()*.66});
 for(let j=0;j<5;j++)h.rocks.push({x:dir*(11+j*3),z:-94-j*3,r:3+r()*3,h:1.4+r()*.7});
 h.rocks.push({x:-dir*6,z:-135,r:8,h:2.7});
 h.rocks.push({x:dir*18,z:-26,r:4,h:1.4});
 for(let k=0;k<12;k++){let z=-31-k*6,x=dir*(16+r()*5);h.trees.push({x,z,s:1+r()*.35})}
 h.rocks.push({x:dir*19,z:-33,r:3,h:1.1});
 h.name=['Heron Cove','Copper Cut','Palm Inlet','Eagle Bend'][idx]
 }else if(h.par!==3&&['dl','dr','rr','elv','dn'].includes(h.ty)){
 let s=Math.sign(h.pin.x)||dir;let k=Math.min(252,h.L*.49);
 let x=h.cx(k)-s*23;
 pond(h,x,k,19,46);
 for(let j=0;j<5;j++)h.rocks.push({x:h.cx(120)-s*(5+j*3),z:-120-j*4,r:4+r()*4,h:j===0?2.2:1.1})
 }
 if(idx===2||h.th==='coast'||idx===0&&i%4===0)cliff(h,-dir);
 if(idx===2&&i%3===1)cliff(h,dir);
 if(i===0&&idx===1){for(let j=0;j<15;j++)h.rocks.push({x:-dir*(31+r()*15),z:-10-j*12,r:7+r()*10,h:1.25+r()*.9})}
 // Keep the approach clear. Vary the far bank independently of the fairway.
 const far=mk(771+idx*311+i*17),px=h.pin.x;
 h.mound=false;
 h.bank=['lake','stone','peaks','grove','inlet','stone','grove','peaks','lake'][(i+idx*2)%9];
 if(i===0)h.bank=['lake','stone','inlet','peaks'][idx];
 if(idx===2&&h.bank==='peaks')h.bank='inlet';
 h.trees=h.trees.filter(t=>t.z>-L-17||Math.abs(t.x-px)>54);
 h.rocks=h.rocks.filter(o=>o.z>-L-23||Math.abs(o.x-px)>61);
 h.water=h.water.filter(w=>w.ocean||w.z>-L-31);
 if(h.bank==='lake'||h.bank==='inlet'){
  const bay=h.bank==='inlet',w=bay?132:66;
  pond(h,px+dir*14,L+(bay?108:72),w,bay?72:40);
  for(let j=0;j<10;j++){
   const x=px-dir*(18+far()*36),z=-L-35-far()*18;
   if(!h.water.some(w=>inW(w,x,z)))h.trees.push({x,z,s:.48+far()*.59})
  }
 }else if(h.bank==='stone'){
  for(let j=0;j<3;j++){
   let x=px+dir*[-32,22,41][j],z=-L-43-far()*20;
   for(let k=0;k<8;k++){
    let u=far()*2-1;
    h.rocks.push({x:x+u*18,z:z+far()*11,r:2+(1-Math.abs(u))*9,h:.62+far()*(idx===1?1.95:.82)})
   }
  }
 }else{
  for(let j=0;j<4;j++){
   let x=px+dir*[-51,-24,32,60][j],z=-L-45-far()*34;
   for(let k=0;k<9;k++)h.trees.push({x:x+far()*21-10,z:z+far()*19,s:.4+far()*1.04})
  }
 }
 for(let w of h.water){
 if(w.ocean)continue;
 for(let j=4;j<w.p.length;j+=9){
 let [x,z]=w.p[j];if(Math.hypot(x-h.pin.x,z-h.pin.z)>h.gr+6&&Math.hypot(x,z)>19)h.rocks.push({x,z,r:.65+r()*1.48,h:.58+r()*.75})
 }}
 h.trees=h.trees.filter(t=>!h.water.some(o=>inW(o,t.x,t.z))&&Math.hypot(t.x,t.z)>14&&Math.hypot(t.x-h.pin.x,t.z-h.pin.z)>h.gr+6);
 h.rocks=h.rocks.filter(o=>Math.hypot(o.x-h.pin.x,o.z-h.pin.z)>h.gr+o.r+1&&Math.hypot(o.x,o.z)>o.r+9&&!h.water.some(w=>w.ocean&&inW(w,o.x,o.z)));
}
function simulate(q){
 const h=S.h,c=CLUBS[q.club],z=ZT[q.shape],a=q.th+q.error*.096+(c.a?(z[0]?-Math.sign(z[0])*(Math.abs(z[0])>5?.154:.06):z[2]):0),p=q.power,loft=c.a*(q.mod==='PUNCH'?.56:q.mod==='LOB'?1.45:1);
 let speed=c.v*(q.mod==='PUNCH'?1.15:q.mod==='LOB'?.76:1)*(c.a?Math.pow(p,.75):p)*(Math.abs(q.error)>.88?.68:1);
 const lie=surf(b.p.x,b.p.z);if(c.a)speed*=lie==='sand'?(q.club>=5?.92:.66):lie==='rough'?.93:1;
 let P=b.p.clone(),points=[P.clone()],vel=V(Math.sin(a)*Math.cos(loft),Math.sin(loft),-Math.cos(a)*Math.cos(loft)).multiplyScalar(speed);
 let air=!!c.a,bounce=0,dt=1/100,hit=false,reason='',holed=false,events={},curve=z[0]*1.49*(.55+p*.45)*Math.min(1,4.05/(2*speed*Math.sin(loft)/G||1))**2;
 for(let i=1;i<=1600;i++){
 if(air){
 vel.y-=G*dt;vel.x+=(Math.sin(h.wind.a)*h.wind.s*.16+Math.cos(a)*curve)*dt;vel.z+=(-Math.cos(h.wind.a)*h.wind.s*.16+Math.sin(a)*curve)*dt;
 }
 P.addScaledVector(vel,dt);
 let g=ground(P.x,P.z)+.14;
 if(air&&P.y-g<15&&!hit)for(let t of h.trees){
 if(Math.abs(P.z-t.z)>4||Math.abs(P.x-t.x)>4)continue;
 if(P.y-g<10*t.s&&Math.hypot(P.x-t.x,P.z-t.z)<(P.y-g<2?.65:2.25)*t.s){vel.x*=-.23;vel.z*=-.23;vel.y=Math.min(0,vel.y);curve=0;hit=true;events[i]='thunk';break}}
 for(let o of h.rocks){
 if(Math.abs(P.z-o.z)>o.r+1||P.y-g>o.r*(o.h+.4))continue;
 let dx=P.x-o.x,dz=P.z-o.z,r=Math.hypot(dx,dz)||.001;
 if(r<o.r*.93+.14){let vn=(vel.x*dx+vel.z*dz)/r;if(vn<0){vel.x-=1.5*vn*dx/r;vel.z-=1.5*vn*dz/r;events[i]='thunk'}P.x=o.x+dx/r*(o.r*.93+.16);P.z=o.z+dz/r*(o.r*.93+.16);curve=0}}
 if(!air||P.y<=g&&vel.y<=0){
 let sf=surf(P.x,P.z);P.y=g;
 if(oob(P)||sf==='water'){reason=oob(P)?'Out of bounds':'Splash';break}
 if(air){
 let drag=sf==='sand'?.03:bounce?.54:q.spin===2?.11:q.spin===0?.78:.55;
 vel.x*=drag;vel.z*=drag;vel.y*=-({fair:.34,green:.28,rough:.12,sand:0}[sf]);curve=0;events[i]='land';
 if(vel.y<3.2||++bounce>3){air=false;vel.y=0}
 }
 if(!air){
 let fr={green:1.2,fair:2.8,rough:7.5,sand:18}[sf];
 if(sf==='green'){
 vel.x+=h.slope.x*SL*dt;vel.z+=h.slope.z*SL*dt;
 if(Math.hypot(P.x-h.pin.x,P.z-h.pin.z)<.63&&vel.length()<10){P.set(h.pin.x,g-.12,h.pin.z);holed=true;break}}
 vel.z-=G*gs(P.z)*dt*.42;
 vel.multiplyScalar(Math.max(0,1-fr*dt-1.6*dt/Math.max(.01,vel.length())));
 if(vel.length()<.29)break;
 }}
 points.push(P.clone());
 }
 if(air&&!reason&&points.length>=1600)reason='Out of bounds';
 points.push(P.clone());return {points,holed,reason,hit,events,dist:Math.hypot(b.p.x-P.x,b.p.z-P.z),end:reason?b.p.clone():P}
}

exports.courses=COURSES;
exports.hit=function(h,pos,q){
 if(!q||!['','PUNCH','LOB'].includes(q.mod)||!Number.isFinite(q.th)||Math.abs(q.th)>1e5||!Number.isInteger(q.club)||!CLUBS[q.club]||![0,1,2].includes(q.spin)||typeof q.shape!=='string'||!Object.hasOwn(ZT,q.shape)||!Number.isFinite(q.power)||q.power<.014||q.power>1||!Number.isFinite(q.error)||Math.abs(q.error)>1)throw Error('Invalid shot');

 S.h=h;b.p=pos?V(...pos):restPos(0,0);return simulate(q)
}
