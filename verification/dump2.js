const S=require('./model_open.js'),fs=require('fs');const {IX,L}=S,V=S.v,out=[];
const D2R=Math.PI/180;
for(const [name,level,type,u,d,ix] of [['no fixation','L1','A4',0,0,0],['1+1','L1','A4',1,1,0],['2+2','L1','A4',2,2,0],['3+3','L1','A4',3,3,0],['B2 2+2','L1','B2',2,2,0],['L3 C 2+2','L3','C',2,2,0]]){S.setRange('T6','S1');const b=S.initial(),st={...b,level,type,frac:S.pick(S.TYPES[type]),plan:S.TYPES[type].plan,screws:S.construct(level,u,d,!!ix)},r=S.solve(st),f=IX[level];
 const q={...st,zone:[f-1,f+1]};q.G=S.stack(q,true);const G=q.G,o={name,f,cobb:{pre:r.k.pre,red:r.k.red,load:r.k.load}};
 const pack=(B,X,sp)=>({P:B.concat(X).map(b=>b.p),R0:B.concat(X).map(b=>b.R),n:B.length,z:[B.findIndex(b=>b.li===f-1&&b.kind==='v'),B.findIndex(b=>b.li===f+1&&b.kind==='v')],vs:B.map((b,i)=>i).filter(i=>B[i].kind==='v'),sp:sp.map(s=>({a:s.a,b:s.b,c:s.c,R:s.R,D:s.D,e0:s.e0?Array.from(s.e0):[0,0,0,0,0,0]}))});
 if(u){const imp=S.implants(q,G,G.B),sp=S.springs(q,G,1,'reduce').concat(imp.S);
  for(const side of 'LR'){const near=imp.S.filter(s=>s.kind==='rod'&&s.side===side&&s.hi>=f&&s.lo<=f),tot=near.reduce((a,s)=>a+s.Ln,0);near.forEach(s=>{const w=s.Ln/tot;s.e0=new Float64Array(6);s.e0[1]=st.distract*w;s.e0[3]=-st.plan*D2R*w;const R=S.mid(G.B,f).R,mtv=(m,v)=>[m[0]*v[0]+m[3]*v[1]+m[6]*v[2],m[1]*v[0]+m[4]*v[1]+m[7]*v[2],m[2]*v[0]+m[5]*v[1]+m[8]*v[2]];if(s.hi>f){const t=mtv(s.R,V.mv(R,[-st.frac.tlat,0,-st.frac.tap]));s.e0[0]+=t[0];s.e0[2]+=t[2];}});}
  o.reduce=pack(G.B,imp.X,sp);}
 const Gr=S.rejoin(G,r.red),im=S.implants(q,Gr,r.red);o.load=pack(r.red,im.X,S.springs(q,Gr,0,'load').concat(im.S));const ld=S.LOADS[st.load];o.Pn=ld.P;o.M=ld.M*1000;o.flex=r.rom.flex;out.push(o);}
fs.writeFileSync('nl.json',JSON.stringify(out));
