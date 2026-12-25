// Every type at every level: the list of types, a finite result, no verdict where none is allowed, and broken pieces that add up to the whole bone.
globalThis.window=globalThis;const F=require('./fractures.js'),S=require('./model.js');require('./anatomy.js');const fs=require('fs');let bad=0,n=0,calc=0;const ok=(x,m)=>{n++;if(!x){bad++;console.log('FAIL',m);}};
const page=fs.readFileSync(__dirname+'/index.html','utf8').split('class="refs"')[1],refs=(page.match(/<li>/g)||[]).length;
for(const [a,b] of [['C0','S1'],['C0','C5'],['C1','C3'],['L3','S1'],['T8','L3']]){S.setRange(a,b);for(const l of S.breakable(a,b))for(const k of S.typesAt(l)){const t=S.typeOf(k),w=[a,b,l,k].join(' '),s={...S.initial(),top:a,bot:b,level:l,type:k,frac:S.pick(t),mv:S.startMove(k),screws:S.construct(l,2,2,true)};
 for(const bl of t.bl?[false,true]:[false]){if(s.mv)s.mv.bl=bl;const r=S.solve(s);ok(r.pre.concat(r.red,r.loaded).every(q=>q.p.concat(q.R).every(isFinite)),w+' positions');
  if(t.na){ok(r.verdict==='Not assessed'&&!r.checks.length&&!r.score&&!r.pct&&!S.compare(s).length,w+' must give no result');ok(t.why&&t.why.length>60&&t.care&&t.desc&&t.ao,w+' texts');ok(t.refs.length&&t.refs.every(q=>q<=refs),w+' references');}
  else{calc++;ok(['Passes checks','Borderline','At risk','Unstable'].includes(r.verdict)&&isFinite(r.maxPct),w+' verdict');}}}}
S.setRange('C0','S1');
const vol=m=>{let v=0;const p=m.pos,I=m.idx;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3;v+=p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])-p[a+1]*(p[b]*p[c+2]-p[b+2]*p[c])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c]);}return Math.abs(v)/6000;};
for(const l of ['C1','C2','C3','C5','C7','T1','T8','T12','L1','L5','S1'])for(const k of F.at(l)){const t=F.T[k];if(!t.cut)continue;const li=S.IX[l],want=t.cut(S.L[li],true).length+1,q=Anatomy.split(li,t.cut(S.L[li],true)),V=vol(Anatomy.whole(li)),sum=q.reduce((a,p)=>a+vol(p),0);ok(q.length===want&&q.every(p=>vol(p)>.02),`${l} ${k} pieces ${q.map(p=>p.id+' '+vol(p).toFixed(2))}`);ok(sum>V*.88&&sum<V*1.03,`${l} ${k} pieces make ${(sum/V*100).toFixed(0)}% of the bone`);}
console.log(`${n} checks, ${bad} failed; ${calc} calculated cases`);process.exit(bad?1:0);
