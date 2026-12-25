// C1-C2 fixation cases of version 1.6, for other solvers to repeat. model_open.js = model.js with its inner functions exported and motion12 recorded in REC
globalThis.window=globalThis;const S=require('./model_open.js'),fs=require('fs');S.setRange('C0','T3');const out=[];
for(const [name,o] of [['C1 lateral mass and C2 pedicle',{C1:'',C2:''}],['C1 lateral mass and C2 pars',{C1:'',C2:'pars'}],['C1 lateral mass and C2 laminar',{C1:'',C2:'lam'}],['C1-C2 transarticular',{C2:'ta'}]]){
 const scr={};for(const x in o)for(const q of 'LR')scr[x+q]=S.defaultScrew(S.IX[x],q,o[x]);globalThis.REC=[];
 const r=S.solve({...S.initial(),top:'C0',bot:'T3',level:'C2',type:'D2b',rodD:3.5,screws:scr}).c12,rec=REC.filter(z=>z.imp.S.length);
 const B=rec[0].G.B,ix=n=>B.findIndex(b=>b.li===S.IX[n]&&b.kind==='v');
 out.push({name,P:rec[0].P,red:B.length,zone:[ix('C2'),ix('C1')],chain:[],pct:r.pFixed,cases:rec.map(z=>{const F=z.P.map(()=>[0,0,0,0,0,0]);z.f.forEach((v,i)=>F[1+Math.floor(i/6)][i%6]=v);
  return {nm:z.c,F,u:Array.from(z.u),springs:z.S2.map(s=>({kind:s.kind,a:s.a,b:s.b,c:s.c,R:s.R,D:s.D,r:s.r,Ln:s.Ln,E:s.kind==='rod'?S.ROD.ti?.E??Object.values(S.ROD)[0].E:undefined,q:Array.from(S.force(s,z.u))}))};})});}
fs.writeFileSync('cases.json',JSON.stringify(out));console.log(out.map(o=>o.name+' '+o.P.length+' bodies, '+o.cases.length+' loads').join('\n'));
