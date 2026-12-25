// node test-screws.js : core, thread, taper and head settings
globalThis.window=globalThis;const S=require('./model.js');let n=0,bad=0;
const ok=(t,c)=>{n++;if(!c){bad++;console.log('FAIL',t);}};
for(const [r,lv,t] of [[['T6','S1'],'L1','A4'],[['C2','T3'],'C6','C'],[['T1','L2'],'T8','B2L'],[['T10','S1'],'L4','A3']]){
 S.setRange(...r);const b={...S.initial(),level:lv,type:t,frac:S.pick(S.TYPES[t])};b.screws=S.construct(lv,2,2,false);if(!Object.keys(b.screws).length)continue;
 const go=(o,st={})=>{const s=JSON.parse(JSON.stringify(b.screws));for(const k in s)Object.assign(s[k],typeof o==='function'?o(s[k]):o);return S.solve({...b,...st,screws:s});},same=(x,y)=>['fe','lat','ax'].every(k=>Math.abs(x.pct[k]-y.pct[k])<1e-6)&&Math.abs(x.maxBend-y.maxBend)<1e-9&&Math.abs(x.maxPull-y.maxPull)<1e-9;
 const u=go({}),w=lv+' ';
 ok(w+'usual core typed in is the usual screw',same(u,go(s=>({core:.7*s.dia}))));
 ok(w+'pitch changes nothing',same(u,go({pitch:1.2}))&&same(u,go({pitch:4.5})));
 ok(w+'head per screw equals head for all',same(go({head:'poly'}),go({},{head:'poly'}))&&same(go({head:'uni'}),go({},{head:'uni'})));
 const s0=Object.values(b.screws)[0],thin={...s0,core:.6*s0.dia},thick={...s0,core:.82*s0.dia};
 ok(w+'thin core holds more, thick less',S.grip(thin)>1&&S.grip(s0)===1&&S.grip(thick)<1);
 ok(w+'core kept within 50 to 85%',S.coreOf({...s0,core:.1})===.5*s0.dia&&S.coreOf({...s0,core:99})===.85*s0.dia);
 ok(w+'taper thicker at head, thinner at tip',S.coreAt({...s0,shape:'con'},0)>S.coreOf(s0)&&S.coreAt({...s0,shape:'con'},s0.len)<S.coreOf(s0));
 const m=go({}),p=go({head:'poly'}),q=go({head:'uni'});
 ok(w+'uniplanar flexion between fixed and polyaxial',Math.abs(q.pct.fe-m.pct.fe)<=Math.abs(p.pct.fe-m.pct.fe)+1e-6);
 for(const r of [go({core:3,shape:'con',head:'uni'}),p,q])ok(w+'numbers are finite',[r.pct.fe,r.pct.lat,r.pct.ax,r.maxBend,r.maxPull].every(Number.isFinite));
}
console.log(n+' checks, '+bad+' failed');process.exit(bad?1:0);
