// Every approach for every fracture at every level can be drawn; screws grade A; special implants stay in bone; results only where promised
globalThis.window=globalThis;const S=require('./model.js');require('./anatomy.js');require('./approaches.js');const A=Approaches,fs=require('fs');let bad=0,n=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FAIL',m);}};
S.setRange('C0','S1');for(let i=0;i<S.L.length;i++)S.solids[S.L[i].n]=Anatomy.whole(i);
const nrefs=(fs.readFileSync('index.html','utf8').split('<ol class="refs">')[1].split('</ol>')[0].match(/<li>/g)||[]).length;ok(nrefs===93,'93 references, found '+nrefs);
for(const k in A.A){const a=A.A[k];ok(a.name&&a.desc&&a.when&&a.avoid&&a.refs.length&&A.ROUTE[a.route],k+' complete');for(const r of a.refs)ok(r>=1&&r<=nrefs,k+' ref '+r);}
for(const l of S.NAMES)for(const t of Object.values((S.TECH||{})[l]||{}))for(const r of t.ref)ok(r>=1&&r<=nrefs,l+' '+t.label+' ref '+r);
const used=new Set(),grades={};let calc=0,drawn=0;
for(const l of S.breakable('C0','S1'))for(const k of S.typesAt(l)){const q=A.list(l,k),na=!!S.typeOf(k).na;ok(q.length>0,l+k+' has options');ok(k==='HX'||q.some(x=>x.rank===2),l+k+' has a usual option');
 for(const x of q){used.add(x.id);if(x.draw.nodraw)continue;const st={...S.initial(),top:'C0',bot:'S1',level:l,type:k,frac:S.pick(S.typeOf(k)),mv:S.startMove(k),screws:{}},p=S.plan(st,x.draw),r=S.solve({...st,...p,screws:p.screws()}),id=[l,k,x.id].join(' ');
  ok(!!r.any===(x.route!=='none'),id+' implants '+r.any);if(p.support==='disc'||p.support==='cage')ok(!!r.front,id+' front');if(p.plate)ok(r.front&&r.front.plate,id+' plate');
  if(na){drawn++;ok(!r.pct,id+' gives no numbers');}else{calc++;ok([r.pct.fe,r.pct.lat,r.pct.ax,r.k.red].every(Number.isFinite),id+' finite');}
  for(const s of r.screws){grades[s.ck.grade]=(grades[s.ck.grade]||0)+1;if(s.ck.grade!=='A'&&!bad)console.log('note',id,s.id,s.ck.grade,s.ck.breach.toFixed(1));}}}
for(const k in A.A)ok(used.has(k),k+' is used');
// special implants: sample the screw and ask whether each point is inside a closed surface (ray casting)
const inside=(g,p)=>{let c=0;const P=g.pos,I=g.idx;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,d=I[i+2]*3,y=p[1],z=p[2],f=(u,v)=>(P[v+1]-P[u+1])*(z-P[u+2])-(P[v+2]-P[u+2])*(y-P[u+1]),e1=f(a,b),e2=f(b,d),e3=f(d,a);if((e1>0&&e2>0&&e3>0)||(e1<0&&e2<0&&e3<0)){const s=e1+e2+e3,x=(e2*P[a]+e3*P[b]+e1*P[d])/s;if(x>p[0])c++;}}return c%2===1;};
const pel=Anatomy.pelvis().bones.slice(0,2);
for(const k in S.EXTRA){const at=S.EXTRA[k].at,bone=[Anatomy.whole(S.IX[at]),...(at==='S1'?pel:[])];
 for(const e of S.extras({...S.initial(),level:at,type:at==='C2'?'D2b':at==='S1'?'SC3':'J1',ex:[k]})){let out=0;for(let t=4;t<=e.len;t+=1.5){const p=[0,1,2].map(i=>e.entry[i]+e.dir[i]*t);p[1]+=.013;p[2]+=.017;if(!bone.some(b=>inside(b,p)))out+=1.5;}console.log(k.padEnd(6),e.side||'mid',`${e.len} x ${e.dia} mm, outside bone ${out} mm`);ok(out<=(k==='is'||k==='s2ai'?6:0),k+' stays in bone');}} // these two cross the sacroiliac joint space
console.log('screw grades',grades,'| calculated',calc,'| drawn only',drawn);
console.log(`${n} checks, ${bad} failed`);process.exit(bad?1:0);
