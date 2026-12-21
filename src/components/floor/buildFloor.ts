// @ts-nocheck
// Procedural 3D model of the Ash Rasoi floors (Ground, First, Second).
// Ported from the design renders so the live map matches the Figma design.
// Geometry is plain three.js; it is merged per material by FloorMap3D for speed.
import * as T from 'three';
import { RoundedBoxGeometry as RB } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type FloorBuild = {
  group: T.Group;
  /** Label anchor (world space, above the table) per table number */
  anchors: Record<number, [number, number, number]>;
  /** Table footprint: x, z, rotation, seats, booth flag */
  tables: Record<number, [number, number, number, number, number]>;
  zones: [string, number, number, number][];
  lamps: [number, number, number, number][];
};

/** Builds one floor. `isBusy(n)` decides whether guests sit at table n. */
export function buildFloor(FL: 0 | 1 | 2, isBusy: (n: number) => boolean): FloorBuild {
  const S = new T.Group();
  const NT = true, EMPTY = false;
  const busy = (n) => isBusy(n);
  const LAMPS = [];
const mats={};const NM=NT?{'#F1EFEE':'#B27A60','#E3E0DF':'#8E5B47','#E4E2E3':'#4A1015','#E6D8CA':'#E9D3BC','#D9B48C':'#B98355','#D2AB81':'#A97548'}:{};const M=c=>{c=NM[c]||c;return _M(c)};const _M=c=>mats[c]||(mats[c]=new T.MeshLambertMaterial({color:c}));
const add=(g,c,x,y,z,p=S,ry=0)=>{const m=new T.Mesh(g,M(c));m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;p.add(m);return m};
const bx=(w,h,d,c,x,y,z,p=S,r=.04,ry=0)=>add(new RB(w,h,d,3,Math.min(r,w/2.01,h/2.01,d/2.01)),c,x,y+h/2,z,p,ry);
const cy=(r1,r2,h,c,x,y,z,p=S,n=32)=>add(new T.CylinderGeometry(r1,r2,h,n),c,x,y+h/2,z,p);
const sp=(r,c,x,y,z,p=S)=>add(new T.SphereGeometry(r,24,18),c,x,y,z,p);
const cap=(r,l,c,x,y,z,p=S)=>add(new T.CapsuleGeometry(r,l,6,16),c,x,y,z,p);
let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647,pick=a=>a[Math.floor(R()*a.length)];
const WALL=NT?'#A34A40':'#FFFFFF',CAPC=NT?'#D98A5E':'#ECE9E7',WOOD='#C99A6B',WOOD2='#A87748',TOP='#F3E7DA',CH='#E6D8CA',RED='#B82118',MAR='#5E1219',STEEL='#D3D6DA',DARK='#3A3A3E';
const TC={},TL=[],ZN=[];
const wall=(x1,z1,x2,z2,h=1.5,t=.26)=>{const L=Math.hypot(x2-x1,z2-z1),g=new T.Group();g.position.set((x1+x2)/2,0,(z1+z2)/2);g.rotation.y=-Math.atan2(z2-z1,x2-x1);S.add(g);bx(L+t,h,t,WALL,0,0,0,g,.03);bx(L+t+.04,.06,t+.04,CAPC,0,h,0,g,.02)};
const plant=(x,z,k=1)=>{const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(k);S.add(g);cy(.3,.22,.5,'#FFFFFF',0,0,0,g);cy(.27,.27,.04,'#5A4334',0,.48,0,g);for(let i=0;i<26;i++){const a=i*2.4,l=.55+R()*.45,m=new T.Mesh(new T.SphereGeometry(.12,10,8),M(pick(['#4E8B4A','#5F9E57','#3F7A43'])));m.scale.set(.55,.16,l*2.6);const tl=.35+R()*.75;m.position.set(Math.sin(a)*l*.45*Math.cos(tl),.62+Math.sin(tl)*l*.75,Math.cos(a)*l*.45*Math.cos(tl));m.rotation.set(-tl,a,0,'YXZ');m.castShadow=m.receiveShadow=true;g.add(m)}};
// ---- furniture
const person=(g,x,z,ry,o={})=>{const p=new T.Group();p.position.set(x,0,z);p.rotation.y=ry;g.add(p);const sh=o.sh||pick(['#F2F2F4','#9C2A22','#34495E','#6C7A89','#D8C3A5','#7B8F7A','#B9B9C2','#4A4A52','#E2A58B']),sk=pick(['#D9A27E','#C68D68','#E3B592','#B57C58']),hr=pick(['#2B211C','#3B2A20','#1F1B1A','#5B3A26']),y=o.stand?.92:.5;
if(o.stand){cap(.1,.62,'#2F2F35',-.12,.42,0,p);cap(.1,.62,'#2F2F35',.12,.42,0,p)}else{for(const k of[-.12,.12]){const l=cap(.09,.34,'#3B4252',k,y+.06,.24,p);l.rotation.x=Math.PI/2;cap(.075,.32,'#3B4252',k,.26,.46,p)}}
const b=cap(.2,.36,sh,0,y+.4,0,p);b.scale.set(1.12,1,.82);if(o.stand)bx(.4,.62,.06,RED,0,.62,.17,p,.03);cy(.07,.07,.12,sk,0,y+.72,0,p);const h=sp(.19,sk,0,y+.98,.01,p);h.scale.set(.92,1.08,1);const ha=sp(.205,hr,0,y+1.03,-.04,p);ha.scale.set(.96,1,.95);if(!o.stand&&R()>.5){const t=sp(.17,hr,0,y+.82,-.11,p);t.scale.set(1.05,1.35,.6)}
for(const k of[-1,1]){const a=cap(.065,.3,sh,k*.25,y+.44,.1,p);a.rotation.x=-.6;a.rotation.z=k*.1;const f=cap(.055,.24,sk,k*.2,y+.36,.33,p);f.rotation.x=o.stand?-1.5:-1.25}if(o.tray){cy(.34,.32,.04,DARK,0,y+.4,.56,p);cy(.14,.1,.05,'#fff',-.1,y+.44,.5,p);sp(.08,'#D98B3A',-.1,y+.5,.5,p);cy(.05,.045,.16,'#F0C08A',.14,y+.44,.6,p)}};
const chair=(g,x,z,ry)=>{const c=new T.Group();c.position.set(x,0,z);c.rotation.y=ry;g.add(c);for(const[a,b]of[[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]])cy(.025,.018,.42,WOOD2,a,0,b,c,10);bx(.52,.12,.5,CH,0,.4,0,c,.06);const g2=new T.CylinderGeometry(.3,.28,.46,24,1,true,Math.PI*.62,Math.PI*.76);const m=new T.Mesh(g2,new T.MeshLambertMaterial({color:CH,side:2}));m.position.set(0,.7,.06);m.castShadow=m.receiveShadow=true;c.add(m);const m2=m.clone();m2.scale.set(1.1,1,1.1);c.add(m2);const r=new T.Mesh(new T.TorusGeometry(.315,.03,8,24,Math.PI*.76),M('#EFE4D8'));r.rotation.x=Math.PI/2;r.rotation.z=-Math.PI*.88+Math.PI*0;r.position.set(0,.93,.06);r.castShadow=true;r.rotation.z=Math.PI*1.12;c.add(r)};
const food=(g,x,z,y=.78)=>{cy(.2,.14,.035,'#FFFFFF',x,y,z,g);const k=R();if(k<.45){cy(.13,.11,.05,pick(['#C8502E','#B5532B','#D9822B']),x,y+.03,z,g);for(let i=0;i<5;i++)sp(.035,pick(['#E9B44C','#6FA04A','#8E2A1A']),x+(R()-.5)*.16,y+.09,z+(R()-.5)*.16,g)}else if(k<.75){const m=sp(.12,'#EBC37A',x,y+.05,z,g);m.scale.y=.5;sp(.03,'#6FA04A',x+.04,y+.11,z,g)}else{bx(.18,.07,.12,'#A4522A',x,y+.03,z,g,.03);bx(.06,.04,.12,'#6FA04A',x+.1,y+.03,z,g,.02)}};
const glass=(g,x,z)=>{cy(.045,.035,.15,pick(['#F3D08C','#D7ECF0','#E88F6A']),x,.78,z,g,16)};
const LB={};
const table=(n,x,z,seats,busy,ry=0,booth)=>{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;S.add(g);LB[n]=[x,1.62,z];TC[n]=[x,z,ry,seats,booth?1:0];TL.push([x,z]);busy=busy&&!EMPTY;
const side=seats==2?0:seats==4?1:seats==6?2:3,L=seats==2?.95:seats==4?1.15:seats==6?1.9:2.75;
if(booth){bx(1.9,.08,1.05,TOP,0,.7,0,g,.04);cy(.08,.08,.7,DARK,0,0,0,g);cy(.35,.38,.05,DARK,0,0,0,g);for(const k of[-1,1]){bx(2,.46,.62,RED,0,0,k*1.02,g,.1);bx(2,1.02,.22,RED,0,0,k*1.38,g,.1);}if(busy){for(const k of[-1,1])for(let i=0;i<seats/2;i++){const px=(i-(seats/2-1)/2)*.72;person(g,px,k*.95,k>0?Math.PI:0);food(g,px,k*.3)}glass(g,.35,0);glass(g,-.4,.05)}return}
if(side<2&&n%2){cy(L/2+.06,L/2+.06,.07,TOP,0,.71,0,g,48)}else bx(L,.08,seats==2?.85:1.1,TOP,0,.7,0,g,.06);cy(.07,.07,.7,WOOD2,0,0,0,g);if(L>1.5){cy(.07,.07,.7,WOOD2,-L*.3,0,0,g);cy(.07,.07,.7,WOOD2,L*.3,0,0,g)}else cy(.3,.33,.05,WOOD2,0,0,0,g);
const ss=[];if(seats==2)ss.push([-.78,0,Math.PI/2],[.78,0,-Math.PI/2]);else if(seats==4)ss.push([0,-.9,0],[0,.9,Math.PI],[-.92,0,Math.PI/2],[.92,0,-Math.PI/2]);else{const m=seats==6?2:3;for(let i=0;i<m;i++){const px=(i-(m-1)/2)*.85;ss.push([px,-.88,0],[px,.88,Math.PI])}ss.push([-L/2-.36,0,Math.PI/2],[L/2+.36,0,-Math.PI/2])}
ss.forEach(([a,b,r],i)=>{chair(g,a,b,r);if(busy&&(i<2||R()>.22)){person(g,a+Math.sin(r)*.02,b+Math.cos(r)*.02,r);food(g,a*.48,b*.42)}});if(busy){glass(g,.16,.06);glass(g,-.14,-.1)}else{cy(.06,.05,.14,'#FFFFFF',0,.78,0,g);sp(.08,'#5F9E57',0,.98,0,g);sp(.045,RED,.04,1.04,.03,g)}};

if(FL==0){
// ---- floors
bx(28,.3,18,'#E4E2E3',0,-.32,0,S,.05);bx(17.2,.04,17.4,'#F1EFEE',-5.1,-.02,0,S,.01); // hall
for(let i=0;i<18;i++)bx(.3,.05,17.4,i%2?'#D9B48C':'#D2AB81',8.72+i*.302,-.02,0,S,.01); // terrace deck
for(let x=-13.4;x<3.4;x+=1.4)bx(.02,.045,17.2,'#E3E0DF',x,-.02,0,S,.005);for(let z=-8.4;z<8.6;z+=1.4)bx(17.1,.045,.02,'#E3E0DF',-5.1,-.02,z,S,.005);
bx(5.2,.045,17.4,'#F1EFEE',6,-.02,0,S,.01);
// ---- walls

wall(-13.7,-8.6,8.5,-8.6,2);wall(-13.7,-8.6,-13.7,8.6,1.6);wall(-13.7,8.6,-11.6,8.6,.7);wall(-8.2,8.6,8.5,8.6,.7);wall(-5.4,-8.6,-5.4,-4.6,1.6);wall(-13.7,-2.2,-7.6,-2.2,1.2);
wall(8.5,-8.6,8.5,-4.4,1.6);wall(8.5,-1.6,8.5,3,1);wall(8.5,5.6,8.5,8.6,1);
// terrace rail with planters
for(let z=-8.4;z<=8.5;z+=1.05)bx(.08,.8,.08,WOOD2,13.9,0,z,S,.02);bx(.14,.08,17.2,WOOD,13.9,.8,0,S,.03);for(let x=8.9;x<14;x+=1)bx(.08,.8,.08,WOOD2,x,0,-8.5,S,.02);bx(5.2,.08,.14,WOOD,11.3,.8,-8.5,S,.03);

const ST=[2,4,4,6,4,4,4,2,6,4,8,4,4,6,2,4,4,8,4,4],FREE=[2,6,11,15,18,20];
const X=[-3.6,-.2,3.2,6.5],Zs=[-1.9,1.9,6];
for(let i=0;i<12;i++)table(i+1,X[i%4]+(i==10?.15:0)+(i==8?-.35:0),Zs[i>>2]+(i%2?.25:-.1),ST[i],busy(i+1));
// family booths
[[13,-3.6],[14,-.4],[15,2.8],[16,6.1]].forEach(([n,x])=>table(n,x,-6.35,ST[n-1],busy(n),0,1));for(const x of[-2,1.2,4.45])wall(x,-8.4,x,-4.75,1.15,.16);
[[17,11.2,-6],[18,11.2,-1.7],[19,11.2,2.5],[20,11.2,6.4]].forEach(([n,x,z])=>table(n,x,z,ST[n-1],busy(n),n==18?Math.PI/2:0));
// ---- kitchen
const cnt=(x,z,w,d,c='#FFFFFF')=>{bx(w,.85,d,c,x,0,z,S,.03);bx(w+.06,.07,d+.06,STEEL,x,.85,z,S,.02)};
cnt(-9.6,-8,7.6,.8);cnt(-13.1,-5.4,.8,4.4);cnt(-9.6,-5.3,3.6,1.1);cnt(-6.1,-2.75,0,0);
for(let i=0;i<3;i++){const x=-11.6+i*1.3;bx(1.1,.06,.62,DARK,x,.92,-8,S,.02);for(const k of[-.26,.26]){cy(.19,.19,.03,'#1F1F22',x+k,.98,-8)}if(i!=1){cy(.23,.18,.12,'#2A2A2E',x+.26,1,-8);cy(.19,.19,.02,'#C8502E',x+.26,1.1,-8)}else cy(.2,.2,.3,STEEL,x-.26,1,-8)}
bx(4.2,.5,.7,STEEL,-10.3,1.75,-8.25,S,.06);bx(1.5,1.9,.9,STEEL,-7,0,-7.95,S,.05);bx(.04,1.5,.05,'#8E9298',-7,.2,-7.46);
for(let i=0;i<4;i++)food(S,-10.9+i*.85,-5.3,.94);bx(.7,.05,.5,WOOD,-13.1,.94,-6.4,S,.02);for(let i=0;i<4;i++)sp(.09,pick(['#D2382B','#6FA04A','#E9B44C']),-13.2+R()*.3,1.04,-5.6+i*.18);cy(.2,.17,.1,STEEL,-13.1,.94,-4.3);
person(S,-10.6,-6.9,Math.PI,{stand:1,sh:'#FFFFFF'});person(S,-12.1,-5.2,-Math.PI/2,{stand:1,sh:'#FFFFFF'});person(S,-8.6,-6.5,0,{stand:1,sh:'#FFFFFF'});
for(const[x,z]of[[-10.6,-6.9],[-12.1,-5.2],[-8.6,-6.5]]){cy(.19,.17,.26,'#FFFFFF',x,2,z);sp(.21,'#FFFFFF',x,2.28,z).scale.y=.6}
// pass counter
bx(1.9,1,.5,MAR,-6.5,0,-2.2,S,.04);bx(2,.07,.62,WOOD,-6.5,1,-2.2,S,.02);food(S,-6.9,-2.2,1.07);food(S,-6.2,-2.2,1.07);
// ---- front desk and waiting sofa
bx(2.6,1.05,.6,MAR,-10.6,0,2.9,S,.06);bx(2.75,.08,.75,WOOD,-10.6,1.05,2.9,S,.03);bx(.6,.4,.05,DARK,-10.9,1.15,2.95,S,.02);bx(.4,.03,.28,'#FFFFFF',-10,1.13,2.9,S,.01);person(S,-10.6,2,0,{stand:1,sh:'#FFFFFF'});
bx(.75,.44,3,RED,-13,0,5.4,S,.1);bx(.24,.95,3,RED,-13.38,0,5.4,S,.1);cy(.42,.42,.05,TOP,-11.7,.42,5.4);cy(.05,.05,.42,WOOD2,-11.7,0,5.4);
if(!EMPTY){person(S,-5.6,3.9,Math.PI*.35,{stand:1,sh:'#2F2F35',tray:1});person(S,4.9,4,-Math.PI*.6,{stand:1,sh:'#2F2F35',tray:1});person(S,-9.9,5.1,Math.PI*1.05,{stand:1,sh:'#D8C3A5'});person(S,-10.7,5.3,Math.PI*.95,{stand:1,sh:'#6C7A89'})}
bx(3,.03,1.6,MAR,-9.9,.02,7.4,S,.01); // mat
[[-13,7.9],[-13,-.9],[-6,8,.9],[8,7.9,.9],[13.2,-7.8],[13.2,7.9],[9.2,.4,.9],[13.2,.5,.8],[7.9,-3.6,.85],[-5.2,-3.9,.8]].forEach(a=>plant(...a));


ZN.push(['Open kitchen',-9.6,1.4,-4.6],['Entrance',-10,0,8.6],['Family booths',1.2,1.4,-8.6],['Terrace',11.2,.9,-8.6],['Main hall',1.5,0,8.6]);
}
const tiles=()=>{bx(28,.3,18,'#E4E2E3',0,-.32,0,S,.05);bx(22.2,.04,17.4,'#F1EFEE',-2.6,-.02,0,S,.01);for(let x=-13.4;x<8.4;x+=1.4)bx(.02,.045,17.2,'#E3E0DF',x,-.02,0,S,.005);for(let z=-8.4;z<8.6;z+=1.4)bx(22.1,.045,.02,'#E3E0DF',-2.6,-.02,z,S,.005)};
if(FL==1){
 tiles();bx(5.4,.05,17.4,'#8E5B47',11.3,-.02,0,S,.01);
 wall(-13.7,-8.6,14,-8.6,2);wall(-13.7,-8.6,-13.7,8.6,1.6);wall(14,-8.6,14,8.6,1.1,.18);wall(-13.7,8.6,14,8.6,.7);
 wall(-5.4,-8.6,-5.4,-2,1.6);wall(-5.4,.4,-5.4,1.6,1.6);wall(-13.7,1.6,-5.4,1.6,1.6);wall(8.5,-8.6,8.5,-5.6,1.4);wall(8.5,5.4,8.5,8.6,1.4);
 for(let z=-7.6;z<8;z+=2.2)bx(.06,1.1,1.6,'#D7ECF0',14,0,z,S,.02);
 const ST={21:8,22:8,23:6,24:6,25:6,26:6,27:4,28:6,29:8,30:4,31:4,32:6,33:4,34:4,35:4,36:4},FREE=[23,27,29,30,35];
 table(21,-9.6,-5.7,8,busy(21));table(22,-9.6,-1.8,8,busy(22));
 bx(.7,.9,5,'#5E1219',-13.1,0,-3.8,S,.04);bx(.8,.06,5.1,'#C99A6B',-13.1,.9,-3.8,S,.02);for(let i=0;i<4;i++)food(S,-13.1,-5.6+i*1.2,.97);
 [[23,-3.6],[24,-.4],[25,2.8],[26,6.1]].forEach(([n,x])=>table(n,x,-6.35,ST[n],busy(n),0,1));for(const x of[-2,1.2,4.45])wall(x,-8.4,x,-4.75,1.15,.16);
 [-3.6,-.2,3.2,6.5].forEach((x,i)=>table(27+i,x,-1.5+(i%2?.2:-.1),ST[27+i],busy(27+i)));[-3.6,-.2,3.2,6.5].forEach((x,i)=>table(31+i,x,2.9+(i%2?-.2:.1),ST[31+i],busy(31+i)));
 table(35,11.2,-3.4,4,busy(35));table(36,11.2,1.2,4,busy(36));
 bx(.75,.44,3.2,'#B82118',12.9,0,5.5,S,.1);bx(.24,.95,3.2,'#B82118',13.3,0,5.5,S,.1);bx(.75,.44,2.4,'#B82118',10.4,0,6.8,S,.1,Math.PI/2);cy(.5,.5,.05,'#F3E7DA',11.4,.42,5.4);cy(.05,.05,.42,'#A87748',11.4,0,5.4);
 for(let i=0;i<6;i++)bx(2.6,.12+i*.12,.7,'#C99A6B',-10.6,0,7.9-i*.7,S,.02);
 bx(.12,1,4.4,'#5E1219',-12,0,5.8,S,.03);bx(3.2,1,.6,'#5E1219',1.5,0,7.4,S,.05);bx(3.3,.07,.75,'#C99A6B',1.5,1,7.4,S,.02);for(let i=0;i<4;i++)sp(.13,['#F0C08A','#8E2A1A','#E9B44C','#F3E7DA'][i],.4+i*.7,1.17,7.4);
 if(!EMPTY){person(S,-1.8,.8,Math.PI*.4,{stand:1,sh:'#2F2F35',tray:1});person(S,5,5,-Math.PI*.6,{stand:1,sh:'#2F2F35'});person(S,1.5,6.7,0,{stand:1,sh:'#FFFFFF'})}
 [[-6.2,-7.8,.85],[-13,7.9],[8,-7.9,.9],[8,7.9,.9],[13.2,-7.8],[13.2,3.5,.8],[-4.8,7.9,.9],[-6.1,2.3,.8]].forEach(a=>plant(...a));
 ZN.push(['Private room',-9.6,1.6,-8.6],['Stairs',-10.6,0,8.6],['Family booths',1.2,1.4,-8.6],['Window lounge',11.2,1.1,-8.6],['Dessert counter',1.5,0,8.6]);
}
if(FL==2){
 bx(28,.3,18,'#4A2A22',0,-.32,0,S,.05);for(let i=0;i<92;i++)bx(.3,.05,17.4,i%2?'#D9B48C':'#D2AB81',-13.65+i*.302,-.02,0,S,.01);
 const rail=(x1,z1,x2,z2)=>{const L=Math.hypot(x2-x1,z2-z1),n=Math.round(L/1.05);for(let i=0;i<=n;i++)bx(.08,.85,.08,'#A87748',x1+(x2-x1)*i/n,0,z1+(z2-z1)*i/n,S,.02);const g=new T.Group();g.position.set((x1+x2)/2,0,(z1+z2)/2);g.rotation.y=-Math.atan2(z2-z1,x2-x1);S.add(g);bx(L+.1,.08,.14,'#C99A6B',0,.85,0,g,.03)};
 rail(-13.8,-8.7,14,-8.7);rail(-13.8,-8.7,-13.8,8.7);rail(14,-8.7,14,8.7);rail(-13.8,8.7,14,8.7);
 const ST={37:4,38:4,39:4,40:2,41:4,42:2,43:6,44:4,45:4,46:4,47:4,48:2,49:6,50:4},FREE=[38,40,41,42,46,48];
 bx(.9,1.05,6.4,'#5E1219',-12.6,0,-4.3,S,.05);bx(1.1,.08,6.6,'#C99A6B',-12.6,1.05,-4.3,S,.02);bx(.4,1.9,6.6,'#3A3A3E',-13.5,0,-4.3,S,.04);for(let i=0;i<14;i++)cy(.05,.05,.28,['#E9B44C','#6FA04A','#D7ECF0','#C8502E'][i%4],-13.5,1.92,-7.3+i*.46);
 for(let i=0;i<6;i++){const z=-7+i*1.05;cy(.03,.03,.7,'#3A3A3E',-11.6,0,z,S,8);cy(.22,.22,.08,'#B82118',-11.6,.7,z);if(!EMPTY&&i%2==0)person(S,-11.45,z,-Math.PI/2)}
 if(!EMPTY){person(S,-13,-6,Math.PI/2,{stand:1,sh:'#FFFFFF'});person(S,-13,-2.6,Math.PI/2,{stand:1,sh:'#2F2F35'})}
 table(37,-10.3,2.6,4,busy(37),Math.PI/2,1);table(38,-10.3,6.4,4,busy(38),Math.PI/2,1);
 const X=[-4.6,-1,2.6,6.2],Z=[-6,-2,2.2];let n=39;for(const z of Z)for(let i=0;i<4;i++){table(n,X[i]+(n%2?.2:0),z+(i%2?.25:-.1),ST[n],busy(n));n++}
 cy(1.1,1.2,.45,'#5E4A44',11.3,0,-.2);cy(.8,.8,.08,'#2A2A2E',11.3,.45,-.2);for(let i=0;i<9;i++)sp(.12,['#FF8A3D','#FFC14D','#E0452B'][i%3],11.3+Math.cos(i)*.4,.62,-.2+Math.sin(i)*.4);
 for(const a of[0,1.6,3.2,4.8]){bx(1.3,.45,.8,'#E6D8CA',11.3+Math.cos(a)*2.3,0,-.2+Math.sin(a)*2.3,S,.12,-a+Math.PI/2)}
 [[-13,-8,1.1],[-13,8,1.1],[13.2,-8,1.1],[13.2,8,1.1],[-6.8,8,.9],[1,8,.9],[8.6,8,.9],[-6.8,-8,.9],[8.6,-8,.9],[8.8,2.6,.8],[8.8,-3,.8]].forEach(a=>plant(...a));
 ZN.push(['Bar',-12.6,1.2,-8.7],['Sofa lounge',-10.3,0,8.7],['Open deck',.8,0,8.7],['Fire pit',11.3,.5,-3]);
}
if(NT){const G=new T.MeshBasicMaterial({color:'#FFE2B0'}),lamp=(x,z,k=1,y=2.15)=>{LAMPS.push([x,y-.18,z,k])};
 TL.forEach(([x,z])=>lamp(x,z,FL==2?.8:1,FL==2?1.75:2.15));
 if(FL==0){for(const x of[-11.6,-9.6,-7.8])lamp(x,-5.3,1.25,2.35);for(const x of[-11.3,-9.9])lamp(x,2.9,1,2.3);for(let i=0;i<30;i++){const t=i/29,z=-8.4+t*16.8,b=new T.Mesh(new T.SphereGeometry(.05,10,8),G);b.position.set(13.9,2.1-Math.abs(Math.sin(t*Math.PI*5))*.35,z);S.add(b)}}
 if(FL==1){lamp(1.5,7.2,1,2.2);lamp(11.4,5.4,.9,2)}
 if(FL==2){lamp(-12.3,-4.3,1.5,2.2);lamp(11.3,-.2,1.6,1.4);for(const z of[-8.7,8.7])for(let i=0;i<60;i++){const t=i/59,b=new T.Mesh(new T.SphereGeometry(.055,10,8),G);b.position.set(-13.8+t*27.8,1.9-Math.abs(Math.sin(t*Math.PI*8))*.4,z);S.add(b)}for(const x of[-13.8,14])for(let i=0;i<36;i++){const t=i/35,b=new T.Mesh(new T.SphereGeometry(.055,10,8),G);b.position.set(x,1.9-Math.abs(Math.sin(t*Math.PI*5))*.4,-8.7+t*17.4);S.add(b)}}
 }

  return { group: S, anchors: LB, tables: TC, zones: ZN, lamps: LAMPS };
}
