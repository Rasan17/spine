// Builds a tilted, scaled spine with a known L1 collapse, writes it as STL (LPS), and checks that import recovers it.
globalThis.window=globalThis;require('./model.js');globalThis.Spine=window.Spine;require('./anatomy.js');const M=require('./measure.js'),S=Spine,{v:V}=S,fs=require('fs');
const k=1.06,st=S.initial(),out=process.argv[2];st.frac={...st.frac,ant:50,post:15,ky:5,tap:4,tlat:0};
const pre=S.stack({...st,posture:0},true),G=V.mm(V.rot([0,0,.12]),V.mm(V.rot([.1,0,0]),V.rot([0,.15,0]))),files=[];
const truth={};
for(let i=1;i<13;i++){const m=Anatomy.whole(i,1.3),b=S.mid(pre.B,i),n=S.L[i].n,w=[],L=S.L[i];
 for(let j=0;j<m.pos.length;j+=3){let p=[m.pos[j],m.pos[j+1],m.pos[j+2]];if(n===st.level)p=M.warp(p,L.h,L.d,{ant:.5,post:.15});const q=V.mul(V.mv(G,V.add(b.p,V.mv(b.R,p))),k);w.push([q[0]+30,-q[2]-80,q[1]+400]);} // LPS
 const T=m.idx.length/3,buf=Buffer.alloc(84+T*50);buf.write('SPACE=LPS');buf.writeUInt32LE(T,80);for(let t=0;t<T;t++)for(let c=0;c<3;c++)for(let e=0;e<3;e++)buf.writeFloatLE(w[m.idx[3*t+c]][e],84+t*50+12+c*12+e*4);
 if(out)fs.writeFileSync(`${out}/Segmentation_vertebrae_${n}.stl`,buf);files.push({name:`Segmentation_vertebrae_${n}.stl`,buf:buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length)});}
function report(files,label){const t=Date.now(),{bones}=M.readFiles(files),q=M.measure(bones);console.log('\n'+label,Date.now()-t,'ms; level, height, depth, width, pedicle width (L R), pedicle height, canal half width: measured/true');
 for(const m of q){const L=S.base[m.li],f=(a,b)=>a.toFixed(1)+'/'+(b*k).toFixed(1);console.log(m.n.padEnd(4),f(m.h,L.h),f(m.d,L.d),f(m.w,L.w),'|',f(m.ped.L?.w??NaN,L.pw),f(m.ped.R?.w??NaN,L.pw),f(m.ped.L?.h??NaN,L.ph),'hu',m.hu,'canal',m.gapMin?.toFixed(1));}
 const s=M.suspect(q);console.log('suspect',s);const F=M.fit(q,s.n);console.log('loss etc (true .50 .15, ky 5, tap 4.2):',Object.fromEntries(Object.entries(F.info).map(([a,b])=>[a,typeof b==='number'?+b.toFixed(2):b])));
 console.log('disc',Object.values(F.data).map((d,i)=>i?`${S.base[i].n} ${d.disc.toFixed(1)}/${(S.base[i].disc*k).toFixed(1)} ${d.lord===undefined?'':d.lord.toFixed(1)}/${S.base[i].lord}`:'').join('  '));
 S.setPatient(F.data);const i=F.info,r=S.solve({...st,frac:{...st.frac,ant:i.ant*100,post:i.post*100,ky:i.ky,tap:i.tap,tlat:i.tlat}});console.log('local angle injured',r.k.pre.toFixed(1),'true',(()=>{S.setPatient(null);return S.solve(st).k.pre.toFixed(1)})(),'verdict',r.verdict,'corrected',r.k.red.toFixed(1));}
if(process.argv[3])report([{name:'spine-export.json',buf:fs.readFileSync(process.argv[3])}],'Slicer JSON');else report(files,'STL');
