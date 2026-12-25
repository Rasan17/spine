// node test-safety.js : artery and root distances, loosening, endplates under cages, and C1-C2 motion
globalThis.window=globalThis;const S=require('./model.js');let n=0,bad=0;const ok=(t,c)=>{n++;if(!c){bad++;console.log('FAIL',t);}};
const near=(a,b,t)=>Math.abs(a-b)<=t;
for(const r of [['C0','T3'],['T1','S1']]){S.setRange(...r);for(const v of S.L)for(const q of 'LR')for(const t of ['',...Object.keys(S.techs(v.n)||{}).filter(Boolean)]){
 const i=S.IX[v.n],s=S.defaultScrew(i,q,t),d=S.nearby(i,q,s);ok(`${v.n}${q} ${t} default screw is 1 mm or more from artery and roots`,(d.va===null||d.va>=1)&&(d.nr===null||d.nr>=1));}}
S.setRange('C0','T3');
for(const v of ['C3','C4','C5','C6']){const i=S.IX[v],s=S.defaultScrew(i,'L','ped');ok(v+' pedicle screw aimed outwards reaches the artery',S.nearby(i,'L',{...s,dm:-25}).va<0);}
for(const [t,hit] of [['',1],['pars',1],['ta',1],['lam',0]])ok('high-riding artery, C2 '+t,(S.nearby(S.IX.C2,'L',S.defaultScrew(S.IX.C2,'L',t),true).va<0)===!!hit);
S.setRange('T6','S1');for(const v of ['L2','L4']){const i=S.IX[v],s=S.defaultScrew(i,'R');ok(v+' screw placed low reaches the root',S.nearby(i,'R',{...s,ey:-9}).nr<0);ok(v+' left and right agree',near(S.nearby(i,'R',s).nr,S.nearby(i,'L',S.defaultScrew(i,'L')).nr,1e-6));}
// loosening: published ratios
const k={breach:0},f=(o,b)=>S.fatigue({dia:6,len:45,cem:false,...o},k,b);
ok('6 mm screw loosens at 334 N in the Viezens group',near(f({},.855),334,1));ok('8 to 10 mm about 36% more',near(f({dia:9},.855)/f({},.855),1.36,.03));ok('osteoporotic 60% of normal',near(f({},.77)/f({},.94),.6,.02));ok('cement 1.9 times',near(f({cem:true},.6)/f({},.6),1.9,.01));
const b=S.initial(),a=S.solve(b),w=S.solve({...b,worn:true}),lo=S.solve({...b,bmd:.6});ok('worn screws let more motion through',w.pct.lat>a.pct.lat&&w.pct.fe>a.pct.fe);ok('weak bone loosens sooner',lo.maxFat>a.maxFat);
// cages
const cg=(o)=>S.solve({...b,screws:{},support:'cage',plate:true,...o}),c1=cg({}),c2=cg({load:'bending'}),c3=cg({bmd:.6});ok('two endplates carry the body cage',c1.ends.length===2&&c1.ends.every(e=>e.F>0));ok('more load, more use',c2.maxEnd>c1.maxEnd);ok('weak bone, more use',c3.maxEnd>c1.maxEnd);ok('no cage, no endplate check',a.ends.length===0);
// C1-C2
S.setRange('C0','T3');const put=o=>{const s={};for(const x in o)for(const q of 'LR')s[x+q]=S.defaultScrew(S.IX[x],q,o[x]);return s;},c=(s,o={})=>S.solve({...S.initial(),top:'C0',bot:'T3',level:'C2',type:'D2b',rodD:3.5,screws:put(s),...o}).c12;
const h=c({C1:'',C2:''});ok('injury as measured: 320, 429, 120%',near(h.pInjured.fe,320,8)&&near(h.pInjured.lat,429,14)&&near(h.pInjured.ax,120,3));
ok('Harms within 6 points of 41, 21, 8% (Daniel 2017)',near(h.pFixed.fe,41,6)&&near(h.pFixed.lat,21,6)&&near(h.pFixed.ax,8,6));
ok('Magerl screws also hold',Object.values(c({C2:'ta'}).pFixed).every(x=>x<50));ok('screws in C1 alone do not join C1 to C2',c({C1:''}).fixed===null);ok('hangman’s gets no C1-C2 numbers',!c({C1:'',C2:''},{type:'H2'}));
console.log('Harms',Object.values(h.pFixed).map(x=>x.toFixed(0)).join(' / '),'%  ',n+' checks, '+bad+' failed');process.exit(bad?1:0);
