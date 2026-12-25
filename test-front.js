// Front plate, cage, 360 degree fixation and neck screw types against published cadaver tests. Percent = motion left, of the intact spine.
globalThis.window=globalThis;const S=require('./model.js');require('./anatomy.js');let bad=0,n=0;
S.setRange('C2','T3');for(let i=0;i<S.L.length;i++)S.solids[S.L[i].n]=Anatomy.whole(i);
const Z={ant:0,post:0,com:0,app:1,canal:0,plc:0,ky:0,tap:0,tlat:0};
const run=(level,type,frac,o)=>{const r=S.solve({...S.initial(),level,type,frac:{...Z,...frac},plan:0,distract:0,rodD:level[0]==='C'?3.5:5.5,screws:{},...o});const p=r.pct;return {fe:p.fe,flex:r.rom.flex/r.rom0.flex*100,ext:r.rom.ext/r.rom0.ext*100,lat:p.lat,ax:p.ax,mean:(p.fe+p.lat+p.ax)/3,r};};
const show=(t,x)=>console.log('  '+t.padEnd(44),['flex','ext','fe','lat','ax','mean'].map(k=>k+' '+x[k].toFixed(0).padStart(3)).join('  '),x.r.verdict);
const ok=(c,m)=>{n++;if(!c)bad++;console.log((c?'  ok    ':'  FAIL  ')+m);};
const scr=(a,t)=>Object.fromEntries(a.flatMap(v=>['L','R'].map(q=>[v+q,S.defaultScrew(S.IX[v],q,t)])));
console.log('One-level corpectomy, C4 to C6 (Dogan 2008: plate 30%, plate and rods below 5%)');
{const f={support:'cage'},g=run('C5','A1',{},{...f}),p=run('C5','A1',{},{...f,plate:true}),b=run('C5','A1',{},{...f,screws:scr(['C4','C6'])}),c=run('C5','A1',{},{...f,plate:true,screws:scr(['C4','C6'])});
 show('graft alone',g);show('graft and plate',p);show('graft and rods',b);show('graft, plate and rods',c);
 ok(p.mean>18&&p.mean<45,'plate leaves about 30%');ok(c.mean<9,'front and back leaves only a few percent');ok(c.mean<p.mean*.4,'front and back is far stiffer than the plate alone');ok(g.mean>p.mean*1.5,'graft without a plate is loose');}
console.log('Torn disc, facets and ligaments at C5/6 (Koh 2001, Kim 2004, Duggal 2005, Riesenburger 2012: plate 63 to 89%, lateral mass screws 17 to 34%)');
{const F={plc:2},T=['C6','B2L',F],g=run(...T,{}),p=run(...T,{support:'disc',plate:true}),b=run(...T,{screws:scr(['C5','C6'])}),d=run(...T,{support:'disc',screws:scr(['C5','C6'])}),c=run(...T,{support:'disc',plate:true,screws:scr(['C5','C6'])}),w=run(...T,{support:'disc',plate:true,screws:scr(['C5','C6'],'ped')});
 show('injured',g);show('disc cage and plate',p);show('lateral mass screws',b);show('disc cage and lateral mass screws',d);show('front and back, lateral mass',c);show('front and back, pedicle screws',w);
 ok(p.mean>35&&p.mean<95,'plate alone is within the published span');ok(b.mean>10&&b.mean<40,'lateral mass screws are within the published span');ok(b.mean<p.mean,'screws from the back hold better than a plate');ok(p.flex>p.ext,'the plate is weakest in flexion (Koh)');ok(d.mean<=b.mean+1,'a graft in front helps the back screws');ok(c.mean<p.mean*.5,'front and back is much stiffer than the plate alone');}
console.log('C5 to C7 after posterior ligament injury (Tong 2016: transfacet 22, 9, 11; lateral mass rods 9, 8, 22)');
{const T=['C6','A1',{plc:2}],t=run(...T,{screws:scr(['C5','C6'],'facet')}),m=run(...T,{screws:scr(['C5','C6','C7'].slice(0,3))});show('transfacet screws, no rod',t);show('lateral mass screws and rods',m);
 ok(t.fe>10&&t.fe<35,'transfacet, flexion and extension');ok(t.lat<20&&t.ax<25,'transfacet, bending and rotation');ok(m.fe<t.fe,'rods hold flexion better');}
console.log('Unstable burst at L1 (Kallemeier 2008: front and back < back with strut < back < front alone; only front and back held rotation to intact)');
{S.setRange('T8','L5');for(let i=0;i<S.L.length;i++)S.solids[S.L[i].n]=S.solids[S.L[i].n]||Anatomy.whole(i);const f={ant:50,post:15,com:65,app:3,canal:40,plc:2,ky:8},T=['L1','B2',f],s=scr(['T12','L2']),b=run(...T,{screws:s}),k=run(...T,{screws:s,support:'cage'}),p=run(...T,{support:'cage',plate:true}),c=run(...T,{screws:s,support:'cage',plate:true}),u=run(...T,{});
 show('injured',u);show('front: strut and plate',p);show('back: 1 above, 1 below',b);show('back with strut',k);show('front and back',c);
 ok(c.mean<k.mean&&k.mean<b.mean&&b.mean<p.mean,'same order as published');ok(p.flex<100&&p.lat<100,'front alone is below intact in flexion and bending');ok(p.ax>c.ax*1.5,'front alone is poor in rotation');}
console.log(`${n} checks, ${bad} failed`);process.exit(bad?1:0);
