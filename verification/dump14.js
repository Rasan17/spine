globalThis.window=globalThis;
// writes the studio's bodies, springs, loads and its own answers for other solvers to repeat
const S=require('./model_open.js'),fs=require('fs');const {IX,L}=S,V=S.v;
const out=[];
function one(name,range,level,type,u,d,ix,extra=()=>({})){S.setRange(...range);const b=S.initial();const st={...b,top:range[0],bot:range[1],level,type,frac:S.pick(S.TYPES[type]),screws:S.construct(level,u,d,!!ix),...extra(S)};
 const r=S.solve(st);const f=IX[level];const q={...st,zone:[f-1,f+1]};q.G=S.stack(q,true);const red=r.red,Gr=S.rejoin(q.G,red),imp=S.implants(q,Gr,red),bodies=red.concat(imp.X);
 const P=bodies.map(b=>b.p),nk=level[0]==='C',M=nk?1.5:7.5,ld=S.LOADS[st.load],bw=st.weight/75*S.carry(f);
 const vs=red.map((b,i)=>i).filter(i=>red[i].kind==='v'),n=P.length;
 const chain=vs.slice(1).map((b,k)=>[vs[k],b]);
 const daily=Array.from({length:n},()=>[0,0,0,0,0,0]);for(const [a,b] of chain){const e=V.mul(V.unit(V.sub(P[a],P[b])),ld.P*bw);for(let i=0;i<3;i++){daily[b][i]+=e[i];daily[a][i]-=e[i];}}daily[red.length-1][3]+=ld.M*bw*1000;
 const mom=ax=>{const F=Array.from({length:n},()=>[0,0,0,0,0,0]);for(let k=0;k<3;k++)F[red.length-1][3+k]=M*1000*ax[k];return F;};
 const cases=[];for(const [nm,mode,F] of [['flex',0,mom([1,0,0])],['ext',1,mom([-1,0,0])],['lat',2,mom([0,0,1])],['ax',3,mom([0,1,0])],['daily',0,daily]]){
  const sp=S.springs(q,Gr,mode,'load').concat(S.implants(q,Gr,red).S),A=S.assemble(P,sp),fv=new Float64Array(A.N);F.forEach((w,i)=>{if(i)w.forEach((x,k)=>fv[(i-1)*6+k]=x)});const uu=S.back(A.K,A.N,fv);
  cases.push({nm,F,springs:sp.map(s=>({kind:s.kind,a:s.a,b:s.b,c:s.c,R:s.R,D:s.D,r:s.r,b:s.b,...(s.kind==='fplate'?{b:s.b,w:s.q.b,t:s.q.t}:{}),Ln:s.Ln,E:s.kind==='rod'?S.ROD[st.rod].E:s.kind==='fplate'?110e3:undefined,q:Array.from(S.force(s,uu))})),u:Array.from(uu)});}
 out.push({name,P,red:red.length,zone:[red.findIndex(b=>b.li===f-1&&b.kind==='v'),red.findIndex(b=>b.li===f+1&&b.kind==='v')],chain,load:ld.P*bw,M:ld.M*bw*1000,pct:r.pct,rom0:{flex:r.rom0.flex,ext:r.rom0.ext,lat:r.rom0.lat,ax:r.rom0.ax},loss:r.loss,cases});}
// version 1.4: front plate, cages, screws across joints, screw design and mixed heads
const N=['C2','T3'],T=['T8','S1'],put=(lv,t)=>S=>Object.fromEntries(lv.flatMap(v=>['L','R'].map(q=>[v+q,S.defaultScrew(S.IX[v],q,t)]))),n={rodD:3.5};
one('C5 A4, body cage and front plate',N,'C5','A4',0,0,0,()=>({...n,support:'cage',plate:true}));
one('C5 A4, body cage, plate and rods',N,'C5','A4',1,1,0,()=>({...n,support:'cage',plate:true}));
one('C6 B2 ligamentous, disc cage and plate',N,'C6','B2L',0,0,0,()=>({...n,support:'disc',plate:true}));
one('C6 B2 ligamentous, disc cage, plate and rods',N,'C6','B2L',1,1,0,()=>({...n,support:'disc',plate:true}));
one('C6 B2 ligamentous, transfacet screws',N,'C6','B2L',0,0,0,S=>({...n,screws:put(['C5','C6'],'facet')(S)}));
one('L1 A4, body cage and side plate',T,'L1','A4',0,0,0,()=>({support:'cage',plate:true}));
one('L1 A4, body cage, plate and rods',T,'L1','A4',1,1,0,()=>({support:'cage',plate:true}));
one('L1 A4, 2+2, thin core, mixed heads',T,'L1','A4',2,2,0,S=>{const s=S.construct('L1',2,2,false);Object.values(s).forEach((q,i)=>{q.core=3.6;q.head=['mono','poly','uni'][i%3];if(i%2)q.shape='con';});return {screws:s};});
fs.writeFileSync('cases.json',JSON.stringify(out));console.log(out.map(o=>o.name+' '+o.P.length+' bodies').join('\n'));
