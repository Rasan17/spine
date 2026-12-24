// how far do the answers move if every assumed value is wrong by up to a factor of 1.5 either way?
const fs=require('fs');let src=fs.readFileSync('model_open.js','utf8');
const rep=(a,b)=>{if(src.split(a).length!==2)throw a;src=src.replace(a,b);};
rep("let ka=lg(6000,60)*(nk?.5:1), kr=lg(150,.25)*NMDEG*(nk?.2:1)","let ka=lg(6000,60)*(nk?.5:1)*QQ.body, kr=lg(150,.25)*NMDEG*(nk?.2:1)*QQ.body");
rep("const kb=6*NMDEG*","const kb=6*QQ.bone*NMDEG*");
rep("let q=1; if(inj&&above)q=dk[0]; if(inj&&below)q=dk[1];","let q=1; if(inj&&above)q=Math.min(1,dk[0]*QQ.disc); if(inj&&below)q=Math.min(1,dk[1]*QQ.disc);");
rep("q[r]+=.5*g[r]","q[r]+=Math.min(1,.5*QQ.relax)*g[r]");
rep("s.D=s.D.map(x=>x*.3)","s.D=s.D.map(x=>x*.3*QQ.lax)");
src=src.replace("'use strict';","'use strict';const QQ=globalThis.QQ;");
globalThis.QQ={body:1,bone:1,disc:1,relax:1,lax:1};
const m={exports:{}};new Function('module','window',src)(m,undefined);const S=Object.keys(m.exports).length?m.exports:globalThis.Spine;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const base=S.initial(),C=[['1+1',1,1,0],['2+2',2,2,0],['2+2+F',2,2,1],['3+3',3,3,0]],R={},V={};let order={fe:0,lat:0,ax:0,bend:0,rod:0},N=400;
const run=()=>Object.fromEntries(C.map(c=>[c[0],S.solve({...base,screws:S.construct('L1',c[1],c[2],!!c[3])})]));
const pick=r=>({FE:r.pct.fe,Side:r.pct.lat,Rot:r.pct.ax,Rod:r.maxRod*100,Bend:r.maxBend*100,Settle:r.loss,Corrected:r.k.red}),b0=run();
for(let i=0;i<N;i++){for(const k in globalThis.QQ)globalThis.QQ[k]=Math.pow(1.5,2*rnd()-1);const q=run();for(const c in q){const p=pick(q[c]);for(const k in p)((R[c]??={})[k]??=[]).push(p[k]);(V[c]??={})[q[c].verdict]=(V[c][q[c].verdict]||0)+1;}
 const a=q['1+1'],b=q['2+2'];order.fe+=a.pct.fe>b.pct.fe;order.lat+=a.pct.lat>b.pct.lat;order.ax+=a.pct.ax>b.pct.ax;order.bend+=a.maxBend>b.maxBend;order.rod+=a.maxRod>b.maxRod;}
for(const c in R){console.log(c.padEnd(6),Object.entries(R[c]).map(([k,v])=>{v.sort((x,y)=>x-y);return `${k} ${pick(b0[c])[k].toFixed(1)} [${v[N*.05|0].toFixed(1)}–${v[N*.95|0].toFixed(1)}]`;}).join('  '),'|',JSON.stringify(V[c]));}
console.log('short worse than long, share of runs:',JSON.stringify(order),'of',N);
