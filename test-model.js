const S=require('./model.js');
const f=(x,n=1)=>x.toFixed(n).padStart(6);
function row(name,r){console.log(name.padEnd(40),'ROM%',f(r.pct.fe,0),f(r.pct.lat,0),f(r.pct.ax,0),'| kyph',f(r.k.pre),f(r.k.red),f(r.k.load),'norm',f(r.k.norm),'| rod',f(r.maxRod*100,0),'bend',f(r.maxBend*100,0),'pull',f(r.maxPull*100,0),'LSC',r.score.ls,'canal',f(r.canal.red,0),'|',r.verdict);}
let s=S.initial();
const r=S.solve(s);console.log('intact L1 zone ROM (7.5Nm)',r.rom0,'expected FE',(12+10.1)*.75);
for(const t of Object.keys(S.TYPES)){const q={...s,type:t,frac:S.pick(S.TYPES[t])};console.log('\n'+t);const T=Date.now();for(const c of S.compare(q))row(c.name,c.r);console.log(Date.now()-T,'ms');}
console.log('\nplan sweep');for(const p of [0,5,10,15,20,25])row('plan '+p,S.solve({...s,plan:p,distract:0}));
for(const p of [0,5,10])row('distract '+p,S.solve({...s,plan:0,distract:p}));
console.log('\nvariants');for(const [n,o] of Object.entries({base:{},cage:{support:'cage'},cement:{support:'cement'},CoCr:{rod:'CoCr'},rod635:{rodD:6.35},PEEK:{rod:'PEEK'},poly:{head:'poly'},osteo:{bmd:.5},cross:{cross:true},lami:{lami:true},bend:{load:'bending'},heavy:{weight:120}}))row(n,S.solve({...s,...o}));
console.log('\nBolesta analogue L2');for(const c of S.compare({...s,level:'L2',plan:0,distract:0}))row(c.name,c.r);
for(const l of S.FRACTURABLE)row(l,S.solve({...s,level:l,screws:S.construct(l,2,2,false)}));
for(let i=0;i<13;i++){const d=S.defaultScrew(i),c=S.checkScrew(i,'L',d);console.log(S.L[i].n,d.dia,d.len,c.grade,c.breach.toFixed(1),c.where,c.anterior);}
console.log(r.rodSeg.map(x=>[x.side,x.lo,x.hi,x.moment.toFixed(1),x.stress.toFixed(0)].join(' ')),r.screws.map(x=>[x.id,x.moment.toFixed(1),x.pull.toFixed(0),x.cap.toFixed(0)].join(' ')));
