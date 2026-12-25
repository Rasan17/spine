/* Spine fixation studio: biomechanical model (no drawing code here, so it can be tested in Node).
   Units: N, mm, radians internally. Axes: x = patient's left, y = up, z = anterior.
   Flexion is a positive rotation about x.
   Every vertebra is a rigid body with 6 degrees of freedom. Discs, facets/ligaments, the fractured
   body, screw-bone interfaces and rods are 6-axis springs between them. */
(function (root) {
'use strict';
const D2R = Math.PI / 180, R2D = 180 / Math.PI, NMDEG = 1000 * R2D; // Nm/deg -> N.mm/rad

// ---------- anatomy, listed bottom to top ----------
// h,d,w body height/depth/width; pw,ph pedicle width/height; pa pedicle convergence (deg); cw canal half-width
// disc,lord: height and lordosis of the joint BELOW this vertebra; rom at 10 Nm [flex, ext, lateral, axial] of that joint
const FX = typeof module!=='undefined'?require('./fractures.js'):root.Fractures;   // fractures that are drawn but not calculated
const ALL = [
 {n:'S1', h:26,  d:33,  w:50,  pw:18,  ph:14,  pa:25, cw:14,  sl:40},
 {n:'L5', h:28,  d:35,  w:49,  pw:18,  ph:14,  pa:28, cw:13,  sl:45, disc:11, lord:18,  rom:[10,7.8,5.5,1.4]},
 {n:'L4', h:28,  d:35,  w:46.5,pw:12.9,ph:14.8,pa:18, cw:11.5,sl:45, disc:12, lord:16,  rom:[8.9,5.8,5.7,2.2]},
 {n:'L3', h:28,  d:34.5,w:44,  pw:10.3,ph:14.9,pa:14, cw:11.5,sl:45, disc:11, lord:10,  rom:[7.5,3.7,5.7,2.6]},
 {n:'L2', h:27.5,d:34,  w:42.5,pw:8.9, ph:15,  pa:12, cw:11,  sl:45, disc:10, lord:6,   rom:[6.5,4.3,7.0,2.6]},
 {n:'L1', h:26.5,d:33,  w:41,  pw:8.7, ph:15.4,pa:11, cw:11,  sl:45, disc:9,  lord:3.5, rom:[5.8,4.3,4.9,2.3]},
 {n:'T12',h:25,  d:32,  w:39,  pw:7.1, ph:15.8,pa:0,  cw:10.5,sl:45, disc:7.5,lord:0,   rom:[6,6,8,2]},
 {n:'T11',h:23,  d:31,  w:36,  pw:7.8, ph:16,  pa:1,  cw:9.5, sl:40, disc:6.5,lord:-2.5,rom:[6,6,8,2]},
 {n:'T10',h:22,  d:30,  w:33,  pw:6.3, ph:14.5,pa:5,  cw:9,   sl:40, disc:6,  lord:-3,  rom:[4.5,4.5,7,5]},
 {n:'T9', h:21,  d:29,  w:31,  pw:6.1, ph:13,  pa:7,  cw:8.5, sl:40, disc:5.5,lord:-3.5,rom:[3,3,6,6]},
 {n:'T8', h:20,  d:28,  w:30,  pw:5.9, ph:12,  pa:8,  cw:8.5, sl:35, disc:5,  lord:-4,  rom:[3,3,6,6]},
 {n:'T7', h:19,  d:27,  w:29,  pw:5.3, ph:11.5,pa:9,  cw:8.5, sl:35, disc:4.5,lord:-4,  rom:[3,3,6,7]},
 {n:'T6', h:18,  d:25,  w:28,  pw:5.2, ph:11,  pa:9,  cw:8.5, sl:35, disc:4,  lord:-4,  rom:[2.5,2.5,6,7]},
 {n:'T5', h:17.5,d:24,  w:27,  pw:5,   ph:11,  pa:10, cw:8.5, sl:35, disc:4,  lord:-4,  rom:[2,2,6,8]},
 {n:'T4', h:17,  d:22.5,w:26.5,pw:4.9, ph:11,  pa:13, cw:8.5, sl:35, disc:3.5,lord:-4,  rom:[2,2,6,8]},
 {n:'T3', h:16.5,d:20.5,w:26.5,pw:5.6, ph:11.5,pa:16, cw:8.8, sl:30, disc:3.5,lord:-3,  rom:[2,2,5,8]},
 {n:'T2', h:16,  d:18.5,w:27,  pw:7,   ph:11.5,pa:20, cw:9.2, sl:30, disc:4,  lord:-2,  rom:[2,2,6,8]},
 {n:'T1', h:15.5,d:17,  w:28,  pw:7.8, ph:10,  pa:27, cw:10,  sl:30, disc:4.5,lord:-2,  rom:[2,2,5,9]},
 // Neck. Its joints reach these ranges at about 2 Nm, not 10. sc = the channel the usual screw follows:
 // centre x,y,z; width w and height h; back = depth from the entry to the centre; pa inwards and ca upwards aim in degrees
 {n:'C7', h:13.5,d:16.5,w:27,  pw:6.5, ph:7,   pa:31, cw:12,  sl:26, disc:5.5,lord:1,   rom:[5,4,4,2],   mo:2, sc:{x:12.2,y:1,z:-9.8,w:6.5,h:7,back:13,pa:31,ca:0,len:28,dia:3.5,name:'pedicle'}},
 {n:'C6', h:12.5,d:16.5,w:25,  pw:5.7, ph:6.8, pa:-25,cw:12,  sl:14, disc:5.5,lord:3,   rom:[9,8,7,6],   mo:2, sc:'mass'},
 {n:'C5', h:12.5,d:16,  w:23,  pw:5.4, ph:6.6, pa:-25,cw:12,  sl:14, disc:5.5,lord:3,   rom:[10,10,8,7], mo:2, sc:'mass'},
 {n:'C4', h:12.5,d:15.5,w:21.5,pw:5.2, ph:7,   pa:-25,cw:12,  sl:14, disc:5,  lord:3,   rom:[10,10,11,7],mo:2, sc:'mass'},
 {n:'C3', h:12.5,d:15.5,w:20.5,pw:5.2, ph:7,   pa:-25,cw:12,  sl:14, disc:5,  lord:3,   rom:[8,7,11,7],  mo:2, sc:'mass'},
 {n:'C2', h:16,  d:16,  w:20,  pw:8,   ph:8,   pa:25, cw:12,  sl:24, disc:5,  lord:3,   rom:[5,5,10,3],  mo:2, sc:{x:11,y:1,z:-8,w:8,h:8,back:12,pa:25,ca:20,len:24,dia:3.5,name:'pedicle'}},
 {n:'C1', h:12,  d:10,  w:30,  pw:11,  ph:10,  pa:8,  cw:15,  sl:18, disc:2,  lord:5,   rom:[11.5,10.9,6.7,38.9],mo:1.5, cz:11, joint:true, sc:{x:18,y:-1,z:-1,w:11,h:10,back:8.5,pa:8,ca:5,len:16,dia:3.5,name:'lateral mass'}},
 {n:'C0', h:10,  d:10,  w:30,  pw:20,  ph:20,  pa:0,  cw:15,  sl:8,  disc:2,  lord:0,   rom:[3.5,21,5.5,7.2],mo:1.5, cz:11, joint:true, sc:{x:10,y:34.2,z:-69.2,w:30,h:30,back:5,pa:0,ca:26,len:8,dia:4.5,name:'occipital bone'}}
];
for(const v of ALL){v.reg=v.n[0]==='C'?'c':v.n[0]==='T'?'t':'l'; if(v.n==='S1')v.reg='s'; if(v.sc==='mass')v.sc={x:v.cw+5,y:0,z:-v.d/2-10,w:10.5,h:12,back:6,pa:-25,ca:30,len:14,dia:3.5,name:'lateral mass'};}
let tl=38;for(const v of ALL){tl-=v.lord||0;v.tilt=tl;}           // lean of each level in the normal standing spine, S1 = 38 deg
const NAMES=ALL.map(v=>v.n), L=[], base=[], IX={}, solids={};    // L = the levels in the chosen region; solids = drawn bone, filled in by the page
let range=['T6','S1'];
function setRange(top,bot){const a=NAMES.indexOf(bot),b=NAMES.indexOf(top); if(a<0||b<0||!breakable(top,bot).length)throw new Error('This region has no level that can hold a fracture');
 range=[top,bot]; L.length=base.length=0; for(const k in IX)delete IX[k];
 ALL.slice(a,b+1).forEach((v,i)=>{L.push({...v});base.push({...v});IX[v.n]=i;}); romOf.c={};}
// levels whose fractures are calculated: C3 to L5, with a neighbour on each side
function assessable(top,bot){const a=NAMES.indexOf(bot),b=NAMES.indexOf(top);return NAMES.slice(Math.max(a+1,1),Math.min(b,NAMES.indexOf('C2'))).reverse();}
// levels that can be fractured at all: also C1 and C2, and the sacrum, which are drawn but not calculated
function breakable(top,bot){const a=NAMES.indexOf(bot),b=NAMES.indexOf(top),i=n=>NAMES.indexOf(n),o=assessable(top,bot);
 if(b>=i('C1')&&a<i('C2'))o.unshift('C2');if(b>=i('C1')&&a<i('C1'))o.unshift('C1');if(a===0&&b>0)o.push('S1');return o;}
const typesAt=n=>n==='C1'||n==='C2'||n==='S1'?FX.at(n):n==='C0'?[]:[...Object.keys(TYPES),...FX.at(n)];
const typeOf=k=>TYPES[k]||FX.T[k];
// a sensible type to start from when the level changes and the old type does not exist there
const firstType=(n,k)=>typesAt(n).includes(k)?k:FX.FIRST[n]||'A4';
const neck=li=>L[li].reg==='c', size=li=>neck(li)?.6:1;           // size of the screw head
// base = generic anatomy, kept so that a CT import can be undone
function setPatient(d){L.forEach((v,i)=>{for(const k in v)if(k!=='n')delete v[k];Object.assign(v,base[i],d&&d[i]||{});});romOf.c={};}
// ---------- other ways to place a screw in the neck ----------
// ch: entry point e, aim pa inwards and ca upwards in degrees, back = depth from the entry to the narrowest part, w and h = its size there.
// to = the neighbour the screw also holds: 1 above, -1 below. hold = pull-out strength against the usual screw formula, set from published tests
const ch=(name,e,pa,ca,back,w,h,len,o)=>{const a=pa*D2R,c=ca*D2R,d=[-Math.sin(a)*Math.cos(c),Math.sin(c),Math.cos(a)*Math.cos(c)];return {name,x:e[0]+d[0]*back,y:e[1]+d[1]*back,z:e[2]+d[2]*back,w,h,back,pa,ca,len,dia:3.5,hold:1,...o};};
const ARTERY='The artery shown follows a generic path. Check its real course on CT angiography before choosing this screw.';
const TECH={
 C1:{'':{label:'Lateral mass',ref:[42]},arch:{label:'Through the posterior arch (C1 pedicle)',ref:[42],warn:'The vertebral artery runs over the arch; its path here is generic. The arch must be thick enough on CT.',q:()=>ch('arch',[14,1,-25],-15,0,8,6,6.5,26)}},
 C2:{'':{label:'Pedicle',ref:[42],warn:ARTERY},
  pars:{label:'Pars (isthmus)',ref:[42,45],warn:'Shorter than a pedicle screw, to stop below the vertebral artery. The path shown is generic.',q:()=>ch('pars',[18.6,-7,-22],22,27,9,6.4,6.4,16,{hold:.8})},
  lam:{label:'Laminar, crossing',ref:[43,44],q:s=>ch('lamina',[2.5,s==='L'?-3.4:-7.4,-30.4],60,4,10,5,6,24,{hold:.62,thin:1})},
  ta:{label:'C1–2 transarticular (Magerl)',ref:[43,46],warn:'Not possible in up to 1 in 5 patients because of a high or medial vertebral artery. Tick High-riding artery to see one.',to:1,q:()=>ch('isthmus',[16.5,-13,-19.5],0,55,14,6.4,6.4,40)}},
 C7:{'':{label:'Pedicle',ref:[48]},
  mass:{label:'Lateral mass',ref:[48],q:()=>ch('lateral mass',[16,-3,-25.3],-12,17,6,8,8,12)},
  facet:{label:'Transfacet, C7 into T1',ref:[49],to:-1,q:()=>ch('facet',[16,-2,-25.3],-3,-55,8,8,8,18)},
  lam:{label:'Laminar, crossing',ref:[44],q:s=>ch('lamina',[2,s==='L'?-1.6:-5.4,-29.3],65,3,10,5,6,24,{hold:1.07,thin:1})}}
};
for(const n of ['C3','C4','C5','C6'])TECH[n]={'':{label:'Lateral mass',ref:[47]},
 ped:{label:'Pedicle',ref:[47,50],warn:ARTERY,q:()=>{const v=ALL.find(q=>q.n===n),x=n==='C5'||n==='C6'?21.7:22.3;return ch('pedicle',[x,1,-v.d/2-12.4],n==='C5'||n==='C6'?41:46,0,14,v.pw,v.ph,26,{hold:.95});}},
 facet:{label:`Transfacet, ${n} into C${+n[1]+1}`,ref:[49,51],to:-1,q:()=>{const v=ALL.find(q=>q.n===n);return ch('facet',[16,1,-v.d/2-15.4],-14,-55,8,8.5,8.5,18);}}};
const techs=n=>TECH[n]||null, techOf=(n,s)=>s&&s.tech&&TECH[n]&&TECH[n][s.tech]||null, mateOf=(li,s)=>{const t=techOf(L[li].n,s),m=t&&t.to?li+t.to:-1;return m>=0&&m<L.length?m:-1;};
const FRACTURABLE = ['T9','T10','T11','T12','L1','L2','L3','L4'];

// ---------- fracture presets: ant/post height loss %, comminution %, apposition 1-3, canal %, PLC 0 intact 1 suspected 2 torn, extra joint kyphosis, translation, disc damage ----------
const TYPES = {
 A1:{name:'Wedge compression',      ant:35,post:0, com:15,app:1,canal:0, plc:0,ky:0, tap:0,tlat:0,plan:8},
 A2:{name:'Split (pincer)',         ant:20,post:15,com:40,app:3,canal:0, plc:0,ky:0, tap:0,tlat:0,plan:0},
 A3:{name:'Incomplete burst',       ant:45,post:12,com:50,app:2,canal:35,plc:0,ky:0, tap:0,tlat:0,plan:12},
 A4:{name:'Complete burst',         ant:55,post:25,com:75,app:3,canal:50,plc:0,ky:2, tap:0,tlat:0,plan:15},
 B1:{name:'Bony Chance',            ant:20,post:0, com:35,app:1,canal:0, plc:2,ky:6, tap:0,tlat:0,plan:12},
 B2M:{code:'B2',name:'Mixed Chance: broken bone in front, torn ligaments behind',ant:20,post:0, com:35,app:1,canal:0, plc:2,ky:6, tap:0,tlat:0,plan:12},
 B2L:{code:'B2',name:'Ligamentous Chance, through the disc',ant:0,post:0, com:0, app:1,canal:0, plc:2,ky:12,tap:0,tlat:0,plan:12},
 B2:{name:'Ligamentous tension band, with burst',ant:50,post:15,com:65,app:3,canal:40,plc:2,ky:8,tap:0,tlat:0,plan:18},
 B3:{name:'Hyperextension',         ant:0, post:0, com:10,app:1,canal:0, plc:0,ky:-9,tap:-2,tlat:0,plan:-8},
 C: {name:'Translation / dislocation',ant:40,post:15,com:60,app:3,canal:60,plc:2,ky:8,tap:9,tlat:5,plan:15}
};
// remaining stiffness of the disc above / below the fracture
const DISC = {A1:[.95,1],A2:[.8,.8],A3:[.65,1],A4:[.5,.65],B1:[.8,.9],B2M:[.8,.9],B2L:[.1,1],B2:[.35,.8],B3:[.1,1],C:[.1,.6]};
const PLCF = [1, .5, .05];
// share of each motion resisted by facets and posterior ligaments: flex, ext, lateral, axial
const POST = [.40, .45, .25, .55];

const ROD = {Ti:{name:'Titanium alloy',E:110e3,lim:500},CoCr:{name:'Cobalt-chrome',E:240e3,lim:600},SS:{name:'Stainless steel',E:200e3,lim:450},PEEK:{name:'PEEK',E:3.6e3,lim:80}};
const SCREW_LIM = 500;
// ---------- screw design ----------
// core = inner diameter in mm, pitch = thread spacing in mm, shape 'cyl' or 'con'. Left out, a screw has a core of 70% of its outer diameter
const HEADS={mono:'Fixed angle (monoaxial)',poly:'Polyaxial',uni:'Uniplanar'};
const TAPER=.15; // a tapered core is this much thicker at the head and thinner at the tip than the value set
const pitch0=s=>s.dia<5?2:2.6, pitchOf=s=>s.pitch||pitch0(s);
const coreOf=s=>s.core?Math.max(.5*s.dia,Math.min(.85*s.dia,s.core)):.7*s.dia;
const coreAt=(s,x)=>s.shape==='con'?Math.min(.95*s.dia,coreOf(s)*(1+TAPER*(1-2*x/s.len))):coreOf(s); // x mm from the head end
// how well the thread grips: thread shape factor of Chapman 1996, 0.5 + 0.577 x depth / pitch, against the same screw with the usual core
const tsf=(s,c,p)=>.5+.57735*(s.dia-c)/2/p;
// thread spacing is left out on purpose: published pull-out tests disagree about it, see verification/SCREWS.md
const grip=s=>s.core?tsf(s,coreOf(s),pitch0(s))/tsf(s,.7*s.dia,pitch0(s)):1;
const headOf=(st,s)=>s.head||st.head;
const LOADS = {lying:{name:'Lying',P:100,M:0},standing:{name:'Standing',P:400,M:1},walking:{name:'Walking',P:500,M:2},bending:{name:'Bending or stairs',P:900,M:6}};
const NEURO = {intact:['Intact',0],root:['Root injury',2],complete:['Complete cord injury',2],incomplete:['Incomplete cord injury',3],cauda:['Cauda equina',3]};

// ---------- small linear algebra ----------
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]), unit=a=>mul(a,1/(len(a)||1));
const I3=[1,0,0,0,1,0,0,0,1];                               // row-major 3x3
const mv=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
const mtv=(m,v)=>[m[0]*v[0]+m[3]*v[1]+m[6]*v[2],m[1]*v[0]+m[4]*v[1]+m[7]*v[2],m[2]*v[0]+m[5]*v[1]+m[8]*v[2]];
const mm=(a,b)=>{const r=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)r.push(a[3*i]*b[j]+a[3*i+1]*b[3+j]+a[3*i+2]*b[6+j]);return r;};
const cols=(x,y,z)=>[x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]];
function rot(w){const t=len(w);if(t<1e-12)return I3.slice();const [x,y,z]=mul(w,1/t),c=Math.cos(t),s=Math.sin(t),C=1-c;
 return [c+x*x*C,x*y*C-z*s,x*z*C+y*s,y*x*C+z*s,c+y*y*C,y*z*C-x*s,z*x*C-y*s,z*y*C+x*s,c+z*z*C];}
const rx=a=>rot([a,0,0]);
const tilt=R=>Math.atan2(R[7],R[4]);                         // sagittal tilt of the up axis, flexion +
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

// ---------- geometry ----------
// the channel a screw follows: measured pedicle, listed channel, or generic pedicle
function channel(li,side,s){const v=L[li], tq=!v.mesh&&techOf(v.n,s); if(tq&&tq.q)return tq.q(side); const pd=v.ped&&v.ped[side]; if(pd)return {...pd,pa:v.pa,ca:0}; if(v.sc)return v.sc;
 return {x:v.cw+v.pw/2,y:v.n==='S1'?2:v.h*.18,z:-v.d/2-5,w:v.pw,h:v.ph,back:v.n==='S1'?14:16,pa:v.pa,ca:0};}
const aim=(sg,a,c)=>[-sg*Math.sin(a*D2R)*Math.cos(c*D2R),Math.sin(c*D2R),Math.cos(a*D2R)*Math.cos(c*D2R)];
function screwGeom(li, side, s){ // in the vertebra's own frame
 const q=channel(li,side,s), sg=side==='L'?1:-1, iso=[sg*q.x,q.y,q.z];
 const home=sub(iso,mul(aim(sg,q.pa,q.ca),q.back)), entry=add(home,[sg*(s.ex||0),s.ey||0,s.ez||0]); // ex + = entry further out, ey + = higher, ez + = deeper
 const dir=unit(aim(sg,q.pa+(s.dm||0),q.ca+(s.ds||0)));     // dm + = more medial, ds + = more cranial
 const head=sub(entry,mul(dir,7*size(li))), tip=add(entry,mul(dir,s.len));
 return {entry,dir,head,tip,iso,home,px:q.x,py:q.y,back:q.back};
}
// the reverse: settings that put a screw's entry and tip at two chosen points
function fromEnds(li,side,s,E,T){const q=channel(li,side,s), sg=side==='L'?1:-1, g=screwGeom(li,side,s), o=sub(E,g.home), w=sub(T,E), n=len(w), r1=x=>Math.round(x*10)/10; if(n<1)return {...s};
 const d=mul(w,1/n), c=Math.asin(clamp(d[1],-1,1))*R2D, a=Math.atan2(-sg*d[0],d[2])*R2D;
 return {...s,len:Math.round(clamp(n,6,90)),dm:r1(a-q.pa),ds:r1(c-q.ca),ex:r1(sg*o[0]),ey:r1(o[1]),ez:r1(o[2])};}
// crossings of a line with drawn bone, as distances along the line
function crossings(M,o,d,shift){const P=M.pos,I=M.idx,a=unit(cross(Math.abs(d[1])<.9?[0,1,0]:[1,0,0],d)),b=cross(d,a),sx=shift?shift[0]:0,sy=shift?shift[1]:0,out=[];
 const px=new Float64Array(P.length/3),py=new Float64Array(px.length),pz=new Float64Array(px.length);
 for(let i=0,j=0;i<P.length;i+=3,j++){const x=P[i]-o[0],y=P[i+1]-o[1],z=P[i+2]-o[2];px[j]=x*a[0]+y*a[1]+z*a[2]-sx;py[j]=x*b[0]+y*b[1]+z*b[2]-sy;pz[j]=x*d[0]+y*d[1]+z*d[2];}
 for(let i=0;i<I.length;i+=3){const A=I[i],B=I[i+1],C=I[i+2],ax=px[A],bx=px[B],cx=px[C],ay=py[A],by=py[B],cy=py[C];if((ax>0&&bx>0&&cx>0)||(ax<0&&bx<0&&cx<0)||(ay>0&&by>0&&cy>0)||(ay<0&&by<0&&cy<0))continue;
  const D=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(D)<1e-12)continue;const m=(-ax*(cy-ay)+(cx-ax)*ay)/D,n=(-(bx-ax)*ay+ax*(by-ay))/D;if(m<0||n<0||m+n>1)continue;out.push(pz[A]+m*(pz[B]-pz[A])+n*(pz[C]-pz[A]));}
 return out.sort((x,y)=>x-y);}
const boneOf=li=>{const v=L[li];return v.mesh?{pos:v.rest||v.mesh.pos,idx:v.mesh.idx}:solids[v.n]||null;};
// where a neighbour sits in the frame of vertebra li, in the normal spine
function beside(li,m){const up=m>li,u=L[up?m:li],lo=L[up?li:m],R=rx(-u.lord*D2R),p=add([0,lo.h/2+u.disc/2,0],mv(R,[0,u.disc/2+u.h/2,0]));return up?{to:q=>mtv(R,sub(q,p)),dir:d=>mtv(R,d),out:q=>add(p,mv(R,q))}:{to:q=>add(p,mv(R,q)),dir:d=>mv(R,d),out:q=>mtv(R,sub(q,p))};}
// the stretches of a line, from its start, that lie in bone: this vertebra and, for a screw across a joint, the neighbour it enters. Gaps under g mm are joined
function boneRuns(li,s,o,d,shift,g){const M=boneOf(li),m=mateOf(li,s);if(!M)return null;const iv=c=>{const a=[];if(c.length%2)return null;for(let i=0;i<c.length;i+=2)a.push([c[i],c[i+1]]);return a;};
 let a=iv(crossings(M,o,d,shift));if(!a)return null;if(m>=0){const N=boneOf(m);if(!N)return null;const k=beside(li,m),b=iv(crossings(N,k.to(o),k.dir(d),shift));if(!b)return null;a=a.concat(b).sort((x,y)=>x[0]-y[0]);}
 const r=[];for(const q of a){const l=r[r.length-1];if(l&&q[0]-l[1]<g)l[1]=Math.max(l[1],q[1]);else r.push(q.slice());}return r;}
// how much of the screw's axis lies outside bone, once it has gone in; and where the outer surface is
function pathOf(li,side,s){const M=boneOf(li); if(!M)return null; const g=screwGeom(li,side,s); let iv=[];
 if(s.tech){iv=boneRuns(li,s,sub(g.entry,mul(g.dir,60)),g.dir,null,mateOf(li,s)>=0?4:.01);if(!iv)return null;iv=iv.map(q=>[q[0]-60,q[1]-60]);}
 else{const c=crossings(M,sub(g.entry,mul(g.dir,60)),g.dir).map(t=>t-60); if(c.length%2)return null;for(let i=0;i<c.length;i+=2)iv.push([c[i],c[i+1]]);}
 const hit=iv.filter(q=>q[1]>-2&&q[0]<s.len); if(!hit.length)return {inBone:0,out:s.len,surface:null};
 let inBone=0;for(const q of hit)inBone+=Math.max(0,Math.min(s.len,q[1])-Math.max(0,q[0])); const first=Math.max(0,hit[0][0]);
 return {inBone,out:s.len-first-inBone,surface:hit[0][0]};}
// how long a screw can be before it leaves the body, and through which wall
function room(li, side, s){const v=L[li], key=[side,s.dia,s.dm||0,s.ds||0,s.ex||0,s.ey||0,s.ez||0,solids[v.n]?1:0,s.tech||''].join(), memo=v.room||(v.room={}); if(memo[key])return memo[key];
 const g=screwGeom(li,side,s), at=t=>add(g.entry,mul(g.dir,t)); let best={max:Infinity,wall:'front'};
 if(s.tech){const q=channel(li,side,s),mt=mateOf(li,s);let mx=Infinity;if(boneOf(li)&&(mt<0||boneOf(mt))){const f=.3*s.dia; // the shortest way out among the axis and eight lines along the core
   for(let k=-1;k<8;k++){const iv=boneRuns(li,s,sub(g.entry,mul(g.dir,60)),g.dir,k<0?null:[f*Math.cos(k*Math.PI/4),f*Math.sin(k*Math.PI/4)],mt>=0?4:1.2);if(!iv)continue;const h=iv.map(w=>[w[0]-60,w[1]-60]).find(w=>w[1]>Math.min(q.back,s.len*.5)&&w[0]<s.len);mx=Math.min(mx,h?h[1]:q.back);}}
  else mx=q.len+3;return memo[key]={max:mx,wall:'far'};}
 const bone=boneOf(li); if(!bone&&v.sc)return memo[key]={max:v.sc.back*2+(v.sc.name==='pedicle'?6:0),wall:'front'};
 if(!bone){for(let t=20;t<90;t+=.5){const p=at(t);if(p[2]>0&&Math.hypot(p[0]/(v.w/2),p[2]/(v.d/2))>1){best={max:t-.5,wall:Math.abs(p[0])/v.w>p[2]/v.d?'side':'front'};break;}}return memo[key]=best;}
 // scanned bone: follow the screw's axis and eight lines along its solid core to where they come out
 const P=bone.pos, I=bone.idx, t0=v.sc&&!v.mesh?Math.max(0,(g.iso[2]-g.entry[2])/Math.max(.15,g.dir[2])):(4-v.d/2-g.entry[2])/g.dir[2], a=unit(cross([0,1,0],g.dir)), b=cross(g.dir,a), r=coreOf(s)/2; // the core must stay inside; threads may bite into the cortex
 const rays=[[0,0]];for(let k=0;k<8;k++)rays.push([r*Math.cos(k*Math.PI/4),r*Math.sin(k*Math.PI/4)]);
 const hit=rays.map(()=>[]);
 for(let i=0;i<I.length;i+=3){const q=[0,1,2].map(k=>{const j=3*I[i+k],w=sub([P[j],P[j+1],P[j+2]],g.entry);return [dot(w,a),dot(w,b),dot(w,g.dir)];}),[A,B,C]=q;
  if(Math.max(A[2],B[2],C[2])<t0||Math.min(A[0],B[0],C[0])>r||Math.max(A[0],B[0],C[0])<-r||Math.min(A[1],B[1],C[1])>r||Math.max(A[1],B[1],C[1])<-r)continue;
  const D=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(Math.abs(D)<1e-9)continue;
  rays.forEach((o,k)=>{const x=o[0]-A[0],y=o[1]-A[1],m=(x*(C[1]-A[1])-(C[0]-A[0])*y)/D,n=((B[0]-A[0])*y-x*(B[1]-A[1]))/D;if(m<0||n<0||m+n>1)return;
   const t=A[2]+m*(B[2]-A[2])+n*(C[2]-A[2]);if(t>t0){const j=[0,1,2].map(e=>3*I[i+e]),p=j.map(e=>[P[e],P[e+1],P[e+2]]);hit[k].push([t,unit(cross(sub(p[1],p[0]),sub(p[2],p[0])))]);}});}
 for(const h of hit){h.sort((x,y)=>x[0]-y[0]);if(h.length%2===0)h.shift(); // started outside the bone: skip the way in
  for(let k=0;k<h.length;k+=2)if(k+1>=h.length||h[k+1][0]-h[k][0]>2){ // gaps under 2 mm are holes in the outline
   if(h[k][0]<best.max){const n=h[k][1].map(Math.abs);best={max:h[k][0],wall:n[1]>Math.max(n[0],n[2])?'endplate':n[0]>n[2]?'side':'front'};}break;}}
 return memo[key]=best;}
// longest stock length, in 5 mm steps, that stays 2 mm inside the far wall
const fitLen=(li,side,s,want)=>{const c=neck(li),m=room(li,side,s).max-(c?1:2),step=c?2:5,low=c?6:L[li].h<17.6?20:25;let l=want;while(l-step>=low&&l>m)l-=step;return l;};
// ---------- vertebral artery and nerve roots, generic paths ----------
// left side, in the frame of vertebra li. The artery lies beside the pedicle at the gaps of Tomasino 2010 (0.65 mm at C7, 1.1 at C2 to 1.7 at C6);
// each root runs past the lower inner side of the pedicle at the gaps of Ebraheim 1997 and Xu 1999
const VA_R=1.9, VA_GAP={C2:1.1,C3:1.25,C4:1.4,C5:1.55,C6:1.7,C7:.65};
const pedOf=li=>{const v=L[li],t=TECH[v.n]&&TECH[v.n].ped;const q=t?t.q():channel(li,'L',{});return {x:q.x,y:q.y,z:q.z,w:v.pw,h:v.ph,pa:q.pa};};
function artery(li,high){const v=L[li];if(!v)return null;
 if(v.n==='C1')return [[29,-6,-2],[29,3,-3],[24,6.5,-12],[14,6.8,-20.5],[6,13,-15]];
 const g=VA_GAP[v.n];if(!g)return null;const p=pedOf(li),e=p.w/2+g+VA_R,x=p.x+e*Math.cos(p.pa*D2R),z=p.z+e*Math.sin(p.pa*D2R);
 if(v.n==='C2'){const m=high?[-4.5,-3]:[0,0];return [[x,-v.h/2-2,z],[x+m[0],high?1.5:-1,z+m[1]],[x+7,4,z+1],[x+11,v.h/2+1,z+2]];} // high: the loop sits further in, back and up
 return [[x,-v.h/2-2.5,z],[x,v.h/2+2.5,z]];}
function nroot(li){const v=L[li];if(!v||v.n==='C0'||v.n==='C1'||v.n==='C2'||v.n==='S1')return null;const p=pedOf(li),nk=v.reg==='c',k=+v.n.slice(1),r=nk?[1.35,1.5,1.7,1.9,1.85][k-3]:v.reg==='t'?1.45+.085*k:2.1,gap=v.reg==='t'?2.2:1.5,a=(nk?60:36)*D2R;
 const n=[-Math.cos(a),-Math.sin(a)],d=[Math.sin(a),-Math.cos(a)],o=Math.hypot(p.w/2*n[0],p.h/2*n[1])+gap+r,c=[p.x+n[0]*o,p.y+n[1]*o];
 return {r,pts:[[c[0]-8*d[0],c[1]-8*d[1],p.z-2],[c[0]+5*d[0],c[1]+5*d[1],p.z+1],[c[0]+20*d[0],c[1]+20*d[1],p.z+(nk?9:7)]]};}
const segGap=(p,q,a,b)=>{let m=1e9;const n=24;for(let i=0;i<=n;i++){const x=add(p,mul(sub(q,p),i/n)),e=sub(b,a),t=clamp(dot(sub(x,a),e)/dot(e,e),0,1);m=Math.min(m,len(sub(x,add(a,mul(e,t)))));}return m;};
// smallest space, in mm, between the screw thread and the artery or a root of its own or a neighbouring level; below 0 the screw is in it
function nearby(li,side,s,high){const g=screwGeom(li,side,s),sg=side==='L'?1:-1,m=p=>[sg*p[0],p[1],p[2]],e=m(g.entry),t=m(g.tip),o={va:null,nr:null};
 for(const k of [-1,0,1]){const v=L[li+k];if(!v)continue;const up=k?k*(L[li].h/2+v.h/2+(k>0?v:L[li]).disc):0,mv2=p=>[p[0],p[1]+up,p[2]],go=(pts,r,key)=>{for(let i=1;i<pts.length;i++){const x=segGap(e,t,mv2(pts[i-1]),mv2(pts[i]))-r-s.dia/2;if(o[key]===null||x<o[key])o[key]=x;}};
  const a=artery(li+k,high),n=nroot(li+k);if(a)go(a,VA_R,'va');if(n)go(n.pts,n.r,'nr');}
 return o;}
function checkScrew(li, side, s){
 const v=L[li], g=screwGeom(li,side,s), sg=side==='L'?1:-1, pd=channel(li,side,s);
 let ox,oy;
 if(s.tech){const n=aim(sg,pd.pa,pd.ca),a=unit(cross([0,1,0],n)),b=cross(n,a),t=dot(sub(g.iso,g.entry),n)/Math.max(.15,dot(g.dir,n)),w=sub(add(g.entry,mul(g.dir,t)),g.iso);ox=dot(w,a)*sg;oy=dot(w,b);} // measured across the channel itself, which may run far from front to back
 else{const t=(g.iso[2]-g.entry[2])/Math.max(.15,g.dir[2]), p=add(g.entry,mul(g.dir,t));ox=(p[0]-g.iso[0])*sg;oy=p[1]-g.iso[1];}             // ox + lateral
 const wx=Math.abs(ox)+s.dia/2-pd.w/2, wy=Math.abs(oy)+s.dia/2-pd.h/2;
 const br=Math.max(0,wx,wy);
 const where=br<=0?'':pd.thin&&wx>=wy?(ox>0?'outer':'canal side'):wx>=wy?(Math.abs(ox)<.3?'both walls':ox>0?'lateral':'medial'):(oy>0?'cranial':'caudal');
 const rm=room(li,side,s), ant=s.len>rm.max;
 const grade=br<=0?'A':br<2?'B':br<4?'C':br<6?'D':'E';
 return {breach:br,where,grade,hold:s.tech?pd.hold:1,anterior:ant,wall:rm.wall,max:rm.max,fill:s.dia/pd.w};
}
const AIM_MAX=12;
// move the entry sideways, to the nearest 0.5 mm, so that the aimed screw still crosses the middle of the pedicle
function converge(li,side,s){const v=L[li],pd=v.ped&&v.ped[side],back=pd?pd.back:v.n==='S1'?14:16,a=v.pa*D2R;return {...s,ex:Math.round(2*back*Math.cos(a)*(Math.tan(a+(s.dm||0)*D2R)-Math.tan(a)))/2};}
function defaultScrew(li,side,tech){const v=L[li];
 if(tech&&TECH[v.n]&&TECH[v.n][tech]){const s={tech,dia:3.5,len:0,dm:0,ds:0,ex:0,ey:0,ez:0,cem:false},q=channel(li,side||'L',s);s.len=q.len;if(side)s.len=fitLen(li,side,s,s.len);return s;}
 const dia=clamp(Math.floor((v.pw-1)*2)/2,4.5,['S1','L5','L4','L3'].includes(v.n)?7:6.5), ln={S1:40,L5:50,L4:50,L3:50,L2:50,L1:45,T12:45,T11:40,T10:40,T3:30,T2:30,T1:30}[v.n]||35;
 const s={dia:v.sc?v.sc.dia:dia,len:v.sc?v.sc.len:ln,dm:0,ds:0,ex:0,ey:0,ez:0,cem:false}; if(!side)return s;
 // T11 and T12 pedicles point almost straight ahead, so a screw along them meets the side of the waist: converge, by the least that allows the usual length
 if(v.n==='T11'||v.n==='T12'){let best=null;for(let dm=5;dm<=AIM_MAX;dm++){const q=converge(li,side,{...s,dm});q.len=fitLen(li,side,q,ln);if(checkScrew(li,side,q).breach>0&&best)continue;if(!best||q.len>best.len)best=q;if(q.len===ln)break;}return best;}
 s.len=fitLen(li,side,s,s.len); return s;}
function construct(level,up,down,index){const f=IX[level],s={};
 for(let k=1;k<=up;k++)if(f+k<L.length)for(const q of 'LR')s[L[f+k].n+q]=defaultScrew(f+k,q);
 for(let k=1;k<=down;k++)if(f-k>=0)for(const q of 'LR')s[L[f-k].n+q]=defaultScrew(f-k,q);
 if(index&&up+down>0)for(const q of 'LR')s[level+q]={...defaultScrew(f,q),len:Math.min(40,defaultScrew(f,q).len)};
 return s;}

// bodies, bottom to top. The fractured vertebra is two bodies: 'main' (pedicles, arch, lower endplate) and 'frag' (upper endplate).
function stack(st, injured){
 const f=IX[st.level], B=[], J=[]; let R=rx(L[0].tilt*D2R), p=[0,0,0];
 const fr=st.frac, rec=injured?(1-(st.posture||0)/100):0;
 L.forEach((v,i)=>{
  if(i>0){const lo=B[B.length-1], u=L[i-1], isF=i-1===f;
   let lord=v.lord, t=[0,0,0];
   if(isF&&injured){lord-=fr.ky*rec; t=[fr.tlat,0,fr.tap];}
   const topLocal=lo.kind==='frag'?[0,0,0]:[0,u.h/2,0];
   let c=add(lo.p,mv(lo.R,add(topLocal,[0,v.disc/2,0]))), Ri=mm(lo.R,rx(-lord*D2R));
   p=add(add(c,mv(lo.R,t)),mv(Ri,[0,v.disc/2+v.h/2,0]));
   if(v.relR&&!isF){const tp=add(lo.p,mv(lo.R,topLocal)),o=mv(lo.R,v.off);Ri=mm(lo.R,v.relR);c=add(tp,mul(o,.5));p=add(add(tp,o),mv(Ri,[0,v.h/2,0]));} // measured on CT
   if(v.inj&&isF&&injured){const q=v.inj,tp=add(lo.p,mv(lo.R,topLocal)),o=mv(lo.R,add(q.off,[fr.tlat-q.tlat,0,fr.tap-q.tap]));Ri=mm(mm(lo.R,q.R),rx((fr.ky*rec-q.ky)*D2R));c=add(tp,mul(o,.5));p=add(add(tp,o),mv(Ri,[0,v.h/2,0]));} // the injured joint as scanned; the sliders adjust it
   R=Ri;
   J.push({kind:'disc',a:B.length-1,b:B.length,li:i,c,R:lo.R});
   if(isF)J.push({kind:'post',a:B.length-2,b:B.length,li:i,c,R:B[B.length-2].R});
   else J.push({kind:'post',a:B.length-1,b:B.length,li:i,c,R:lo.R});
  }
  B.push({kind:'v',li:i,p,R});
  if(i===f){
   const ha=injured?fr.ant/100*rec:0, hp=injured?fr.post/100*Math.min(1,.4+.6*rec):0;
   const w=Math.atan((ha-hp)*v.h/v.d), drop=(ha+hp)/2*v.h;
   const e=add(p,mv(R,[0,v.h/2-drop,0])), Rf=mm(R,rx(w));
   B.push({kind:'frag',li:i,p:e,R:Rf});
   J.push({kind:'body',a:B.length-2,b:B.length-1,li:i,c:add(p,mv(R,[0,(v.h/2-drop)/2,0])),R});
  }
 });
 return {B,J,f};
}
const mid=(B,li)=>B.find(b=>b.li===li&&b.kind==='v');
// kyphosis +, seen in the side view of the lower vertebra so that a sideways tilt does not count as kyphosis
const cobb=(B,hi,lo)=>{const a=mid(B,hi).R,z=mtv(mid(B,lo).R,[a[2],a[5],a[8]]);return Math.atan2(-z[1],z[2])*R2D;};
// sideways tilt, seen in the front view of the lower vertebra; + when the upper one leans to the patient's right
const lean=(B,hi,lo)=>{const a=mid(B,hi).R,x=mtv(mid(B,lo).R,[a[0],a[3],a[6]]);return Math.atan2(x[1],x[0])*R2D;};

// ---------- front of the spine ----------
// the bodies a front construct holds, and how it sits: 'front' in the neck and T1 to T3, on the left side of the body lower down
const DISCY={B2L:1,B3:1,C:1}; // injuries that can leave the vertebra below able to hold screws
function front(st){const f=IX[st.level],t=typeOf(st.type),s=st.support;if(s!=='cage'&&s!=='disc')return null;
 if(t.na){const c2=st.level==='C2';return s==='disc'&&neck(f)&&st.level!=='C1'&&(c2?f>0:f+1<L.length)?{kind:'disc',lo:c2?f-1:f,hi:c2?f:f+1,joint:c2?f:f+1,style:'front',plate:!!st.plate}:null;} // drawn only; in C2 fractures the disc below C2 is the injured one
 const lo=s==='cage'?f-1:f,hi=f+1;if(lo<0||hi>=L.length)return null;
 return {kind:s,lo,hi,joint:hi,style:neck(f)||['T1','T2','T3'].includes(st.level)?'front':'side',plate:!!st.plate&&L[lo].n!=='S1'};}
// one end of the plate: where it sits on the body, its two screws and its size, in the frame of the vertebra
// an injury of one disc and its ligaments: motion is judged at that joint alone, not averaged with the sound one below
const jointOnly=st=>!!DISCY[st.type]&&(st.joint!==undefined?st.joint:st.frac.com<=15||st.support==='disc');
function plateEnd(li,style){const v=L[li];if(style==='front')return {p:[0,0,v.d/2+1.4],ax:[0,0,-1],ex:[1,0,0],e:5.5,dia:4,len:Math.min(14,Math.floor(v.d)-2),b:16,t:2.3};
 return {p:[v.w/2+2.5,0,-1],ax:[-1,0,0],ex:[0,0,-1],e:7,dia:v.reg==='l'?6.5:5.5,len:Math.round(v.w/5)*5-5,b:20,t:4.5};}
const FK=.11, FT=.25, FJ=.3; // front screws turn and shift in the bone more than pedicle screws do, and so do screws across a joint; set against published plate and transfacet tests, see verification/FRONT.md
function frontPlate(st,G,B,n0){const F=front(st),X=[],S=[];if(!F||!F.plate)return {X,S};const bf=st.bmd/.9,H=[];
 for(const li of [F.lo,F.hi]){const bi=B.findIndex(b=>b.kind==='v'&&b.li===li),q=plateEnd(li,F.style),R=B[bi].R,p=add(B[bi].p,mv(R,q.p)),x=mv(R,q.ex),y=mv(R,[0,1,0]),z=mv(R,mul(q.ax,-1)),kb=6*NMDEG*bf*(q.dia/6)*(q.len/40)*FK;
  X.push({kind:'plate',li,p,R});H.push({li,p,id:n0+X.length-1});
  S.push({kind:'fscrew',a:bi,b:n0+X.length-1,li,c:add(p,mv(R,mul(q.ax,4))),R:cols(x,y,z),q,D:[800*bf*FT,800*bf*FT,2000*bf*FT,2*kb,2*kb+2000*bf*q.e**2*FT,2*kb+800*bf*q.e**2*FT]});}
 const q=plateEnd(F.lo,F.style),E=110e3,ax=sub(H[1].p,H[0].p),Ln=len(ax),y=unit(ax),x0=mv(B[S[0].a].R,q.ex),z=unit(cross(x0,y)),x=cross(y,z),Ix=q.b*q.t**3/12,Iz=q.t*q.b**3/12,A=q.b*q.t;
 S.push({kind:'fplate',a:H[0].id,b:H[1].id,lo:F.lo,hi:F.hi,Ln,c:mul(add(H[0].p,H[1].p),.5),R:cols(x,y,z),q,D:[12*E*Iz/Ln**3,E*A/Ln,12*E*Ix/Ln**3,E*Ix/Ln,E/2.6*q.b*q.t**3/3/Ln,E*Iz/Ln]});
 return {X,S};}
// graft or cage against an endplate. It pushes but cannot pull, so in each test it bears at the edge that closes; under daily load it bears across its face
function contact(j,mode){const v=L[j.li-1],s=neck(j.li)?1:2,o=mode===0?[0,0,.33*v.d]:mode===1?[0,0,-.33*v.d]:mode===2?[-.33*v.w,0,0]:[0,0,0],kr=(mode<0?1*s*s:.08*s*s)*NMDEG;
 return {...j,cage:true,c:add(j.c,mv(j.R,o)),D:[150*s,1500*s,150*s,kr,mode===3?.12*s*s*NMDEG:kr,kr]};}

// ---------- implants that are drawn but never calculated ----------
// each: entry and tip in the frame of the level it starts from, for the left side. mid = in the midline. rod = its head joins the rod on that side
const EXTRA={
 odo1:{name:'One front screw up the peg',at:'C2',list:[{mid:1,e:[0,-7.8,6.9],to:[0,18,1],len:28,dia:4}],lag:1},
 odo2:{name:'Two front screws up the peg',at:'C2',list:[{e:[3,-7.8,6.7],to:[2.1,17,1.5],len:27,dia:3.5}],lag:1},
 c1bar:{name:'Bar behind C1',at:'C1',list:[]},
 is:{name:'Iliosacral screws into S1',at:'S1',list:[{e:[76,-1,-20],to:[0,-8,-13],len:74,dia:7}],lag:1},
 s2ai:{name:'S2-alar-iliac screws',at:'S1',rod:1,list:[{e:[27,-37,-41],to:[53,-48,-11.8],len:55,dia:8}]},
 iliac:{name:'Iliac screws',at:'S1',rod:1,list:[{e:[40,-30,-70],to:[74.2,-30,24],len:90,dia:8}]}
};
function extras(st){const o=[];for(const k of st.ex||[]){const t=EXTRA[k];if(!t||t.at!==st.level||!typeOf(st.type).na)continue;for(const q of t.list)for(const sg of q.mid?[1]:[1,-1]){const m=p=>[sg*p[0],p[1],p[2]],e=m(q.e),d=unit(sub(m(q.to),e));o.push({k,side:q.mid?'':sg>0?'L':'R',entry:e,dir:d,tip:add(e,mul(d,q.len)),len:q.len,dia:q.dia,lag:!!t.lag,rod:!!t.rod});}}return o;}
// what an approach needs: the region it covers and its implants
function plan(st,d){const f0=NAMES.indexOf(st.level);let hi=NAMES.indexOf(st.top),lo=NAMES.indexOf(st.bot);const need=n=>{const i=NAMES.indexOf(n);hi=Math.max(hi,i);lo=Math.min(lo,i);};
 for(const n in d.lv||{})need(n);if(d.rel){hi=Math.max(hi,Math.min(NAMES.length-1,f0+d.rel[0]));lo=Math.min(lo,Math.max(0,f0-d.rel[1]));}if(d.facet||d.sup==='disc'||d.sup==='cage'){hi=Math.max(hi,f0+1);lo=Math.min(lo,Math.max(0,f0-1));}
 return {top:NAMES[hi],bot:NAMES[lo],support:d.sup||'none',plate:!!d.plate,ex:(d.ex||[]).slice(),
  screws(){const s={},put=(n,t)=>{for(const q of 'LR')s[n+q]=defaultScrew(IX[n],q,t&&TECH[n]&&TECH[n][t]?t:'');};const f=IX[st.level];
   if(d.rel){for(let k=1;k<=d.rel[0];k++)if(f+k<L.length)put(L[f+k].n,d.t);for(let k=1;k<=d.rel[1];k++)if(f-k>=0)put(L[f-k].n,d.t);if(d.rel[2])Object.assign(s,Object.fromEntries('LR'.split('').map(q=>[st.level+q,{...defaultScrew(f,q),len:Math.min(40,defaultScrew(f,q).len)}])));}
   if(d.facet)for(const i of [f+1,f])if(L[i]&&TECH[L[i].n]&&TECH[L[i].n].facet)put(L[i].n,'facet');
   for(const n in d.lv||{})put(n,d.lv[n]);return s;}};}

// ---------- finite elements ----------
function cholesky(K,n){for(let j=0;j<n;j++){let s=K[j*n+j];for(let k=0;k<j;k++)s-=K[j*n+k]**2;
  if(!(s>0))throw new Error('Model is not solvable for this construct');
  const d=K[j*n+j]=Math.sqrt(s);for(let i=j+1;i<n;i++){let t=K[i*n+j];for(let k=0;k<j;k++)t-=K[i*n+k]*K[j*n+k];K[i*n+j]=t/d;}}}
function back(K,n,f){const x=Float64Array.from(f);for(let i=0;i<n;i++){let s=x[i];for(let k=0;k<i;k++)s-=K[i*n+k]*x[k];x[i]=s/K[i*n+i];}
  for(let i=n-1;i>=0;i--){let s=x[i];for(let k=i+1;k<n;k++)s-=K[k*n+i]*x[k];x[i]=s/K[i*n+i];}return x;}
// relative motion of b against a at point c, in frame R: 6x12 matrix
function bmat(pa,pb,c,R){const M=new Float64Array(72), ax=[[1,0,0],[0,1,0],[0,0,1]];
 for(let k=0;k<3;k++){const e=ax[k];
  const tb=mtv(R,e), rb=mtv(R,cross(e,sub(c,pb))), ra=mtv(R,cross(e,sub(c,pa)));
  for(let r=0;r<3;r++){M[r*12+k]=-tb[r];M[r*12+3+k]=-ra[r];M[r*12+6+k]=tb[r];M[r*12+9+k]=rb[r];
   M[(r+3)*12+3+k]=-tb[r];M[(r+3)*12+9+k]=tb[r];}}
 return M;}

function springs(st, G, mode, stage){ // mode 0 flex,1 ext,2 lateral,3 axial; stage: 'intact' | 'reduce' | 'load'
 const out=[], f=G.f, inj=stage!=='intact', fr=st.frac, dk=DISC[st.type];
 // The 10 Nm ranges set the stiffness: k = M / angle
 for(const j of G.J){
  if(j.kind==='body'){
   const s=inj?fr.com/100:0, sup=stage==='load'?st.support:'none';
   const lg=(a,b)=>a*Math.pow(b/a,s);
   const nk=neck(f);
   let ka=lg(6000,60)*(nk?.5:1), kr=lg(150,.25)*NMDEG*(nk?.2:1), ks=lg(3000,40)*(nk?.5:1), sh=0;
   if(inj)sh=-(L[f].d/2)*.7*s*clamp((fr.ant-fr.post)/40,0,1);
   if(sup==='cement'){ka=Math.max(ka,1200);kr=Math.max(kr,12*NMDEG);ks=Math.max(ks,500);sh*=.3;}
   if(sup==='cage'){ka=2e4;kr=400*NMDEG;ks=5e3;sh=0;} // the cage itself is rigid; it can move against the endplates
   out.push({...j,c:add(j.c,mv(j.R,[0,0,sh])),D:[ks,ka,ks,kr,kr,kr]});continue;}
  const v=L[j.li], r=v.rom, k=(m)=>(v.mo||10)/r[m]*NMDEG;
  const sag=mode===1?1:0, above=j.li===f+1, below=j.li===f;
  if(j.kind==='disc'){
   if(stage==='load'&&(st.support==='cage'&&(above||below)||st.support==='disc'&&above)){out.push(contact(j,mode));continue;}
   let q=1; if(inj&&above)q=dk[0]; if(inj&&below)q=dk[1];
   if(st.type==='B3'&&inj&&above)q=mode===1?.05:.5;          // anterior band torn: opens in extension
   const lum=v.reg==='l'?1:v.reg==='c'?.6:1.3;
   out.push({...j,D:[(v.mo?90:180)*q,1100*lum*Math.max(q,.35),(v.mo?90:180)*q,(1-POST[sag])*k(sag)*q,(1-POST[3])*k(3)*q,(1-POST[2])*k(2)*q]});
  }else{
   let q=1; if(inj&&above)q=PLCF[fr.plc]; if(inj&&(st.lami)&&(above||below))q*=.55;
   out.push({...j,D:[120*q,25*q,150*q,POST[sag]*k(sag)*q,POST[3]*k(3)*q,POST[2]*k(2)*q]});
  }
 }
 // Under anaesthesia and within the neutral zone the tissues resist far less than at 10 Nm
 if(stage==='reduce')for(const s of out)s.D=s.D.map(x=>x*.3);
 return out;
}
// a side where every screw crosses a joint needs no rod
const rodded=(st,side)=>L.some((v,i)=>st.screws[v.n+side]&&mateOf(i,st.screws[v.n+side])<0);
function implants(st, G, B){ // screw heads become extra bodies; returns extra bodies and springs
 const X=[], S=[], heads={L:[],R:[]}, bf0=st.bmd/.9;
 for(const side of 'LR')G.B.forEach((b,bi)=>{ if(b.kind!=='v')return;
  const s=st.screws[L[b.li].n+side]; if(!s)return;
  const g=screwGeom(b.li,side,s), w=q=>add(B[bi].p,mv(B[bi].R,q));
  const dir=mv(B[bi].R,g.dir), up=mv(B[bi].R,[0,1,0]), xx=unit(cross(up,dir)), yy=cross(dir,xx);
  const id=G.B.length+X.length; X.push({kind:'head',li:b.li,side,p:w(g.head),R:B[bi].R,on:bi});
  const bf=bf0*(s.cem?1.6:1), core=coreAt(s,5), I=Math.PI*core**4/64, ck=checkScrew(b.li,side,s);
  const hold=clamp(1-ck.breach/6,.3,1)*(st.worn?.2:1);      // breached screws hold less; worn = what if every screw had worked loose
  const kb=6*NMDEG*bf*(s.dia/6)*(s.len/40)*hold, ks=110e3*I/12;
  const kr=1/(1/kb+1/ks), ball=1/(1/kr+1/(8*NMDEG)), hd=headOf(st,s); // a polyaxial head gives way in every direction, a uniplanar head only from side to side
  S.push({kind:'screw',a:bi,b:id,li:b.li,side,c:w(add(g.entry,mul(g.dir,5))),R:cols(xx,yy,dir),
   D:[400*bf*hold,400*bf*hold,1000*bf*hold,hd==='poly'?ball:kr,hd==='mono'?kr:ball,hd==='poly'?ball:kr],s,ck,core});
  const m=mateOf(b.li,s);if(m>=0){const mi=B.findIndex(q=>q.kind==='v'&&q.li===m),half=6*NMDEG*bf*(s.dia/6)*(s.len/2/40)*hold*FJ; // a screw across a joint holds two vertebrae at once
   S.push({kind:'joint',a:mi,b:bi,li:b.li,side,c:w(add(g.entry,mul(g.dir,s.len*.5))),R:cols(xx,yy,dir),D:[300*bf*hold*FJ,300*bf*hold*FJ,500*bf*hold*FJ,half,half,half],s,ck,core});}
  heads[side].push(id);
 });
 for(const q of 'LR')if(!rodded(st,q))heads[q]=[];
 const m=ROD[st.rod], r=st.rodD/2, A=Math.PI*r*r, I=Math.PI*r**4/4, all=k=>X[k-G.B.length];
 for(const side of 'LR'){const h=heads[side];for(let i=1;i<h.length;i++){
  const a=all(h[i-1]), b=all(h[i]), ax=sub(b.p,a.p), Ln=len(ax), y=unit(ax), z=unit(cross([1,0,0],y)), x=cross(y,z);
  S.push({kind:'rod',a:h[i-1],b:h[i],lo:a.li,hi:b.li,side,Ln,c:mul(add(a.p,b.p),.5),R:cols(x,y,z),
   D:[12*m.E*I/Ln**3,m.E*A/Ln,12*m.E*I/Ln**3,m.E*I/Ln,m.E*I/1.3/Ln,m.E*I/Ln],r,I,A});}}
 if(st.cross){const ls=[...new Set(X.filter(q=>q.side==='L').map(q=>q.li))].filter(l=>X.some(q=>q.side==='R'&&q.li===l));
  const hi=ls.filter(l=>l>G.f)[0], lo=ls.filter(l=>l<G.f).pop();
  for(const l of [lo,hi])if(l!==undefined){const a=X.findIndex(q=>q.side==='R'&&q.li===l), b=X.findIndex(q=>q.side==='L'&&q.li===l);
   const pa=X[a].p,pb=X[b].p,Ln=len(sub(pb,pa)),y=unit(sub(pb,pa)),z=[0,0,1],x=unit(cross(y,z)),zz=cross(x,y),Ic=Math.PI*2.5**4/4;
   S.push({kind:'cross',a:a+G.B.length,b:b+G.B.length,li:l,Ln,c:mul(add(pa,pb),.5),R:cols(x,y,zz),D:[12*110e3*Ic/Ln**3,110e3*19/Ln,12*110e3*Ic/Ln**3,110e3*Ic/Ln,85e3*Ic/Ln,110e3*Ic/Ln]});}}
 const fp=frontPlate(st,G,B,G.B.length+X.length);return {X:X.concat(fp.X),S:S.concat(fp.S)};
}
function assemble(P,S){const N=(P.length-1)*6,K=new Float64Array(N*N);
 for(const s of S){s.M=bmat(P[s.a],P[s.b],s.c,s.R);const ix=[];for(let k=0;k<6;k++)ix.push((s.a-1)*6+k);for(let k=0;k<6;k++)ix.push((s.b-1)*6+k);s.ix=ix;
  for(let i=0;i<12;i++){if(ix[i]<0)continue;for(let j=0;j<12;j++){if(ix[j]<0)continue;let t=0;for(let r=0;r<6;r++)t+=s.M[r*12+i]*s.D[r]*s.M[r*12+j];K[ix[i]*N+ix[j]]+=t;}}}
 cholesky(K,N);return {K,N};}
const relOf=(s,u)=>{const e=new Float64Array(6);for(let r=0;r<6;r++)for(let i=0;i<12;i++)if(s.ix[i]>=0)e[r]+=s.M[r*12+i]*u[s.ix[i]];return e;};
const force=(s,u)=>{const e=relOf(s,u);return e.map((x,r)=>s.D[r]*(x-(s.e0?s.e0[r]:0)));};
const rotOf=(u,b)=>b===0?[0,0,0]:[u[(b-1)*6+3],u[(b-1)*6+4],u[(b-1)*6+5]];

// rebuild the column from joint motions, so that large corrections stay rigid
function move(G,B,u,scale){const k=scale||1, out=[{...B[0]}], Q=[I3.slice()];
 const chain=G.J.filter(j=>j.kind!=='post');
 for(const j of chain){const a=j.a,b=j.b,c=j.c, ua=a?Array.from(u.slice((a-1)*6,a*6)):[0,0,0,0,0,0], ub=Array.from(u.slice((b-1)*6,b*6));
  const ta=add(ua.slice(0,3),cross(ua.slice(3),sub(c,B[a].p))), tb=add(ub.slice(0,3),cross(ub.slice(3),sub(c,B[b].p)));
  const dt=mul(sub(tb,ta),k), dr=mul(sub(ub.slice(3),ua.slice(3)),k);
  const Qb=mm(Q[a],rot(dr)), cn=add(out[a].p,mv(Q[a],sub(c,B[a].p)));
  Q[b]=Qb; out[b]={...B[b],p:add(add(cn,mv(Q[a],dt)),mv(Qb,sub(B[b].p,c))),R:mm(Qb,B[b].R)};}
 return out;}
function rejoin(G,B){ // recompute joint centres for moved bodies
 const J=G.J.map(j=>{const a=B[j.a],b=B[j.b],v=L[j.li];
  if(j.kind==='body'){const base=add(a.p,mv(a.R,[0,0,0]));return {...j,R:a.R,c:mul(add(base,b.p),.5)};}
  const top=mv(b.R,[0,-v.h/2-v.disc/2,0]);return {...j,R:a.R,c:add(b.p,top)};});
 return {B,J,f:G.f};}

function romOf(st, stage, B0, M){ // range of motion across the injured zone (vertebra above to vertebra below)
 const out={}, hi=st.zone[1], lo=st.zone[0], cases={flex:[0,[1,0,0]],ext:[1,[-1,0,0]],lat:[2,[0,0,1]],ax:[3,[0,1,0]]};
 const G=rejoin(st.G,B0), imp=stage==='intact'?{X:[],S:[]}:implants(st,G,B0);
 const P=B0.map(b=>b.p).concat(imp.X.map(b=>b.p));
 for(const c in cases){const [mode,ax]=cases[c], S=springs(st,G,mode,stage).concat(imp.S), F=assemble(P,S), f=new Float64Array(F.N), top=B0.length-1;
  for(let k=0;k<3;k++)f[(top-1)*6+3+k]=M*1000*ax[k];
  const u=back(F.K,F.N,f), a=rotOf(u,B0.findIndex(b=>b.li===hi&&b.kind==='v')), b=rotOf(u,B0.findIndex(b=>b.li===lo&&b.kind==='v'));
  out[c]=Math.abs(dot(sub(a,b),ax))*R2D; (out.u=out.u||{})[c]=u;}
 out.fe=out.flex+out.ext;return out;}

function pullout(s,ck,bmd){ // anchored on 346 N for a 6 x 40 mm screw at 0.39 g/cm2 (Takigawa 2007)
 return 346*Math.pow(bmd/.39,1.5)*(s.dia/6)*(s.len/40)*(s.cem?2.2:1)*clamp(1-ck.breach/6,.3,1)*(ck.hold||1)*grip(s);}

// peak head-to-foot load at which a pedicle screw worked loose when the load rose slowly over a few thousand cycles:
// 334 N for a 6 mm screw (Viezens 2021), more with diameter (+36% at 8 to 10 mm), 60% of normal below 80 mg/cm3 (Weiser 2017), about 1.9 times with cement (Bostelmann 2017).
// those studies used CT density; the slider is a DXA value, so 0.94 and 0.77 g/cm2 (normal and osteoporosis limits) stand for 120 and 80 mg/cm3
const fatigue=(s,ck,bmd)=>334*clamp(1+(bmd-.855)*2.94,.3,1.25)*Math.pow(s.dia/6,.76)*(s.cem?1.9:1)*clamp(1-ck.breach/6,.3,1);
// load that breaks an endplate under a cage: 1764 N in lumbar bodies (Kwon 2016), 720 N in the neck (Lu 2019); in between by endplate area. Falls with bone density, assumed in proportion
const plateCap=(li,bmd)=>{const v=L[li],a=v.w*v.d;return (v.reg==='c'?720:Math.max(720,1764*a/1518))*bmd/.94;};
// ---------- C1 to C2 with a broken peg or a torn transverse ligament: motion only ----------
// how much the injury adds to normal motion is taken from Daniel 2017 (320, 429 and 120%); what the screws then leave is worked out
const LOOSE12=[3.2,4.29,1.2];
function motion12(st,G){const a=IX.C1,b=IX.C2;if(a===undefined||b===undefined)return null;
 const run=(q,imp)=>{const P=G.B.map(x=>x.p).concat(imp.X.map(x=>x.p)),o={},cs={flex:[0,[1,0,0]],ext:[1,[-1,0,0]],lat:[2,[0,0,1]],ax:[3,[0,1,0]]};
  for(const c in cs){const [mode,ax]=cs[c],k=mode<2?0:mode-1,S2=springs({...st,type:'A4',frac:{...BLANK},support:'none'},G,mode,'intact').map(s=>s.li===a?{...s,D:s.D.map((x,i)=>i<3?(q?x*.1:x):x/(q?q[i===3?0:i===5?1:2]:1))}:s).concat(imp.S);
   const F=assemble(P,S2),f=new Float64Array(F.N),tp=G.B.length-1;for(let i=0;i<3;i++)f[(tp-1)*6+3+i]=1500*ax[i];const u=back(F.K,F.N,f),x=rotOf(u,G.B.findIndex(z=>z.li===a&&z.kind==='v')),y=rotOf(u,G.B.findIndex(z=>z.li===b&&z.kind==='v'));o[c]=Math.abs(dot(sub(x,y),ax))*R2D;}
  o.fe=o.flex+o.ext;return o;};
 const no={X:[],S:[]},i0=run(null,no),i1=run(LOOSE12,no),joins=['L','R'].some(q=>{const l=['C0','C1','C2','C3','C4'].filter(n=>st.screws[n+q]),t=st.screws['C2'+q];return t&&t.tech==='ta'||l.some(n=>n==='C0'||n==='C1')&&l.some(n=>n!=='C0'&&n!=='C1');}),fx=joins?run(LOOSE12,implants(st,G,G.B)):null;
 const pc=o=>({fe:o.fe/i0.fe*100,lat:o.lat/i0.lat*100,ax:o.ax/i0.ax*100});return {intact:i0,injured:i1,fixed:fx,pInjured:pc(i1),pFixed:fx&&pc(fx)};}
// share of the daily load carried at each part of the spine
const carry=f=>{const n=L[f].n,k=+n.slice(1);return n[0]==='C'?.2:n[0]==='T'&&k<5?.5:n[0]==='T'&&k<9?.75:1;};
// a rigid movement in the frame of one vertebra: turn by r (degrees) about the point o, then shift by t
const D0=[0,0,0], turnOf=m=>m&&m.r?mm(rot([0,m.r[1]*D2R,0]),mm(rx(m.r[0]*D2R),rot([0,0,m.r[2]*D2R]))):I3;
const shift=(m,p)=>m?add(add(mv(turnOf(m),sub(p,m.o||D0)),m.o||D0),m.t||D0):p;
const ride=(home,m,b)=>m&&(m.t||m.r)?{...b,p:add(home.p,mv(home.R,shift(m,mtv(home.R,sub(b.p,home.p))))),R:mm(mm(home.R,turnOf(m)),mm([home.R[0],home.R[3],home.R[6],home.R[1],home.R[4],home.R[7],home.R[2],home.R[5],home.R[8]],b.R))}:b;
// a fracture that is only drawn: the bones are moved as set, the screws are checked against the bone, and nothing is calculated
function outline(st){const t=typeOf(st.type), f=IX[st.level], m=st.mv||FX.start(st.type), mo=t.move(L[f],m.d,m.a,m.bl), G=stack({...st,frac:{...BLANK}},false), home=mid(G.B,f), up=mo.up||mo.self;
 const B=G.B.map(b=>b.li>f?ride(home,up,b):b.li===f?ride(home,mo.self,b):b), Fr=front(st), ex=extras(st), any=Object.keys(st.screws).length>0||!!Fr||ex.length>0||(st.ex||[]).includes('c1bar'), screws=[];
 L.forEach((v,li)=>{for(const side of 'LR'){const s=st.screws[v.n+side];if(s)screws.push({id:v.n+side,li,side,use:0,useBend:0,ck:checkScrew(li,side,s),near:nearby(li,side,s,st.high)});}});
 const ls=[...new Set(screws.map(s=>s.li))], sp=side=>{const a=screws.filter(s=>s.side===side).map(s=>s.li);return a.some(x=>x>f)&&a.some(x=>x<f);};
 const c12=t.c12?motion12(st,G):null;
 return {c12,na:t,why:t.why,move:mo,home,intact:G.B,pre:B,red:B,loaded:B,bend:()=>B,f,rodSeg:[],screws,any,front:Fr,extras:ex,spans:sp('L')||sp('R'),up:ls.filter(l=>l>f).length,down:ls.filter(l=>l<f).length,index:ls.includes(f),span:ls.length?Math.max(...ls)-Math.min(...ls):0,canal:{pre:0,red:0},verdict:'Not assessed',checks:[],score:null};}
function solve(st){
 if(typeOf(st.type).na)return outline(st);
 st={...st}; const f=IX[st.level], Fr=front(st), plated=!!(Fr&&Fr.plate); st.zone=[Math.max(0,f-1),Math.min(L.length-1,f+1)];
 const [zl,zh]=st.zone; st.zone=jointOnly(st)?[f,zh]:st.zone; const any=Object.keys(st.screws).length>0||plated;
 const G0=stack(st,false); st.G=G0; const intact=G0.B;
 const pre=stack({...st,posture:0},true), G=stack(st,true); st.G=G;
 const res={pre:pre.B,intact,f,rodSeg:[],screws:[],front:Fr,frontScrews:[],plate:null};
 // --- 1. reduction: rods are contoured to the planned angle and screws are drawn to them ---
 let red=G.B, s1=null;
 const lv=side=>G.B.filter(b=>b.kind==='v'&&st.screws[L[b.li].n+side]).flatMap(b=>{const m=mateOf(b.li,st.screws[L[b.li].n+side]);return m>=0?[b.li,m]:[b.li];});
 const whole=DISCY[st.type]&&st.frac.com<=15; // the body below the injured disc is sound enough to be the lower end
 const spans=side=>{const a=lv(side);return a.some(x=>x>f)&&a.some(x=>x<f||whole&&x===f);};
 res.spans=spans('L')||spans('R')||plated;
 if(any){
  const imp=implants(st,G,G.B), S=springs(st,G,1,'reduce').concat(imp.S), P=G.B.map(b=>b.p).concat(imp.X.map(b=>b.p));
  const loads=[];
  let led=false;for(const side of 'LR'){ if(Fr||!spans(side)||!rodded(st,side))continue;led=true;
   const near=imp.S.filter(s=>s.kind==='rod'&&s.side===side&&s.hi>=f&&s.lo<=f&&s.hi>s.lo);
   const tot=near.reduce((a,s)=>a+s.Ln,0);
   near.forEach(s=>{const q=s.Ln/tot; s.e0=new Float64Array(6);
    s.e0[1]=st.distract*q; s.e0[3]=-st.plan*D2R*q;
    const lean=-(st.side||0)*D2R*q, x=mtv(mid(G.B,f).R,sub(s.c,mid(G.B,f).p))[0]; s.e0[5]=lean; s.e0[1]+=lean*x; // sideways: contour both rods, lengthen one side and shorten the other
    if(s.hi>f){const t=mtv(s.R,mv(mid(G.B,f).R,[-st.frac.tlat,0,-st.frac.tap]));s.e0[0]+=t[0];s.e0[2]+=t[2];}});
  }
  if(!led&&res.spans){ // a cage, or screws without rods: the bones are set by distraction and positioning first, not beyond normal, and the implants then hold them unstressed
   const room=(cobb(G.B,zh,zl)-cobb(intact,zh,zl)),turn=st.plan>0?Math.min(st.plan,Math.max(0,room)):st.plan; for(const s of S)if(imp.S.includes(s))s.D=s.D.map(x=>x*1e-4);
   const a=G.B.findIndex(b=>b.kind==='v'&&b.li===(st.support==='disc'||f<1?f:f-1)),b=G.B.findIndex(q=>q.kind==='v'&&q.li===f+1),R=mid(G.B,f).R,k=60*NMDEG;
   S.push({kind:'tool',a,b,c:mul(add(P[a],P[b]),.5),R,D:[3000,3000,3000,k,k,k],e0:Float64Array.from([-st.frac.tlat,st.distract,-st.frac.tap,-turn*D2R,0,-(st.side||0)*D2R])});}
  const F=assemble(P,S), fv=new Float64Array(F.N);
  for(const s of S)if(s.e0)for(let i=0;i<12;i++)if(s.ix[i]>=0)for(let r=0;r<6;r++)fv[s.ix[i]]+=s.M[r*12+i]*s.D[r]*s.e0[r];
  const u=back(F.K,F.N,fv); red=move(G,G.B,u); s1={S,u};
 }
 res.red=red;
 // --- 2. daily load on the reduced spine ---
 const Gr=rejoin(G,red), imp=implants(st,Gr,red), S=springs(st,Gr,-1,'load').concat(imp.S), P=red.map(b=>b.p).concat(imp.X.map(b=>b.p));
 const F=assemble(P,S), fv=new Float64Array(F.N), bw=st.weight/75*carry(f), ld=LOADS[st.load], vs=red.map((b,i)=>i).filter(i=>red[i].kind==='v');
 for(let k=1;k<vs.length;k++){const a=vs[k-1],b=vs[k],d=mul(unit(sub(red[a].p,red[b].p)),ld.P*bw);
  for(let i=0;i<3;i++){fv[(b-1)*6+i]+=d[i];if(a)fv[(a-1)*6+i]-=d[i];}}
 fv[(red.length-2)*6+3]+=ld.M*bw*1000;
 const u=back(F.K,F.N,fv);
 res.loaded=move(Gr,red,u); res.u=u; res.Gr=Gr;
 // --- implant forces: daily load + half of the reduction force (the rest is assumed to relax) ---
 const m=ROD[st.rod];
 res.ends=S.filter(s=>s.cage).map(s=>{const q=force(s,u),F=Math.max(0,-q[1]);const lo=s.li-1;return {F,li:lo,cap:Math.min(plateCap(lo,st.bmd),plateCap(s.li,st.bmd))};});res.maxEnd=Math.max(0,...res.ends.map(e=>e.F/e.cap));
 S.forEach((s,i)=>{if(s.kind==='fplate'){const q=force(s,u),g=s.q,e=s.Ln/2,m1=Math.max(Math.abs(q[3]+q[2]*e),Math.abs(q[3]-q[2]*e)),m2=Math.max(Math.abs(q[5]+q[0]*e),Math.abs(q[5]-q[0]*e)),sig=m1/(g.b*g.t**2/6)+m2/(g.t*g.b**2/6)+Math.abs(q[1])/(g.b*g.t);res.plate={stress:sig,use:sig/ROD.Ti.lim,lo:s.lo,hi:s.hi};return;}
  if(s.kind==='fscrew'){const q=force(s,u),g=s.q,cap=pullout({dia:g.dia,len:g.len},{breach:0},st.bmd),pull=Math.max(0,q[2])/2+Math.abs(q[4])/(2*g.e),shear=Math.hypot(q[0],q[1])/2+Math.abs(q[5])/(2*g.e),capSide=cap*250/346/3;res.frontScrews.push({li:s.li,pull,cap,shear,capSide,use:Math.max(pull/cap,shear/capSide)});return;}
  if(s.kind!=='rod'&&s.kind!=='screw'&&s.kind!=='joint')return;
  const q=force(s,u); if(s1){const o=s1.S.find(t=>t.kind===s.kind&&t.side===s.side&&(s.kind==='rod'?t.lo===s.lo&&t.hi===s.hi:t.li===s.li));if(o){const g=force(o,s1.u);for(let r=0;r<6;r++)q[r]+=.5*g[r];}}
  if(s.kind==='rod'){let mx=0;for(const e of [-1,1])mx=Math.max(mx,Math.hypot(q[3]+e*q[2]*s.Ln/2,q[5]-e*q[0]*s.Ln/2));
   const sig=mx*s.r/s.I+Math.abs(q[1])/s.A;res.rodSeg.push({side:s.side,lo:s.lo,hi:s.hi,moment:mx/1000,stress:sig,use:sig/m.lim});}
  else{const Z=Math.PI*s.core**3/32, sig=Math.hypot(q[3],q[4])/Z, pull=Math.max(0,-q[2]), cap=pullout(s.s,s.ck,st.bmd), side=Math.hypot(q[0],q[1]), capSide=cap*250/346/3; // 250 N loosened half of 6 x 40 mm screws at 0.39 g/cm2 within 30 cycles (Takigawa 2007); a third is taken as tolerable for repeated load
   const z={id:L[s.li].n+s.side,li:s.li,side:s.side,moment:Math.hypot(q[3],q[4])/1000,stress:sig,useBend:sig/SCREW_LIM,pull,cap,shear:side,capSide,fat:L[s.li].reg==='c'||L[s.li].reg==='s'?null:side/fatigue(s.s,s.ck,st.bmd),usePull:Math.max(pull/cap,side/capSide),ck:s.ck,use:Math.max(sig/SCREW_LIM,pull/cap,side/capSide)},o=res.screws.findIndex(t=>t.id===z.id);if(o<0)res.screws.push(z);else if(z.use>res.screws[o].use)res.screws[o]=z;}
 });
 // --- alignment ---
 const h=(B)=>{const v=L[f], a=mid(B,f), g=B.find(b=>b.kind==='frag'), at=z=>{const t=mtv(a.R,sub(add(g.p,mv(g.R,[0,0,z])),a.p));return (t[1]+v.h/2)/v.h*100;};
  return {ant:at(v.d/2),post:at(-v.d/2),wedge:(tilt(g.R)-tilt(a.R))*R2D};};
 const slip=B=>{const j=mid(B,zh),g=B.find(b=>b.kind==='frag'),t=mtv(g.R,sub(j.p,g.p)),i=mtv(intact.find(b=>b.kind==='frag').R,sub(mid(intact,zh).p,intact.find(b=>b.kind==='frag').p));
   // compare the lower-endplate centre of the vertebra above with the upper endplate below
   const c=mtv(g.R,sub(add(j.p,mv(j.R,[0,-L[zh].h/2,0])),g.p));return Math.hypot(c[0],c[2]);};
 res.k={norm:cobb(intact,zh,zl),pre:cobb(pre.B,zh,zl),red:cobb(red,zh,zl),load:cobb(res.loaded,zh,zl)};
 res.lean={norm:lean(intact,zh,zl),pre:lean(pre.B,zh,zl),red:lean(red,zh,zl),load:lean(res.loaded,zh,zl)};
 res.h={pre:h(pre.B),red:h(red),load:h(res.loaded)}; res.slip={pre:slip(pre.B),red:slip(red)};
 res.correction=res.k.pre-res.k.red; res.loss=res.k.load-res.k.red; res.resid=res.k.red-res.k.norm;
 // canal: fragment is drawn back by ligamentotaxis when the posterior longitudinal ligament is likely intact
 const gain=clamp((res.h.red.post-res.h.pre.post)/Math.max(4,100-res.h.pre.post),0,1)*.5+clamp(res.correction/20,0,1)*.2;
 const pll=st.type==='C'?.3:st.type==='B2'?.7:1;
 res.canal={pre:st.frac.canal,red:st.support==='cage'?0:any?st.frac.canal*(1-gain*pll):st.frac.canal};
 // --- range of motion, 7.5 Nm pure moments ---
 const M=neck(f)||neck(zh)?1.5:7.5; const key=st.level+st.zone.join(); romOf.c=romOf.c||{};
 res.rom0=romOf.c[key]||(romOf.c[key]=romOf({...st,G:G0},'intact',intact,M));
 res.rom=romOf(st,'load',red,M); res.bend=k=>move(Gr,red,k>=0?res.rom.u.flex:res.rom.u.ext,Math.abs(k));
 res.pct={fe:res.rom.fe/res.rom0.fe*100,lat:res.rom.lat/res.rom0.lat*100,ax:res.rom.ax/res.rom0.ax*100};
 res.maxPct=Math.max(res.pct.fe,res.pct.lat,res.pct.ax);
 res.maxRod=Math.max(0,...res.rodSeg.map(r=>r.use)); res.maxBend=Math.max(0,...res.screws.map(r=>r.useBend)); res.maxPull=Math.max(0,...res.screws.map(r=>r.usePull)); res.maxFat=Math.max(0,...res.screws.map(r=>r.fat||0)); res.maxFront=Math.max(0,...res.frontScrews.map(r=>r.use));
 const ls=[...new Set(res.screws.map(s=>s.li))]; res.span=ls.length?Math.max(...ls)-Math.min(...ls):0;
 res.up=ls.filter(l=>l>f).length; res.down=ls.filter(l=>l<f).length; res.index=ls.includes(f); res.any=any;
 for(const s of res.screws)s.near=nearby(s.li,s.side,st.screws[s.id],st.high);
 res.score=scores(st,res); res.checks=checks(st,res); 
 const w=Math.max(...res.checks.map(c=>c.s)); // Unstable = the spine still moves or settles too much. At risk = held for now, but something else fails.
 res.verdict=any?(res.checks.some(c=>c.core&&c.s===2)?'Unstable':['Passes checks','Borderline','At risk'][w]):res.score.tlics>=5||res.maxPct>150?'Unstable':res.score.tlics===4||res.maxPct>120?'Borderline':'Passes checks';
 return res;
}
function scores(st,r){const t=st.type, fr=st.frac;
 if(neck(IX[st.level])){const morph=t==='C'?4:t[0]==='B'?3:(t==='A3'||t==='A4')?2:1, plc=fr.plc, ne={intact:0,root:1,complete:2,incomplete:3,cauda:3}[st.neuro], tl=morph+plc+ne;
  return {name:'SLIC',morph,plc,ne,tlics:tl,advice:tl<=3?'favours non-operative care':tl===4?'either approach':'favours surgery',lsc:null,ls:0};}
 const morph=t==='C'?3:t[0]==='B'?4:(t==='A3'||t==='A4')?2:1, plc=[0,2,3][fr.plc], ne=NEURO[st.neuro][1], tl=morph+plc+ne;
 const c=r.correction, lsc=[fr.com<30?1:fr.com<=60?2:3,fr.app,c<=3?1:c<10?2:3];
 return {name:'TLICS',morph,plc,ne,tlics:tl,advice:tl<=3?'favours non-operative care':tl===4?'either approach':'favours surgery',lsc,ls:lsc[0]+lsc[1]+lsc[2]};}
function checks(st,r){const lv=(x,a,b)=>x<a?0:x<b?1:2, o=[], p=x=>Math.round(x)+'%';
 // one level above and below a burst: cadaver studies found more motion than this model gives, so it never passes outright
 const held=st.support==='cement'||st.support==='cage'; // the broken body itself is supported
 const loose=r.any&&r.up<=1&&r.down<=1&&!neck(IX[st.level])&&['A3','A4','B2','C'].includes(st.type)&&!held;
 o.push({n:'Motion at the fracture',v:p(r.maxPct)+' of intact',s:Math.max(lv(r.maxPct,50,100),loose?1:0),t:loose?'below 50%. Likely underestimated: short constructs moved more in cadavers':'below 50%',core:true});
 if(r.plate){o.push({n:'Front plate stress',v:p(r.plate.use*100)+' of limit',s:lv(r.plate.use,.8,1),t:'below 80%'});o.push({n:'Front screw hold in bone',v:p(r.maxFront*100)+' of capacity',s:lv(r.maxFront,.5,1),t:'below 50%'});}
 if(r.screws.length){
  o.push({n:'Rod stress',v:p(r.maxRod*100)+' of limit',s:lv(r.maxRod,.8,1),t:'below 80%'});
  o.push({n:'Screw bending',v:p(r.maxBend*100)+' of limit',s:lv(r.maxBend,.8,1),t:'below 80%'});
  o.push({n:'Screw hold in bone',v:p(r.maxPull*100)+' of capacity',s:lv(r.maxPull,.5,1),t:'below 50%'});
  if(r.screws.some(s=>s.fat!==null))o.push({n:'Screw loosening with repeated load',v:p(r.maxFat*100)+' of the load that loosened screws',s:lv(r.maxFat,.5,1),t:'below 50%'});
 }
 if(r.ends.length)o.push({n:'Endplate under the cage',v:p(r.maxEnd*100)+' of breaking load',s:lv(r.maxEnd,.5,1),t:'below 50%'});
 o.push({n:'Settling under load',v:r.loss.toFixed(1)+'°',s:lv(r.loss,3,6),t:'below 3°',core:true});
 o.push({n:'Residual deformity',v:(r.resid>=0?'+':'')+r.resid.toFixed(0)+'° from normal',s:lv(Math.abs(r.resid),10,20),t:'within 10°'});
 {const x=Math.abs(r.lean.red);o.push({n:'Sideways tilt',v:Math.round(x)+'°'+(Math.round(x)?r.lean.red>0?' to the right':' to the left':''),s:lv(x,10,20),t:'below 10°'});}
 if(r.any){const short=r.up<=1&&r.down<=1, hi=r.score.ls>=7&&!held;
  if(r.score.lsc)o.push({n:'Load sharing score',v:r.score.ls+' of 9',s:hi?(short?2:1):0,t:'6 or less, or anterior support'});
  const b=r.screws.reduce((a,s)=>Math.max(a,s.ck.breach),0), an=r.screws.filter(s=>s.ck.anterior);
  if(r.screws.length)o.push({n:'Screw placement',v:b>0?b.toFixed(1)+' mm breach':an.length?an.map(s=>s.id).join(', ')+' tip out':'contained',s:b>=2?2:b>0||an.length?1:0,t:'no breach'});
  const nb=r.screws.map(s=>({id:s.id,...s.near})),near=k=>nb.filter(x=>x[k]!==null).sort((a,b)=>a[k]-b[k])[0];
  for(const [k,n] of [['va','Vertebral artery'],['nr','Nerve roots']]){const x=near(k);if(x)o.push({n,v:x[k]<0?`${x.id} screw touches it`:`${x[k].toFixed(1)} mm from the ${x.id} screw`,s:x[k]<0?2:x[k]<1?1:0,t:'1 mm or more. Generic path'});}
  if(!r.spans)o.push({n:'Construct',v:'does not bridge the fracture',s:2,t:'screws above and below',core:true});
 }
 return o;}
function compare(st){if(typeOf(st.type).na)return [];const body=st.support==='cement'?'cement':'none', f=IX[st.level], sound=DISCY[st.type]&&(st.frac.com<=15||st.support==='disc'), sup=sound?'disc':'cage', word=sound?'disc cage':'body cage', fits=front({...st,support:sup,plate:true});
 const rows=[['No fixation',0,0,0],['1 above, 1 below',1,1,0],['1 above, 1 below, plus fracture level',1,1,1],['2 above, 1 below',2,1,0],['2 above, 2 below',2,2,0],['2 above, 2 below, plus fracture level',2,2,1],['3 above, 3 below',3,3,0]]
 .map(c=>[...c,body,false]);
 if(fits){if(fits.plate)rows.push([`Front only: ${word} and plate`,0,0,0,sup,true]);rows.push([`Front and back: ${word}, 1 above, 1 below`,1,1,0,sup,false]);if(fits.plate)rows.push([`Front and back: ${word} and plate, 1 above, 1 below`,1,1,0,sup,true]);rows.push([`Front and back: ${word}, 2 above, 2 below`,2,2,0,sup,false]);}
 return rows.filter(c=>f+c[1]<L.length&&f-c[2]>=0).map(c=>{const s=construct(st.level,c[1],c[2],c[3]);
  return {name:c[0],up:c[1],down:c[2],index:!!c[3],support:c[4],plate:c[5],r:solve({...st,screws:s,support:c[4],plate:c[5],ex:[],joint:!!sound})};});}
function initial(){const t=TYPES.A4;return {top:'T6',bot:'S1',level:'L1',type:'A4',frac:pick(t),neuro:'intact',posture:20,plan:15,side:0,distract:2,screws:construct('L1',2,2,false),head:'mono',rod:'Ti',rodD:5.5,cross:false,support:'none',plate:false,ex:[],lami:false,high:false,worn:false,bmd:1.0,weight:75,load:'walking'};}
const BLANK={ant:0,post:0,com:0,app:1,canal:0,plc:0,ky:0,tap:0,tlat:0};
const pick=t=>t.na?{...BLANK}:({ant:t.ant,post:t.post,com:t.com,app:t.app,canal:t.canal,plc:t.plc,ky:t.ky,tap:t.tap,tlat:t.tlat});
setRange('T6','S1');
root.Spine={artery,nroot,nearby,VA_R,fatigue,plateCap,motion12,HEADS,coreOf,coreAt,pitchOf,pitch0,grip,headOf,pullout,EXTRA,extras,plan,front,jointOnly,plateEnd,rodded,TECH,techs,techOf,mateOf,beside,L,ALL,NAMES,base,solids,setRange,range:()=>range,breakable,assessable,typesAt,typeOf,firstType,startMove:FX.start,shift,turnOf,neck,size,channel,fromEnds,pathOf,crossings,boneOf,setPatient,IX,TYPES,ROD,LOADS,NEURO,FRACTURABLE,SCREW_LIM,solve,compare,construct,cobb,defaultScrew,converge,fitLen,screwGeom,checkScrew,initial,pick,stack,mid,v:{add,sub,mul,mv,mtv,unit,cross,len,dot,mm,rot}};
if(typeof module!=='undefined')module.exports=root.Spine;
})(typeof window!=='undefined'?window:globalThis);
