/* Vertebra shapes: each bone is a smooth blend of simple solids (a distance field) turned into a mesh. */
(function(root){
'use strict';
const L=Spine.L, smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;}, smax=(a,b,k)=>-smin(-a,-b,k);
// capsule between two points; q squashes the axes to make flat or oval bars
function cap(x,y,z,a,b,r,q){const sx=q?q[0]:1,sy=q?q[1]:1,sz=q?q[2]:1;
 const px=(x-a[0])/sx,py=(y-a[1])/sy,pz=(z-a[2])/sz,dx=(b[0]-a[0])/sx,dy=(b[1]-a[1])/sy,dz=(b[2]-a[2])/sz;
 const t=Math.max(0,Math.min(1,(px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz||1)));
 return (Math.hypot(px-t*dx,py-t*dy,pz-t*dz)-r)*Math.min(sx,sy,sz);}
function body(li){const v=L[li],b=v.d/2,a=v.w/2,H=v.h/2;
 return (x,y,z)=>{const n=Math.min(1,Math.abs(y)/H),w=1-.1*(1-n*n),dent=z<0?(v.reg==='c'?1.4:3.2)*Math.exp(-(x*x)/90):0;
  const q=Math.pow(Math.pow(Math.abs(x)/(a*w),2.3)+Math.pow(Math.abs(z-(z<0?-dent*.6:0))/(b*w),2.3),1/2.3);
  return smax((q-1)*Math.min(a,b),Math.abs(y)-H+(v.reg==='c'?.7:1.3)*Math.max(0,1-q*q),v.reg==='c'?1.4:2.2);};}
function spine(li){const v=L[li],b=v.d/2,h=v.h; // spinous process: root and tip
 if(v.n==='S1')return [[0,-4,-b-22],[0,-10,-b-30]];
 if(v.n==='C0')return [[0,2,-34],[0,5,-39]];
 if(v.n==='C1')return [[0,1,-28],[0,1,-31]];
 if(v.n==='C2')return [[0,-5,-b-20],[0,-9,-b-33]];
 if(v.n==='C7')return [[0,-3,-b-19],[0,-9,-b-41]];
 if(v.reg==='c')return [[0,-3,-b-18],[0,-7,-b-29]];
 if(v.reg==='l')return [[0,-h*.22,-b-25],[0,-h*.38,-b-49]];
 const k=v.n==='T12'?.45:v.n==='T11'?.7:v.n==='T1'?.35:v.n==='T2'?.6:1.05;return [[0,-h*.25,-b-22],[0,-h*k-4,-b-44]];}
function arch(li){const v=L[li],b=v.d/2,h=v.h,px=v.cw+v.pw/2,py=h*.18,[s0,s1]=spine(li),lum=v.reg==='l',tx=lum?v.w/2+17:v.n==='T12'?v.w/2+4:v.w/2+11;
 return (x,y,z)=>{const X=Math.abs(x);
  let d=cap(X,y,z,[px,py,-b+5],[px,py,-b-13],1,[v.pw/2,v.ph/2,3]);
  d=smin(d,cap(X,y,z,[px+1,py,-b-14],[px+(lum?1.5:0),h/2+6,-b-15],4.6),5);
  d=smin(d,cap(X,y,z,[px-1,py-3,-b-16],[px-3,-h/2-7,-b-20],4.4),5);
  d=smin(d,cap(X,y,z,[px-1,py-4,-b-16],[1,s0[1],s0[2]],3,[1,2.3,1]),4);
  d=smin(d,cap(X,y,z,[px+1,py,-b-13],[tx,py+(lum?1:2),-b-(lum?16:24)],lum?3.1:3.8,[1,1.35,1]),5);
  d=smin(d,cap(X,y,z,s0,s1,lum?2.4:2.6,[1,lum?3.4:2,1]),4);
  const cz=(z+b+8.5)/8.3,cx=x/v.cw;                       // vertebral canal
  if(z<-b+.5)d=smax(d,-(Math.hypot(cx,cz)-1)*7,1.5);
  return d;};}
// neck: pedicle, joint pillar, two-rooted transverse process, lamina, forked spinous process
function neckArch(li){const v=L[li],b=v.d/2,h=v.h,cw=v.cw,[s0,s1]=spine(li),c7=v.n==='C7',c2=v.n==='C2';
 return (x,y,z)=>{const X=Math.abs(x);let d;
  if(c2){d=cap(X,y,z,[9,3,-b+3],[15,-3,-b-9],4.2);d=smin(d,cap(X,y,z,[13,6,-3],[15,5,-7],4.6,[1.3,.7,1.2]),3);d=smin(d,cap(X,y,z,[15,-3,-b-9],[16.5,-9,-b-12],4.6),3);
   d=smin(d,cap(X,y,z,[13,2,-b-3],[24,-3,-b-3],2.4),2);d=smin(d,cap(x,y,z,[0,4,1],[0,18,1],4.7,[1,1,1]),2.5);}
  else{d=cap(X,y,z,[v.w/2-4,1,-b+3],[cw+3,1,-b-6],c7?3.3:2.8);
   d=smin(d,cap(X,y,z,[cw+5.2,h/2-.5,-b-7.5],[cw+4.6,-h/2-1,-b-13],6.5),2.5);
   d=smin(d,cap(X,y,z,[v.w/2-2,0,-b+5],[cw+11,-2,-b+2],2),1.5);d=smin(d,cap(X,y,z,[cw+6,0,-b-6],[cw+(c7?15:11.5),-3,-b-(c7?5:2)],2.3),1.5);}
  d=smin(d,cap(X,y,z,[cw+2,-2,-b-13],[2,s0[1],s0[2]],2.2,[1,2.1,1]),2.5);
  d=smin(d,cap(x,y,z,s0,s1,2.3,[1.1,1.7,1]),2.5);if(!c7)d=smin(d,cap(X,y,z,s1,[4,s1[1]-2,s1[2]-3],2),1.5);
  const cz=(z+b+8)/7.4,cx=x/cw;if(z<-b+.5)d=smax(d,-(Math.hypot(cx,cz)-1)*6,1);
  return d;};}
function atlas(){return (x,y,z)=>{const X=Math.abs(x);
  let d=cap(X,y,z,[18,-1,2],[18,-1,-5],6.2,[1,.95,1]);                         // lateral mass
  d=smin(d,cap(X,y,z,[0,0,11.5],[9,0,10.5],2.9,[1,1.6,1]),2);d=smin(d,cap(X,y,z,[9,0,10.5],[16,-1,4],2.8,[1,1.4,1]),3);
  d=smin(d,cap(X,y,z,[19,1,-8],[14,1,-22],2.7,[1,1.2,1]),2.5);d=smin(d,cap(X,y,z,[14,1,-22],[0,1,-29.5],2.6,[1,1.4,1]),3);
  d=smin(d,cap(X,y,z,[23,-1,-1],[38,-3,-4],2.8),2);
  return d;};}
// back of the skull: a shell with the foramen magnum and two condyles
function occiput(){return (x,y,z)=>{const X=Math.abs(x),dx=x/64,dy=(y-50)/50,dz=(z+14)/64,q=Math.hypot(dx,dy,dz)||1e-6,gr=Math.hypot(dx/64,dy/50,dz/64)/q||1/60,o=(q-1)/gr;
  const thick=6+4*Math.exp(-(x*x)/500)*Math.max(0,Math.min(1,(y-14)/12));
  let d=smax(o,-o-thick,1);d=smax(d,y-46,2);d=smax(d,z-9,2);
  const hole=(Math.hypot(x/15,(z+16)/17)-1)*14;if(y<18)d=smax(d,-hole,2);
  d=smin(d,cap(X,y,z,[14,0,1],[19,0,-11],5,[1,1,1]),3);if(y<18)d=smax(d,-(Math.hypot(x/11,(z+16)/17)-1)*11,1);
  return d;};}
// the sacroiliac joint, in the frame of S1: one shared plane, facing out and back, closer to the midline lower down and further back.
// + = towards the ilium, in mm
const si=(X,y,z)=>(X-56-.37*(z+12)-.2*(y+5))/1.085;
// ear-shaped joint area: below 0 inside, roughly in mm
const ear=(y,z)=>smin((Math.hypot((y+17)/19,(z+25)/15)-1)*15,(Math.hypot((y+40)/16,(z+33)/14)-1)*14,8);
function sacrum(){const v=L[0],b=v.d/2,bd=body(0);
 return (x,y,z)=>{const X=Math.abs(x);let d=bd(x,y,z);
  let w=cap(X,y,z,[14,0,-8],[54,-9,-24],13,[1,1,1]);w=smin(w,cap(X,y,z,[18,-18,-18],[54,-24,-29],13),8);w=smin(w,cap(X,y,z,[14,-36,-26],[44,-43,-34],11),8);
  d=smin(d,smax(w,si(X,y,z)+1.3,3),8);
  d=smin(d,cap(X,y,z,[8,-14,-6],[4,-78,-34],13,[1.35,1,.75]),12);
  d=smin(d,cap(X,y,z,[30,-46,-34],[9,-78,-36],8,[1,1,.8]),8);
  d=smin(d,cap(X,y,z,[23,2,-b-10],[21,16,-b-14],4.6),5);
  if(z<-b+.5)d=smax(d,-(Math.hypot(x/v.cw,(z+b+8.5)/8)-1)*7,2);
  // roof of the sacral canal, with the midline crest on it
  for(const [y0,h] of [[-15,0],[-24,1],[-33,2],[-42,3]])d=smin(d,cap(X,y,z,[19-h*.6,y0+2,-b-17-h*.7],[0,y0,-b-21-h],4.2,[1,1.9,.8]),4);
  d=smin(d,cap(x,y,z,[0,-14,-b-24],[0,-46,-b-27],2.6,[1,1.4,1.3]),4);
  return d;};}
// naive surface nets
function net(f,lo,hi,s){const n=[0,1,2].map(k=>Math.ceil((hi[k]-lo[k])/s)+1),[A,B,C]=n,V=new Float32Array(A*B*C),id=(i,j,k)=>i+A*(j+B*k);
 for(let k=0;k<C;k++)for(let j=0;j<B;j++)for(let i=0;i<A;i++)V[id(i,j,k)]=f(lo[0]+i*s,lo[1]+j*s,lo[2]+k*s);
 const ix=new Int32Array(A*B*C).fill(-1),P=[],T=[];
 for(let k=0;k<C-1;k++)for(let j=0;j<B-1;j++)for(let i=0;i<A-1;i++){let c=0,x=0,y=0,z=0,m=0;const g=[];
  for(let q=0;q<8;q++){g[q]=V[id(i+(q&1),j+(q>>1&1),k+(q>>2))];if(g[q]<0)m|=1<<q;}
  if(m===0||m===255)continue;
  for(let q=0;q<8;q++)for(let e=0;e<3;e++){const r=q|1<<e;if(r===q||(g[q]<0)===(g[r]<0))continue;const t=g[q]/(g[q]-g[r]);
   x+=(q&1)+(e===0?t:0);y+=(q>>1&1)+(e===1?t:0);z+=(q>>2)+(e===2?t:0);c++;}
  ix[id(i,j,k)]=P.length/3;P.push(lo[0]+(i+x/c)*s,lo[1]+(j+y/c)*s,lo[2]+(k+z/c)*s);}
 const quad=(a,b,c,d,fl)=>{if(a<0||b<0||c<0||d<0)return;fl?T.push(a,b,c,a,c,d):T.push(a,c,b,a,d,c);};
 for(let k=1;k<C-1;k++)for(let j=1;j<B-1;j++)for(let i=1;i<A-1;i++){const v=V[id(i,j,k)]<0;
  if(v!==V[id(i+1,j,k)]<0)quad(ix[id(i,j-1,k-1)],ix[id(i,j,k-1)],ix[id(i,j,k)],ix[id(i,j-1,k)],v);
  if(v!==V[id(i,j+1,k)]<0)quad(ix[id(i-1,j,k-1)],ix[id(i-1,j,k)],ix[id(i,j,k)],ix[id(i,j,k-1)],v);
  if(v!==V[id(i,j,k+1)]<0)quad(ix[id(i-1,j-1,k)],ix[id(i,j-1,k)],ix[id(i,j,k)],ix[id(i-1,j,k)],v);}
 return {pos:new Float32Array(P),idx:T};}
const box=(li,a)=>{const v=L[li],b=v.d/2;if(v.n==='S1')return [[-58,-98,-62],[58,28,24]];
 if(a&&v.n==='C0')return [[-68,-8,-82],[68,50,14]];if(a&&v.n==='C1')return [[-43,-11,-36],[43,11,17]];if(a&&v.reg==='c')return [[-v.cw-19,-v.h/2-14,-b-48],[v.cw+19,v.h/2+20,b+4]];
 return a?[[-v.w/2-24,-v.h*1.1-16,-b-58],[v.w/2+24,v.h/2+14,b+4]]:[[-v.w/2-3,-v.h/2-3,-b-4],[v.w/2+3,v.h/2+3,b+4]];};
const archOf=li=>L[li].reg==='c'?neckArch(li):arch(li);
// size of the drawing grid in mm: finer for small bones
const grain=li=>{const n=L[li].n;return n==='S1'?2.4:n==='C0'?2:L[li].reg==='c'?.95:1.45;};
const fieldOf=li=>{const n=L[li].n;let f;if(n==='S1')f=sacrum();else if(n==='C0')f=occiput();else if(n==='C1')f=atlas();else{const a=archOf(li),b=body(li),k=L[li].reg==='c'?1.5:3;f=(x,y,z)=>smin(a(x,y,z),b(x,y,z),k);}return f;};
const whole=(li,s=grain(li))=>{const q=box(li,true);return net(fieldOf(li),q[0],q[1],s);};
// open: laminectomy, takes the laminae and spinous process away between the facets
// chance: a break running level through the pedicles, laminae and spinous process
const archOnly=(li,open,s=grain(li),chance)=>{const g0=archOf(li),lv=L[li].h*.18,k=L[li].reg==='c'?.12:.32,half=L[li].reg==='c'?.55:.9,g=chance?(x,y,z)=>smax(g0(x,y,z),half-Math.abs(y-lv-k*(z+L[li].d/2)-.6*Math.sin(x*.7+z*.4)),.3):g0,q=box(li,true),b=L[li].d/2,w=L[li].cw,a=open?(x,y,z)=>smax(g(x,y,z),-Math.max(Math.abs(x)-w,z+b+7),1):g;return net((x,y,z)=>smax(a(x,y,z),z+b-(L[li].reg==='c'?5:3),1),q[0],q[1],s);};
// fracture patterns: seeds in unit body coordinates; r marks the fragment pushed into the canal
const UP=[[-.7,.5,.35],[.7,.5,.35],[0,.55,.95],[.05,.5,0],[0,.55,-.95,1]];
const SEEDS={A1:[[0,-.3,-.3],[0,.75,.95]],A2:[[.1,0,.55],[-.1,0,-.55]],A3:[[0,-.75,0],[0,-.6,-.8],...UP],
 A4:[[-.6,-.6,.35],[.65,-.55,.3],[0,-.6,-.75],[0,-.65,.9],...UP],B1:[[0,.45,0],[0,-.45,0]],B3:[[0,0,0]]};
SEEDS.B2=SEEDS.A4;SEEDS.B2M=SEEDS.B1;SEEDS.B2L=SEEDS.B3;SEEDS.C=SEEDS.A3;
function pieces(li,type,s){const v=L[li],jag=v.reg==='c'?.5:1,bd=body(li),q=box(li,false),S=SEEDS[type],W=S.map(p=>[p[0]*v.w/2,p[1]*v.h/2,p[2]*v.d/2]);
 return S.map((p,i)=>({seed:p,retro:!!p[3],...net((x,y,z)=>{const nx=x+1.1*jag*Math.sin(y*.9+z*.5),ny=y+1.0*jag*Math.sin(x*.7+z*.6),nz=z+1.1*jag*Math.sin(x*.6-y*.8);
  let m=1e9;const o=Math.hypot(nx-W[i][0],ny-W[i][1],nz-W[i][2]);for(let k=0;k<W.length;k++)if(k!==i)m=Math.min(m,Math.hypot(nx-W[k][0],ny-W[k][1],nz-W[k][2]));
  return smax(bd(x,y,z),(o-m)/2+.25,.8);},q[0],q[1],s)})).filter(p=>p.idx.length);}
// a bone broken along given lines. list = pieces in order of priority, each with a function that is negative on its own side; what is left becomes 'rest'
function split(li,list,s=grain(li)*.8){const n=L[li].n,f=fieldOf(li),q=box(li,true),big=n==='S1',jag=big?1.1:.45,gap=big?.7:.3,w=big?.35:.9;
 return [...list,{id:'rest',g:()=>-1e3}].map((p,i,all)=>({id:p.id,...net((x,y,z)=>{const b=f(x,y,z);if(b>4)return b;const X=x+jag*Math.sin(y*w+z*w*.6),Y=y+jag*Math.sin(x*w*.8+z*w*.7),Z=z+jag*Math.sin(x*w*.7-y*w*.9);
  let g=p.g(X,Y,Z);for(let k=0;k<i;k++)g=Math.max(g,-all[k].g(X,Y,Z));return Math.max(b,g+gap);},q[0],q[1],s)})).filter(p=>p.idx.length);}
// distance to a flat triangle, for the thin wing of the ilium
function tri(a,b,c){const s=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]],d=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],x=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
 const E=[s(b,a),s(c,b),s(a,c)],V=[a,b,c],n=x(E[0],s(c,a)),N=E.map(e=>x(e,n)),nn=d(n,n),ee=E.map(e=>d(e,e));
 return (px,py,pz)=>{let m=1e9,inside=true;for(let i=0;i<3;i++){const v=V[i],e=E[i],qx=px-v[0],qy=py-v[1],qz=pz-v[2];if(qx*N[i][0]+qy*N[i][1]+qz*N[i][2]>0)inside=false;
   const t=Math.max(0,Math.min(1,(qx*e[0]+qy*e[1]+qz*e[2])/ee[i])),h=Math.hypot(qx-t*e[0],qy-t*e[1],qz-t*e[2]);if(h<m)m=h;}
  return inside?Math.abs((px-a[0])*n[0]+(py-a[1])*n[1]+(pz-a[2])*n[2])/Math.sqrt(nn):m;};}
// left hip bone. Points are for a standing pelvis with a 38 deg sacral slope, in mm from the middle of the S1 body:
// x = left, y = up, z = front. The hip centre gives a pelvic incidence near 50 deg
const HIP=[89,-97,33];
// a point beside the joint plane, off mm to its outer side, turned into the standing frame
const TC=Math.cos(38*Math.PI/180),TS=Math.sin(38*Math.PI/180),on=(y,z,off)=>{const x=56+.37*(z+12)+.2*(y+5)+off*1.085;return [x,TC*y-TS*z,TS*y+TC*z];};
function hipBone(){const sac=sacrum(),sci=on(-50,-14,6),piis=on(-60,-42,5),psis=on(-34,-62,7),back=on(0,-60,16),top=[106,56,-6],side=[134,34,34],asis=[119,-20,70],aiis=[100,-56,60],roof=[84,-68,26],mid=[82,-6,6];
 // smooth outline of the wing, then a shallow fan of triangles from its middle
 const P=[psis,back,top,side,asis,aiis,roof,sci,piis],n=P.length,edge=[];P.forEach((b,i)=>{const a=P[(i+n-1)%n],c=P[(i+1)%n],e=P[(i+2)%n];for(let q=0;q<4;q++){const t=q/4;edge.push(b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-e[k])*t*t+(3*b[k]-a[k]-3*c[k]+e[k])*t*t*t)));}});
 const wing=edge.map((a,i)=>{const b=edge[(i+1)%edge.length],c=[0,1,2].map(k=>(a[k]+b[k]+mid[k])/3);return {f:tri(mid,a,b),c,r:Math.max(...[a,b,mid].map(p=>Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])))};});
 const rim=edge.slice(0,20).map((a,i)=>[a,edge[i+1],5.2]);
 const bars=[[piis,psis,5.5],[sci,[76,-82,8],10],[roof,[82,-84,30],13],[aiis,[88,-80,46],9],
  [[74,-88,46],[28,-116,73],7.5],[[28,-116,73],[11,-122,72],8.5],[[12,-124,71],[12,-140,64],7.5],[[13,-140,63],[50,-164,20],6],
  [[78,-112,14],[62,-152,2],13],[[62,-152,2],[56,-166,10],12],[[70,-112,0],[52,-116,-16],4.5]];
 return (x,y,z)=>{let w=1e9;if(y>-95)for(const t of wing){if(Math.hypot(x-t.c[0],y-t.c[1],z-t.c[2])-t.r>w)continue;const q=t.f(x,y,z);if(q<w)w=q;}else w=40;let d=w-3.6;
  if(y>-80){let c=1e9;for(const [a,b,r] of rim){const q=cap(x,y,z,a,b,r);if(q<c)c=q;}d=smin(d,c,7);}
  for(const [a,b,r] of bars)d=smin(d,cap(x,y,z,a,b,r),7);
  // iliac side of the joint: a thick pad facing the sacrum and the rough tuberosity behind it, kept clear of the sacrum by the joint space
  if(x<78&&y>-75&&z<20){const v=TC*y+TS*z,u=-TS*y+TC*z,j=si(x,v,u);d=smin(d,smax(Math.abs(j-6)-4.7,ear(v,u)-2,4),9);d=smin(d,smax(Math.abs(j-5)-5,(Math.hypot((v+22)/24,(u+50)/13)-1)*13,5),8);if(d<6)d=smax(d,2.6-sac(x,v,u),1.5);}
  const X=x-HIP[0],Y=y-HIP[1],Z=z-HIP[2],face=X*.8-Y*.42+Z*.42-9;                       // plane of the socket's mouth
  d=smin(d,smax(Math.hypot(X+3,Y,Z)-32,face,3),7);const ball=Math.hypot(X-2,Y,Z)-24.5;
  d=smax(d,-ball,1.5);
  return smax(d,3-x,1.5);};}
// keeps the biggest connected piece and drops stray specks
function largest(m){const n=m.pos.length/3,p=Int32Array.from({length:n},(_,i)=>i),f=x=>{while(p[x]!==x)x=p[x]=p[p[x]];return x;},c={};for(let i=0;i<m.idx.length;i+=3){p[f(m.idx[i])]=f(m.idx[i+1]);p[f(m.idx[i+1])]=f(m.idx[i+2]);}
 for(let i=0;i<n;i++)c[f(i)]=(c[f(i)]||0)+1;const top=+Object.keys(c).sort((a,b)=>c[b]-c[a])[0],to=new Int32Array(n).fill(-1),pos=[],idx=[];for(let i=0;i<n;i++)if(f(i)===top){to[i]=pos.length/3;pos.push(m.pos[3*i],m.pos[3*i+1],m.pos[3*i+2]);}
 for(let i=0;i<m.idx.length;i+=3)if(to[m.idx[i]]>=0)idx.push(to[m.idx[i]],to[m.idx[i+1]],to[m.idx[i+2]]);return {pos:new Float32Array(pos),idx};}
// evens out the facets left by the grid, without shrinking the bone
function soften(m,times){const n=m.pos.length/3,A=new Float32Array(n*3),c=new Uint16Array(n);for(let t=0;t<times*2;t++){A.fill(0);c.fill(0);const p=m.pos,I=m.idx;for(let i=0;i<I.length;i+=3)for(let k=0;k<3;k++){const a=I[i+k],b=I[i+(k+1)%3];for(let e=0;e<3;e++)A[3*a+e]+=p[3*b+e];c[a]++;}
  const f=t%2?-.53:.5;for(let i=0;i<n;i++)if(c[i])for(let e=0;e<3;e++)p[3*i+e]+=f*(A[3*i+e]/c[i]-p[3*i+e]);}return m;}
// the pelvis around the sacrum, in the frame of S1
function pelvis(){const t=38*Math.PI/180,c=Math.cos(t),s=Math.sin(t),turn=m=>{for(let i=0;i<m.pos.length;i+=3){const y=m.pos[i+1],z=m.pos[i+2];m.pos[i+1]=c*y+s*z;m.pos[i+2]=-s*y+c*z;}return m;};
 const l=soften(largest(net(hipBone(),[0,-184,-90],[146,68,84],2.3)),6),r={pos:Float32Array.from(l.pos,(v,i)=>i%3?v:-v),idx:l.idx.slice()};for(let i=0;i<r.idx.length;i+=3){const k=r.idx[i+1];r.idx[i+1]=r.idx[i+2];r.idx[i+2]=k;}
 return {bones:[turn(l),turn(r),net((x,y,z)=>smin(cap(x,y,z,[0,-90,-33],[0,-104,-27],5,[1.5,1,1]),cap(x,y,z,[0,-104,-27],[0,-119,-16],3.6,[1.3,1,1]),3),[-14,-128,-44],[14,-80,-6],1.5)],
  joints:(()=>{const a=net((x,y,z)=>smax(Math.abs(si(x,y,z))-1.25,Math.max(ear(y,z)+1.5,-40-z),1),[30,-60,-52],[62,6,-4],1.1),b={pos:Float32Array.from(a.pos,(v,i)=>i%3?v:-v),idx:a.idx.slice()};for(let i=0;i<b.idx.length;i+=3){const k=b.idx[i+1];b.idx[i+1]=b.idx[i+2];b.idx[i+2]=k;}return [a,b];})(),
  disc:turn(net((x,y,z)=>smax(cap(x,y,z,[0,-117,71],[0,-141,64],8.5),Math.abs(x)-3.8,1),[-7,-154,50],[7,-104,84],1.4))};}
root.Anatomy={whole,split,archOnly,pieces,spine,pelvis};
})(window);
