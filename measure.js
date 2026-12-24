/* Reads segmented vertebrae and measures them. Pure code, tested in Node.
   World axes here match the model: x = patient's left, y = up, z = anterior, in mm. */
(function(root){
'use strict';
const S=root.Spine||require('./model.js'), {add,sub,mul,mv,mtv,unit,cross,dot,mm}=S.v, R2D=180/Math.PI;
const LEVEL=/(?:^|[^A-Z0-9])(T(?:1[0-2]|[1-9])|L[1-5])(?![0-9])/;
const levelOf=n=>{const m=LEVEL.exec(n.toUpperCase());return m?m[1]:null;};
const cols=(x,y,z)=>[x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]], tr=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
const med=a=>pct(a,.5), pct=(a,q)=>{if(!a.length)return NaN;const b=Array.from(a).sort((x,y)=>x-y);return b[Math.min(b.length-1,Math.floor(q*b.length))];};
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;

// ---------- reading files ----------
function weld(tri,g){const map=new Map(),pos=[],idx=[];for(let i=0;i<tri.length;i+=9){const t=[];for(let k=0;k<9;k+=3){const x=tri[i+k],y=tri[i+k+1],z=tri[i+k+2],h=Math.round(x/g)+','+Math.round(y/g)+','+Math.round(z/g);let n=map.get(h);if(n===undefined){n=pos.length/3;map.set(h,n);pos.push(x,y,z);}t.push(n);}
  if(t[0]!==t[1]&&t[1]!==t[2]&&t[0]!==t[2])idx.push(...t);}return {pos,idx};}
function readSTL(buf){const dv=new DataView(buf),head=new TextDecoder('latin1').decode(new Uint8Array(buf,0,Math.min(400,buf.byteLength)));let tri;
 const n=buf.byteLength>=84?dv.getUint32(80,true):0;
 if(n>0&&buf.byteLength===84+n*50){tri=new Float32Array(n*9);for(let i=0,o=84;i<n;i++,o+=50)for(let k=0;k<9;k++)tri[i*9+k]=dv.getFloat32(o+12+k*4,true);}
 else{const v=[],re=/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g,t=new TextDecoder().decode(buf);let m;while(m=re.exec(t))v.push(+m[1],+m[2],+m[3]);if(v.length<9||v.length%9||!v.every(Number.isFinite))throw new Error('not a readable STL file');tri=v;}
 return {...weld(tri,tri.length/9>40000?1:.02),space:/SPACE=RAS/i.test(head)?'RAS':'LPS'};}
const toWorld=(p,space)=>{const o=new Float32Array(p.length),q=space==='RAS'?-1:1,a=space==='RAS'?1:-1;for(let i=0;i<p.length;i+=3){o[i]=q*p[i];o[i+1]=p[i+2];o[i+2]=a*p[i+1];}return o;};
function readFiles(files){ // [{name, buf}] -> [{n,pos,idx,hu}]
 const out=[],skipped=[],notes=[];
 for(const f of files){
  if(/\.json$/i.test(f.name)){const d=JSON.parse(new TextDecoder().decode(f.buf));if(d.format!=='spine-fixation-studio'||!Array.isArray(d.vertebrae))throw new Error(f.name+' is not an export from the Slicer script');
   for(const q of Array.isArray(d.notes)?d.notes:[]){const a=levelOf(String(q.from)),b=q.to?levelOf(String(q.to)):null;if(a&&Number.isFinite(q.ml))notes.push({from:a,to:b,ml:q.ml});}
   for(const v of d.vertebrae){const n=levelOf(String(v.n)),m=v.pos.length/3;if(!n||!v.pos.every(Number.isFinite)||!v.idx.every(i=>Number.isInteger(i)&&i>=0&&i<m))throw new Error('The export file is damaged');out.push({n,hu:Number.isFinite(v.hu)?v.hu:null,pos:toWorld(v.pos,d.space),idx:v.idx});}}
  else if(/\.stl$/i.test(f.name)){const n=levelOf(f.name.replace(/\.stl$/i,''));if(!n){skipped.push(f.name);continue;}const m=readSTL(f.buf);out.push({n,hu:null,pos:toWorld(m.pos,m.space),idx:m.idx});}
  else skipped.push(f.name);}
 const seen={};return {bones:out.filter(b=>S.IX[b.n]>0&&!seen[b.n]&&(seen[b.n]=1)).sort((a,b)=>S.IX[a.n]-S.IX[b.n]),skipped,notes};}

// ---------- solid voxels in a chosen frame, 1 mm ----------
function voxels(m,o,R){const n=m.pos.length/3,P=new Float32Array(m.pos.length),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 for(let i=0;i<n;i++){const x=m.pos[3*i]-o[0],y=m.pos[3*i+1]-o[1],z=m.pos[3*i+2]-o[2];for(let k=0;k<3;k++){const v=R[k]*x+R[3+k]*y+R[6+k]*z;P[3*i+k]=v;if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v;}}
 const b=lo.map(v=>Math.floor(v)-1),N=hi.map((v,k)=>Math.ceil(v)-b[k]+2),hit=new Map();
 if(N[0]*N[1]*N[2]>2e7)throw new Error('a surface is far too large to be one vertebra');
 for(let t=0;t<m.idx.length;t+=3){const a=3*m.idx[t],c=3*m.idx[t+1],d=3*m.idx[t+2],y0=P[a+1],z0=P[a+2],y1=P[c+1],z1=P[c+2],y2=P[d+1],z2=P[d+2],D=(y1-y0)*(z2-z0)-(y2-y0)*(z1-z0);if(Math.abs(D)<1e-9)continue;
  const ja=Math.ceil(Math.min(y0,y1,y2)-b[1]-.5037),jb=Math.floor(Math.max(y0,y1,y2)-b[1]-.5037),ka=Math.ceil(Math.min(z0,z1,z2)-b[2]-.4971),kb=Math.floor(Math.max(z0,z1,z2)-b[2]-.4971);
  for(let j=ja;j<=jb;j++)for(let k=ka;k<=kb;k++){const y=b[1]+j+.5037-y0,z=b[2]+k+.4971-z0,u=(y*(z2-z0)-(y2-y0)*z)/D,v=((y1-y0)*z-y*(z1-z0))/D;if(u<0||v<0||u+v>1)continue;
   const h=j*N[2]+k,x=P[a]+u*(P[c]-P[a])+v*(P[d]-P[a]);let l=hit.get(h);if(!l)hit.set(h,l=[]);l.push(x);}}
 const V=new Uint8Array(N[0]*N[1]*N[2]);
 for(const [h,l] of hit){l.sort((p,q)=>p-q);const k=h%N[2],j=(h-k)/N[2];for(let i=0;i+1<l.length;i+=2)for(let x=Math.max(0,Math.ceil(l[i]-b[0]-.5));x<=l[i+1]-b[0]-.5;x++)V[x+N[0]*(j+N[1]*k)]=1;}
 const at=(x,y,z)=>{const i=Math.floor(x-b[0]),j=Math.floor(y-b[1]),k=Math.floor(z-b[2]);return i>=0&&j>=0&&k>=0&&i<N[0]&&j<N[1]&&k<N[2]&&V[i+N[0]*(j+N[1]*k)]===1;};
 return {b,N,at,lo,hi};}
function plane(q){let u=q,c;for(let k=0;k<3;k++){const n=u.length,mx=mean(u.map(p=>p[0])),mz=mean(u.map(p=>p[2])),my=mean(u.map(p=>p[1]));let xx=0,xz=0,zz=0,xy=0,zy=0;
  for(const p of u){const x=p[0]-mx,z=p[2]-mz,y=p[1]-my;xx+=x*x;xz+=x*z;zz+=z*z;xy+=x*y;zy+=z*y;}const D=xx*zz-xz*xz||1;const bx=(xy*zz-zy*xz)/D,bz=(zy*xx-xy*xz)/D;c={bx,bz,a:my-bx*mx-bz*mz};
  const r=q.map(p=>Math.abs(p[1]-c.a-bx*p[0]-bz*p[2])),lim=Math.max(1,2*med(r));u=q.filter((p,i)=>r[i]<=lim);}
 c.at=(x,z)=>c.a+c.bx*x+c.bz*z;c.normal=unit([-c.bx,1,-c.bz]);return c;}

function look(V){ // find body, endplates and the posterior arch in one frame
 let xc=0,r;
 for(let k=0;k<3;k++){const run=[],zmax=V.hi[2];
  for(let x=xc-4;x<=xc+4;x++)for(let y=V.lo[1]+.5;y<V.hi[1];y++){let z=zmax+.5;while(z>zmax-16&&!V.at(x,y,z))z--;if(!V.at(x,y,z))continue;const f=z;while(V.at(x,y,z)&&z>V.lo[2])z--;const e=z;let g=0;while(!V.at(x,y,z)&&z>V.lo[2]-1){z--;g++;}run.push({f:f+.5,e:e+.5,l:f-e,g:z>V.lo[2]?g:NaN,y});}
  const good=run.filter(q=>q.l>12&&q.l<50);if(good.length<30)throw new Error('the vertebral body could not be found');
  const d=pct(good.map(q=>q.l),.8),zf=pct(good.map(q=>q.f),.7),zb=zf-d;
  const ym=med(good.map(q=>q.y)),wid=[],mids=[];
  for(let y=ym-9;y<=ym+9;y++)for(let z=zb+.35*d;z<=zb+.75*d;z+=2){let a=xc,c=xc;if(!V.at(xc,y,z))continue;while(V.at(a-1,y,z))a--;while(V.at(c+1,y,z))c++;wid.push(c-a+1);mids.push((a+c)/2);}
  const w=pct(wid,.8);xc=med(mids);r={d,w,zf,zb,zc:(zf+zb)/2,ym,gap:med(good.map(q=>q.g).filter(g=>g>3&&g<35)),gapMin:pct(good.filter(q=>Math.abs(q.y-ym)<9&&q.g>1&&q.g<35).map(q=>q.g),.1)};}
 r.xc=xc;const top=[],bot=[];
 for(let x=xc-.36*r.w;x<=xc+.36*r.w;x++)for(let z=r.zc-.36*r.d;z<=r.zc+.36*r.d;z++){if(((x-xc)/r.w)**2+((z-r.zc)/r.d)**2>.13)continue;let y=r.ym;if(!V.at(x,y,z))continue;while(V.at(x,y+1,z))y++;top.push([x,Math.floor(y-V.b[1])+V.b[1]+1,z]);y=r.ym;while(V.at(x,y-1,z))y--;bot.push([x,Math.floor(y-V.b[1])+V.b[1],z]);}
 if(top.length<40)throw new Error('the endplates could not be found');
 r.top=plane(top);r.bot=plane(bot);
return r;}

// a vertebra is close to mirror-symmetric: find the turn about the up axis that makes the two halves match best
function turn(V,r){const q=[];for(let x=V.lo[0]+.5;x<V.hi[0];x+=3)for(let y=V.lo[1]+.5;y<V.hi[1];y+=3)for(let z=V.lo[2]+.5;z<V.hi[2];z+=2)if(V.at(x,y,z))q.push([x-r.xc,y,z-r.zc]);
 const score=(a,s)=>{const c=Math.cos(a),n=Math.sin(a);let k=0;for(const p of q){const e=2*(p[0]*c+p[2]*n-s);if(V.at(p[0]-e*c+r.xc,p[1],p[2]-e*n+r.zc))k++;}return k;};
 let b=[0,0,-1];for(const [ra,da,rs,ds] of [[24,4,6,2],[3,1,1.5,.75]]){const a0=b[0],s0=b[1];for(let a=-ra;a<=ra;a+=da)for(let s=-rs;s<=rs;s+=ds){const v=score(a0+a/R2D,s0+s);if(v>b[2])b=[a0+a/R2D,s0+s,v];}}
 return {a:b[0],fit:b[2]/q.length};}

function pedicles(V,r,h){ // narrowest cross-section between body and arch, on each side
 const out={};
 for(const side of 'LR'){const sg=side==='L'?1:-1;let best=null;
  for(let z=r.zb-2;z>=r.zb-11;z--){const seen=new Set(),q=[];let big=null;
   for(let i=4;i<=r.w/2+8;i++)for(let y=r.y0-h*.35;y<=r.y0+h*.75;y++){const key=i+','+Math.round(y-r.y0+h);if(seen.has(key)||!V.at(r.xc+sg*i,y,z))continue;const comp=[],st=[[i,y]];seen.add(key);
     while(st.length){const [a,c]=st.pop();comp.push([a,c]);for(const [da,dc] of [[1,0],[-1,0],[0,1],[0,-1]]){const A=a+da,C=c+dc,k=A+','+Math.round(C-r.y0+h);if(A<3||A>r.w/2+10||C<r.y0-h*.5||C>r.y0+h||seen.has(k)||!V.at(r.xc+sg*A,C,z))continue;seen.add(k);st.push([A,C]);}}
     if(!big||comp.length>big.length)big=comp;}
   if(!big||big.length<15)continue;const mx=mean(big.map(p=>p[0])),my=mean(big.map(p=>p[1])),sx=Math.sqrt(mean(big.map(p=>(p[0]-mx)**2))),sy=Math.sqrt(mean(big.map(p=>(p[1]-my)**2)));
   if(!best||big.length<best.area)best={area:big.length,x:mx,y:my,z,w:4*sx,h:4*sy,inner:Math.min(...big.map(p=>p[0]))};}
  if(best)out[side]=best;}
 return out;}

// height of the bone itself near the front or back wall: a broken endplate is not flat, so a fitted plane misreads it
function column(V,r,z0,z1){const H=[];for(let z=z0;z<=z1;z++)for(let x=r.xc-6;x<=r.xc+6;x+=2){let y=r.y0;if(!V.at(x,y,z))continue;let a=y,b=y;while(V.at(x,b+1,z))b++;while(V.at(x,a-1,z))a--;H.push(b-a+1);}return H.length>8?med(H):null;}

function measure(bones){
 if(bones.length<3)throw new Error('At least three vertebrae between T6 and L5 are needed.');
 const cen=bones.map(m=>{const s=[0,0,0],n=m.pos.length/3;for(let i=0;i<m.pos.length;i++)s[i%3]+=m.pos[i]/n;return s;});
 return bones.map((m,i)=>{try{
  const a=cen[Math.max(0,i-1)],b=cen[Math.min(bones.length-1,i+1)];let Y=unit(sub(b,a)),Z=unit(sub([0,0,1],mul(Y,Y[2]))),X=cross(Y,Z),R=cols(X,Y,Z),o=cen[i],r,V;
  if(Y[1]<.5)throw new Error('the levels do not run upwards; check the segment names');
  for(let k=0;k<4;k++){V=voxels(m,o,R);r=look(V);const yc=(r.top.at(r.xc,r.zc)+r.bot.at(r.xc,r.zc))/2,c=[r.xc,yc,r.zc];
   const up=unit(add(r.top.normal,r.bot.normal)),t=turn(V,r),f=[-Math.sin(t.a),0,Math.cos(t.a)],ant=unit(sub(f,mul(up,dot(f,up))));r.sym=t.fit;
   const no=add(o,mv(R,c)),nY=mv(R,up),nZ=mv(R,ant);if(k===3)break;o=no;R=cols(cross(nY,nZ),nY,nZ);}
  const T=z=>r.top.at(r.xc,z)-r.bot.at(r.xc,z),h=T(r.zc);r.y0=(r.top.at(r.xc,r.zc)+r.bot.at(r.xc,r.zc))/2;
  const ha=column(V,r,r.zf-6,r.zf-3)??T(r.zf),hp=column(V,r,r.zb+4,r.zb+7)??T(r.zb);
  if(!(h>6&&h<50&&r.d>15&&r.d<55&&r.w>15&&r.w<75))throw new Error('measurements are outside the normal range');
  const W=p=>add(o,mv(R,p));
  return {n:m.n,li:S.IX[m.n],hu:m.hu,ha,hp,h,d:r.d,w:r.w,gap:r.gap,gapMin:r.gapMin,R,o,top:W([r.xc,r.top.at(r.xc,r.zc),r.zc]),bot:W([r.xc,r.bot.at(r.xc,r.zc),r.zc]),nTop:mv(R,r.top.normal),nBot:mv(R,r.bot.normal),ped:pedicles(V,r,h),W,V,r,mesh:m};
 }catch(e){throw new Error(m.n+': '+e.message);}});}

// expected height of a level from its neighbours, used to size a collapse
function expected(M,q,k='h'){const g=S.base,near=M.filter(m=>m!==q&&Math.abs(m.li-q.li)<=2),pick=near.filter(m=>Math.abs(m.li-q.li)===1),use=pick.length?pick:near;if(!use.length)return q[k];
 const est=use.map(m=>m[k]/g[m.li].h);return (use.length===1?est[0]:mean(est))*g[q.li].h;}
function suspect(M){let b=null;for(const q of M){const l=Math.max(1-q.ha/expected(M,q,'ha'),1-q.h/expected(M,q));if(!b||l>b.loss)b={n:q.n,loss:l};}return b;}

// levels whose shape suggests a labelling fault, such as part of one vertebra named as the next
function check(M){return M.filter(q=>{const near=M.filter(m=>m!==q&&Math.abs(m.li-q.li)<=2),e=near.length?med(near.map(m=>m.w/S.base[m.li].w))*S.base[q.li].w:q.w;return q.r.sym<.68||q.w<.8*e||q.w>1.3*e;}).map(q=>q.n);}

// turn measurements into model data, treating one level as the fracture
function fit(M,level){const f=S.IX[level],g=S.base,q=M.find(m=>m.li===f),out={},info={};
 const E=q?expected(M,q):0,la=q?Math.max(0,1-q.ha/expected(M,q,'ha')):0,lp=q?Math.max(0,1-q.hp/expected(M,q,'hp')):0,real=!!q&&Math.max(la,lp)>=.12;
 info.real=real;info.ant=real?Math.min(.8,la):0;info.post=real?Math.min(.6,lp):0;
 const F={};for(const m of M){let Y=unit(add(m.nTop,m.nBot)),h=m.h,o;
  if(m===q&&real){Y=m.nBot;h=E;}
  const z0=[m.R[2],m.R[5],m.R[8]],Z=unit(sub(z0,mul(Y,dot(z0,Y)))),R=cols(cross(Y,Z),Y,Z);
  o=m===q&&real?add(m.bot,mul(Y,h/2)):mul(add(m.top,m.bot),.5);F[m.li]={R,o,h,m};}
 const sc=k=>mean(M.filter(m=>!(m===q&&real)).map(m=>m[k]/g[m.li][k])),sh=sc('h'),sd=sc('d'),sw=sc('w');
 g.forEach((v,i)=>{const a=F[i];if(!a){out[i]={h:v.h*sh,d:v.d*sd,w:v.w*sw,pw:v.pw*sw,ph:v.ph*sh,cw:v.cw*sw,...(i?{disc:v.disc*sh}:{})};return;}
  const m=a.m,toL=p=>mtv(a.R,sub(p,a.o)),e={h:a.h,d:m.d,w:m.w,gap:m.gap,measured:true};
  // pedicles
  const P={};for(const s of 'LR'){const p=m.ped[s];if(!p)continue;const c=toL(m.W([m.r.xc+(s==='L'?1:-1)*p.x,p.y,p.z]));const ang=v.pa*Math.PI/180,sg=s==='L'?1:-1,dr=[-sg*Math.sin(ang),0,Math.cos(ang)];
   let back=0;while(back<30){const w=add(a.o,mv(a.R,sub(c,mul(dr,back+1)))),l=mtv(m.R,sub(w,m.o)); if(!m.V.at(l[0],l[1],l[2]))break;back++;}
   P[s]={x:Math.abs(c[0]),y:c[1],z:c[2],w:p.w,h:p.h,back:Math.max(9,Math.min(26,back))};}
  if(P.L||P.R){e.ped={L:P.L||P.R,R:P.R||P.L};e.pw=Math.min(e.ped.L.w,e.ped.R.w);e.ph=Math.min(e.ped.L.h,e.ped.R.h);e.cw=Math.max(5,(e.ped.L.x-e.ped.L.w/2+e.ped.R.x-e.ped.R.w/2)/2);}else{e.pw=v.pw*sw;e.ph=v.ph*sh;e.cw=v.cw*sw;}
  // mesh in the vertebra's own frame
  const n=m.mesh.pos.length/3,pos=new Float32Array(n*3);let sx=0,sy=0,sz=0,k=0;for(let j=0;j<n;j++){const p=toL([m.mesh.pos[3*j],m.mesh.pos[3*j+1],m.mesh.pos[3*j+2]]);pos.set(p,3*j);if(Math.abs(p[0])<5&&p[2]<-m.d/2-24){sx+=p[0];sy+=p[1];sz+=p[2];k++;}}
  if(k>5)e.sp=[sx/k,sy/k,sz/k];e.mesh={pos,idx:m.mesh.idx};
  // joint below
  const b=F[i-1];if(b){const relR=mm(tr(b.R),a.R);let bt=add(b.o,mul([b.R[1],b.R[4],b.R[7]],b.h/2)),bR=b.R;
   if(b.m===q&&real){bt=add(q.bot,mul(q.nBot,E*(1-(info.ant+info.post)/2)));const om=Math.atan((info.ant-info.post)*b.h/q.d);info.wedge=om*R2D;bR=mm(b.R,S.v.rot([om,0,0]));}
   const off=mtv(bR,sub(add(a.o,mul([a.R[1],a.R[4],a.R[7]],-a.h/2)),bt)),th=Math.atan2(relR[7],relR[4])*R2D;
   e.disc=Math.max(2,Math.min(20,off[1]));
   if(i-1===f&&real){e.lord=v.lord;info.ky=th-info.wedge+v.lord;const slip=mtv(bR,sub(add(a.o,mul([a.R[1],a.R[4],a.R[7]],-a.h/2)),q.top));info.tap=slip[2];info.tlat=slip[0];
    e.inj={R:mm(tr(bR),a.R),off,ky:Math.max(-15,Math.min(25,info.ky)),tap:Math.max(-10,Math.min(20,info.tap)),tlat:Math.max(-15,Math.min(15,info.tlat))};const lo=F[f-1]||b,rr=mm(tr(lo.R),a.R);info.lat=Math.atan2(rr[3],rr[0])*R2D;}
   else{e.lord=-th;e.relR=relR;e.off=off;}
  }else e.disc=v.disc*sh;
  out[i]=e;});
 if(q){const near=M.filter(m=>Math.abs(m.li-f)===1&&m.gapMin>0),nb=near.length?mean(near.map(m=>m.gapMin)):0;info.canal=nb&&q.gapMin?Math.max(0,1-q.gapMin/nb):0;}
 if(real){const e=out[f];e.rest=unwarp(e.mesh.pos,e.h,e.d,info);}
 return {data:out,info};}

// the collapse, written so that it can be undone: a height squeeze that fades out behind the body
function warp(p,h,d,i){const om=Math.atan((i.ant-i.post)*h/d),dr=(i.ant+i.post)/2*h,t=Math.max(0,Math.min(1,(p[1]+h/2)/h))*fade(p[2],d),y=p[1]-h/2,c=Math.cos(om),s=Math.sin(om);
 return [p[0],p[1]*(1-t)+t*(h/2-dr+c*y-s*p[2]),p[2]*(1-t)+t*(s*y+c*p[2])];}
const fade=(z,d)=>{const u=Math.max(0,Math.min(1,(z+d/2+8)/8));return u*u*(3-2*u);};
function unwarp(pos,h,d,i){const o=new Float32Array(pos.length);for(let k=0;k<pos.length;k+=3){const q=[pos[k],pos[k+1],pos[k+2]];let p=q.slice();for(let n=0;n<40;n++){const w=warp(p,h,d,i);p[1]+=.8*(q[1]-w[1]);p[2]+=.8*(q[2]-w[2]);}o.set(p,k);}return o;}
root.Measure={check,readFiles,readSTL,measure,suspect,fit,warp,fade,levelOf,expected};
if(typeof module!=='undefined')module.exports=root.Measure;
})(typeof window!=='undefined'?window:globalThis);
