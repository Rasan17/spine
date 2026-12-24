// Zhao 2015 and Chiba set-up inside the studio: T11-L3, L1 burst, 7 mm screws one above/one below, 6.35 mm titanium rods, pure moment, no correction, elderly bone
const fs=require('fs');const src0=fs.readFileSync('model_open.js','utf8');
function build(Q){let s=src0;const r=(a,b)=>{if(s.split(a).length!==2)throw a;s=s.replace(a,b);};
 r("const kb=6*NMDEG*",`const kb=${Q.bone}*NMDEG*`);r("kr=lg(150,.25)*NMDEG",`kr=lg(150,${Q.kr})*NMDEG`);r("let ka=lg(6000,60)",`let ka=lg(6000,${Q.ka})`);
 const g={};new Function('module','window',s)(undefined,g);return g.Spine;}
function run(S,st,M){const r=S.solve(st),f=S.IX[st.level],q={...st,zone:[f-1,f+1]};q.G=S.stack(q,true);const Gr=S.rejoin(q.G,r.red),imp=S.implants(q,Gr,r.red),P=r.red.concat(imp.X).map(b=>b.p),sp=S.springs(q,Gr,0,'load').concat(imp.S),A=S.assemble(P,sp),F=new Float64Array(A.N);F[(r.red.length-2)*6+3]=M*1000;const u=S.back(A.K,A.N,F);
 const m=sp.filter(s=>s.kind==='screw'&&s.li===f+1).map(s=>{const e=S.force(s,u);return Math.hypot(e[3],e[4])/1000;});return {r,m:m.length?m[0]:0};}
const set=(S,com,bmd,u,d,ix,dia,rod,extra={})=>{S.setRange('T10','L4');const b=S.initial(),sc=S.construct('L1',u,d,!!ix);for(const k in sc)if(dia)sc[k].dia=dia;return {...b,top:'T10',bot:'L4',frac:{...S.pick(S.TYPES.A4),com},bmd,screws:sc,rodD:rod,plan:0,posture:0,distract:0,...extra};};
if(require.main===module){
const now={bone:6,kr:.25,ka:60};
for(const [n,Q] of [['studio as it is',now],['softer bone grip (2)',{...now,bone:2}],['grip 2, broken body 0.02',{bone:2,kr:.02,ka:15}],['grip 1.5, body 0.02',{bone:1.5,kr:.02,ka:15}],['grip 1, body .02',{bone:1,kr:.02,ka:15}]]){const S=build(Q);console.log('\n'+n);
 for(const com of [75,95])for(const bmd of [1,.6]){const a=run(S,set(S,com,bmd,1,1,0,7,6.35),7.5),c=run(S,set(S,com,bmd,1,1,0,7,6.35),5),l=run(S,set(S,com,bmd,2,2,0,null,5.5,{head:'poly'}),7.5),s=run(S,set(S,com,bmd,1,1,0,null,5.5,{head:'poly'}),7.5),i=run(S,set(S,com,bmd,1,1,1,null,5.5,{head:'poly'}),7.5);const p=q=>['fe','lat','ax'].map(k=>q.r.pct[k].toFixed(0)).join('/');
  console.log(` comminution ${com} bone ${bmd}: screw moment at 7.5 Nm ${a.m.toFixed(2)} (measured 2.7), at 5 Nm ${c.m.toFixed(2)} (1.2-1.7) | motion % FE/side/rot  Zhao 1+1 ${p(a)} | McDonnell 1+1 ${p(s)}  1+1F ${p(i)}  2+2 ${p(l)}`);}}
}
module.exports={build,run,set};
