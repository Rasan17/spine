{ 'use strict';
const S=Spine, {L,IX,v:V}=S, $=id=>document.getElementById(id), T=THREE, KEY='spine-fixation-studio-1';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- state ----------
let ct=null; // imported CT anatomy: {M: measurements, fit, level}. Held in memory only, never stored
// the starting plan is worked out on its own region, whichever one is showing
function fresh(){const [a,b]=S.range();if(a==='T6'&&b==='S1')return S.initial();S.setRange('T6','S1');const p=S.initial();S.setRange(a,b);return p;}
let st=fresh(), view={stage:'red',bone:100,cut:false,ghost:false,cord:true,va:true,nr:true,lig:true,pelvis:true,heat:true,ang:true,names:true,hw:false}, sel=null, undo=[], redo=[], res=null, table=null, pin=null; // pin: a finished plan kept for comparison
const TY=()=>S.typeOf(st.type), na=()=>!!TY().na; // na: a fracture that is drawn but not calculated
const good=s=>s&&S.NAMES.includes(s.level)&&S.typesAt(s.level).includes(s.type)&&s.frac&&s.screws&&S.ROD[s.rod]&&S.LOADS[s.load]&&S.NEURO[s.neuro];
const load=d=>{if(d&&good(d.st)){st={...fresh(),...d.st};if(!S.breakable(st.top,st.bot).includes(st.level)){st.top='T6';st.bot='S1';if(!S.breakable('T6','S1').includes(st.level))st=fresh();}view={...view,...d.view};pin=d.pin&&d.pin.st&&Array.isArray(d.pin.facts)&&Array.isArray(d.pin.rows)&&good(JSON.parse(d.pin.st))?d.pin:null;}};
const snap=()=>JSON.stringify(st);
const save=()=>{if(ct)return;try{localStorage.setItem(KEY,JSON.stringify({st,view,pin}));}catch(e){}};
let lastPush=0,lastKey='';
function change(fn,key){const now=Date.now(),b=snap();if(!(key&&key===lastKey&&now-lastPush<900)){undo.push(b);if(undo.length>80)undo.shift();}lastKey=key||'';lastPush=now;redo=[];fn();refresh();}

// ---------- scene ----------
const host=$('stage'), canvas=$('view'), ren=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
ren.setPixelRatio(Math.min(2,devicePixelRatio||1));ren.localClippingEnabled=true;ren.outputEncoding=T.sRGBEncoding;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.05;
const scene=new T.Scene(), cam=new T.PerspectiveCamera(28,1,10,4000), ctl=new T.OrbitControls(cam,canvas);
ctl.enableDamping=true;ctl.dampingFactor=.12;ctl.minDistance=120;ctl.maxDistance=3000;
scene.add(new T.HemisphereLight(0xeaf6f4,0x35504e,.75));
const key=new T.DirectionalLight(0xfff3e2,1.15);key.position.set(-260,300,-260);scene.add(key);
const fill=new T.DirectionalLight(0xd9f0ff,.55);fill.position.set(300,100,320);scene.add(fill);
const rim=new T.DirectionalLight(0xffffff,.35);rim.position.set(320,-60,-200);scene.add(rim);
const cutPlane=new T.Plane(new T.Vector3(1,0,0),0);
const mat=(c,o)=>new T.MeshStandardMaterial({color:c,roughness:.62,metalness:0,side:T.DoubleSide,...o});
let pelvis=null; // hip bones and symphysis, made the first time the sacrum is shown
const M={bone:mat(0xe9dcc0),frac:mat(0xe58a63),part:mat(0xc9503a),disc:mat(0x9fc3c6,{roughness:.4}),cord:mat(0xf2cf63,{roughness:.45}),lig:mat(0xd8d2b4,{roughness:.8}),torn:mat(0xe4502e),
 ti:new T.MeshStandardMaterial({color:0xaeb9c4,metalness:.75,roughness:.32,emissive:0x1b2126}),sel:new T.MeshStandardMaterial({color:0x4fd8cf,metalness:.4,roughness:.35,emissive:0x0c4a46}),
 rod:new T.MeshStandardMaterial({vertexColors:false,metalness:.45,roughness:.35}),ghost:new T.MeshBasicMaterial({color:0x9ff0e6,transparent:true,opacity:.13,depthWrite:false}),
 mark:new T.MeshBasicMaterial({color:0x4fd8cf,transparent:true,opacity:.85,depthTest:false}),line:new T.LineBasicMaterial({color:0xffffff,depthTest:false,transparent:true})};
for(const k in M)for(const c of [M[k].color,M[k].emissive])if(c)c.convertSRGBToLinear();
const FRC=new T.Color(0xe08050).convertSRGBToLinear(), BONE=M.bone.color.clone();
const root=new T.Group();scene.add(root);
const geoOf=m=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(m.pos,3));g.setIndex(m.idx);g.computeVertexNormals();return g;};
const generic=[];
const bones=[], ghosts=[], discs=[], ligs=[], marks=[], screwObj={}; let archMesh=null, frags=[], talG=new T.Group(), fracKey='', rods=new T.Group(), crossG=new T.Group(), cageG=new T.Group(), lines, tags=[], cord;
const m4=b=>new T.Matrix4().set(b.R[0],b.R[1],b.R[2],b.p[0],b.R[3],b.R[4],b.R[5],b.p[1],b.R[6],b.R[7],b.R[8],b.p[2],0,0,0,1);
const at=(b,q)=>V.add(b.p,V.mv(b.R,q));
const v3=a=>new T.Vector3(a[0],a[1],a[2]);

// a sleeve through a list of centres, with its own width and depth at each
function sleeve(n,seg){const g=new T.BufferGeometry(),p=new Float32Array(n*seg*3),ix=[];for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=i*seg+j,b=i*seg+(j+1)%seg;ix.push(a,b,a+seg,b,b+seg,a+seg);}
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(ix);return g;}
function setSleeve(g,rings,seg){const p=g.attributes.position.array;let k=0;for(const r of rings)for(let j=0;j<seg;j++){const a=j/seg*Math.PI*2,q=at(r.b,[r.c[0]+Math.cos(a)*r.rx,r.c[1],r.c[2]+Math.sin(a)*r.rz]);p[k++]=q[0];p[k++]=q[1];p[k++]=q[2];}
 g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();}

// discs: rings from the centre of the lower face, round the rim, to the centre of the upper face
const DT=[0,0,0,0,.2,.5,.8,1,1,1,1],DS=[0,.35,.65,.93,1,1.04,1,.93,.65,.35,0];
// surface of a scanned endplate on a 2 mm grid in the vertebra's own frame; sign 1 = upper, -1 = lower
function plate(pos,idx,v,sign){const n=40,H=new Float32Array(n*n).fill(NaN),lim=v.h*.05;
 for(let t=0;t<idx.length;t+=3){const a=3*idx[t],b=3*idx[t+1],c=3*idx[t+2],ax=pos[a],az=pos[a+2],bx=pos[b],bz=pos[b+2],cx=pos[c],cz=pos[c+2],D=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);if(Math.abs(D)<1e-9||Math.max(az,bz,cz)<-v.d/2-3)continue;
  const g=x=>x/2+n/2;for(let i=Math.max(0,Math.ceil(g(Math.min(ax,bx,cx))));i<=Math.min(n-1,g(Math.max(ax,bx,cx)));i++)for(let j=Math.max(0,Math.ceil(g(Math.min(az,bz,cz))));j<=Math.min(n-1,g(Math.max(az,bz,cz)));j++){const x=(i-n/2)*2-ax,z=(j-n/2)*2-az,u=(x*(cz-az)-(cx-ax)*z)/D,w=((bx-ax)*z-x*(bz-az))/D;if(u<-1e-6||w<-1e-6||u+w>1+1e-6)continue;
   const y=sign*(pos[a+1]+u*(pos[b+1]-pos[a+1])+w*(pos[c+1]-pos[a+1])),k=i*n+j;if(y>lim&&!(H[k]>=y))H[k]=y;}}
 return (x,z)=>{const y=H[Math.round(x/2+n/2)*n+Math.round(z/2+n/2)];return y>0?sign*Math.max(v.h/2-14,Math.min(v.h/2+4,y)):null;};}
// outline and height of a disc face: 28 spokes, each ending where the endplate does, evened out round the rim
const NQ=[0,.35,.65,.93,1,1.04];
function face(v,sign){const P=v.plates&&v.plates[sign>0?0:1],flat=sign*v.h/2;if(!P)return Array.from({length:28},()=>({r:1,y:NQ.map(()=>flat-sign*1.2)}));
 const c0=P(0,0)??flat;let R=[],G=[];
 for(let q=0;q<28;q++){const cx=Math.cos(q/28*Math.PI*2)*v.w/2,cz=Math.sin(q/28*Math.PI*2)*v.d/2,o=[c0];let e=.05,miss=0;for(;e<1.12;e+=.05){let y=P(cx*e,cz*e),last=o[o.length-1];if(y===null||(e>.6&&sign*(last-y)>1.6)){if(e>.6||++miss>2)break;y=last;}o.push(y);}
  R.push(Math.max(.55,e-.08));G.push(o);}
 const even=a=>a.map((x,q)=>(a[(q+27)%28]+2*x+a[(q+1)%28])/4);for(let n=0;n<3;n++)R=even(R);
 let Y=NQ.map(e=>G.map((o,q)=>o[Math.min(o.length-1,Math.round(e*R[q]/.05))]));Y=Y.map((a,k)=>{if(k)for(let n=0;n<3;n++)a=even(a);return a;});
 return R.map((r,q)=>({r,y:Y.map(a=>a[q]-sign*1)}));}

// a small text label that always faces the viewer
function tag(){const c=document.createElement('canvas'),t=new T.CanvasTexture(c),m=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true}));t.encoding=T.sRGBEncoding;t.minFilter=T.LinearFilter;t.generateMipmaps=false;m.renderOrder=10;m.userData={c,text:''};root.add(m);return m;}
function write(m,text,big,ink='#fff'){if(m.userData.text===text+ink)return;m.userData.text=text+ink;const c=m.userData.c,x=c.getContext('2d'),font=`${big?600:500} 44px Archivo,system-ui,sans-serif`;x.font=font;c.width=Math.ceil(x.measureText(text).width)+36;c.height=68;x.font=font;x.fillStyle='rgba(10,43,41,.85)';x.beginPath();x.moveTo(14,0);x.arcTo(c.width,0,c.width,68,14);x.arcTo(c.width,68,0,68,14);x.arcTo(0,68,0,0,14);x.arcTo(0,0,c.width,0,14);x.fill();x.fillStyle=ink;x.textBaseline='middle';x.fillText(text,18,36);
 m.material.map.dispose();m.material.map.needsUpdate=true;const h=big?9:7;m.scale.set(h*c.width/68,h,1);}
// the angle is a side-view measurement: show it only when the spine is seen more or less from the side
function draw(){cam.updateMatrixWorld();const e=cam.matrixWorld.elements;if(Math.abs(e[8])>.1)cutPlane.normal.x=e[8]>0?-1:1; // the midline cut takes away the half nearest the viewer
 const on=view.ang&&!na()&&Math.abs(e[8])>.5,right=e[2]>0;for(const m of [...lines,...tags])m.visible=on;for(const m of tags)m.center.set(right?0:1,.5);placeNames(e,on&&!right);ren.render(scene,cam);}

// a name beside every vertebra, on the side of the screen away from the angle labels
const names=[];
function placeNames(e,flip){const on=view.names&&!!shown&&Math.abs(e[9])<.8;names.forEach((m,i)=>{m.visible=on;if(!on)return;const v=L[i],p=S.mid(shown,i).p,k=S.size(i),t=v3(p).sub(cam.position),d=t.length();let q=(flip?1:-1)*(Math.abs(e[0])*(v.w/2+24*k)+Math.abs(e[2])*(v.d/2+42*k)+4);const h=Math.max(4,Math.min(5.5*d/510,v.h*.8)),c=m.userData.c;
 write(m,full(v.n),false,v.n===st.level?'#ffb999':sel&&sel.slice(0,-1)===v.n?'#7ff0e6':'#fff');const w=h*c.width/68,X=t.x*e[0]+t.y*e[1]+t.z*e[2],edge=-(t.x*e[8]+t.y*e[9]+t.z*e[10])*Math.tan(cam.fov*Math.PI/360)*cam.aspect*.97;q=flip?Math.min(q,edge-w-X):Math.max(q,w-edge-X); // stay inside the picture
 m.scale.set(w,h,1);m.center.set(flip?0:1,.5);m.position.set(p[0]+e[0]*q,p[1]+e[1]*q,p[2]+e[2]*q);});}
const shapes={}; // drawn once per level, then kept
function buildRange(){ // everything that depends on which levels are shown
 for(const m of [...bones,...ghosts,...discs,...ligs,...marks,cord])if(m)root.remove(m);for(const m of [...discs,...ligs,cord])if(m)m.geometry.dispose();for(const m of [...bones,...ghosts])if(m.userData.own)m.geometry.dispose();
 for(const m of names){root.remove(m);m.material.map.dispose();m.material.dispose();}for(const a of [bones,ghosts,discs,ligs,marks,generic,names])a.length=0;for(const id in screwObj){root.remove(screwObj[id].g);delete screwObj[id];}shown=null;anim=null;fracKey='';
 L.forEach((v,i)=>{if(!shapes[v.n]){const m=Anatomy.whole(i);S.solids[v.n]=m;shapes[v.n]=geoOf(m);}const g=shapes[v.n],b=new T.Mesh(g,M.bone);b.matrixAutoUpdate=false;b.userData.li=i;generic.push(g);bones.push(b);root.add(b);
  names.push(tag());const h=new T.Mesh(g,M.ghost);h.matrixAutoUpdate=false;h.visible=false;ghosts.push(h);root.add(h);
  if(i){const d=new T.Mesh(sleeve(DT.length,28),M.disc);discs[i]=d;root.add(d);const l=new T.Mesh(sleeve(5,10),M.lig);ligs[i]=l;root.add(l);}
  for(const s of 'LR'){const m=new T.Mesh(new T.TorusGeometry(4.2,.9,8,24),M.mark);m.userData.mark=v.n+s;m.userData.k=S.size(i);m.renderOrder=5;m.matrixAutoUpdate=false;marks.push(m);root.add(m);
   const hit=new T.Mesh(new T.SphereGeometry(7,8,6),new T.MeshBasicMaterial({visible:false}));hit.userData.mark=v.n+s;m.add(hit);}
 });
 cord=new T.Mesh(sleeve(L.length*3,18),M.cord);cord.frustumCulled=false;root.add(cord);softKey='';
}
// nerve roots ride with their own vertebra; each vertebral artery is one vessel, laid again through every vertebra so that it follows shifts and tilts without a break
const softG=new T.Group();let softKey='';M.art=mat(0xc8322b,{roughness:.45});M.nerve=mat(0xe8b93a,{roughness:.5});root.add(softG);
function placeSoft(B){const k=L.map(v=>v.n+(v.mesh?'c':'')).join()+!!st.high+!!ct;if(k!==softKey){softKey=k;softG.children.slice().forEach(m=>{m.geometry.dispose();softG.remove(m);});
  L.forEach((v,i)=>{const n=S.nroot(i);if(n)for(const sg of [1,-1]){const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(n.pts.map(p=>new T.Vector3(sg*p[0],p[1],p[2]))),14,n.r,10,false),M.nerve);m.matrixAutoUpdate=false;m.userData={li:i,w:'nr'};softG.add(m);}});
  for(const sg of [1,-1]){const m=new T.Mesh(new T.BufferGeometry(),M.art);m.userData={sg,w:'va'};softG.add(m);}}
 for(const m of softG.children){m.visible=view[m.userData.w]&&!bare();if(m.userData.w==='nr')m.matrix.copy(m4(S.mid(B,m.userData.li)));else{const c=arteryLine(B,m.userData.sg);m.geometry.dispose();m.geometry=c.length>1?new T.TubeGeometry(new T.CatmullRomCurve3(c),c.length*7,S.VA_R,12,false):new T.BufferGeometry();}}}
// the path of each vertebra, joined halfway between the end of one and the start of the next
function arteryLine(B,sg){const o=[];let end=null;L.forEach((v,i)=>{let q=S.artery(i,st.high);if(!q)return;if(q.length===2){const x=t=>V.add(V.mul(q[0],1-t),V.mul(q[1],t));q=[q[0],x(.28),x(.72),q[1]];}
  const w=q.map(p=>v3(at(S.mid(B,i),[sg*p[0],p[1],p[2]])));if(end)o.push(end.lerp(w[0],.5));else o.push(w[0]);o.push(...w.slice(1,-1));end=w[w.length-1];});if(end)o.push(end);return o;}
// the pelvis moves as one with the sacrum, and only shows with it
function placePelvis(B){const on=view.pelvis&&IX.S1===0;if(on&&!pelvis){const p=Anatomy.pelvis();pelvis=new T.Group();pelvis.matrixAutoUpdate=false;for(const m of p.bones)pelvis.add(new T.Mesh(geoOf(m),M.bone));for(const m of [p.disc,...p.joints])pelvis.add(new T.Mesh(geoOf(m),M.disc));root.add(pelvis);}
 if(pelvis){pelvis.visible=on;if(on)pelvis.matrix.copy(m4(S.mid(B,0)));
  // a broken sacrum can take a hip bone, its joint or the coccyx with it. Order: left hip, right hip, coccyx, symphysis, left joint, right joint
  const mo=na()&&st.level==='S1'?res.move:{};['hipL','hipR','coc','sym','hipL','hipR'].forEach((k,i)=>{const c=pelvis.children[i];if(i<2)c.material=na()&&st.level==='S1'?M.clear:M.bone;c.matrixAutoUpdate=false;c.matrix.copy(mo[k]?moveM(mo[k]):new T.Matrix4());});}}
function buildStatic(){
 root.add(talG);root.add(rods);root.add(crossG);root.add(cageG);root.add(exG);root.add(slab);
 // angle lines: thin dashes, so they are not mistaken for implants
 const dash=new T.CylinderGeometry(.32,.32,.036,6),dm=new T.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true,opacity:.9});
 lines=[0,1].map(()=>{const q=new T.Group();for(let n=0;n<17;n++){const m=new T.Mesh(dash,dm);m.position.y=(n+.3)/16.6-.5;m.renderOrder=9;q.add(m);}root.add(q);return q;});
 tags=[0,1,2].map(tag);
}
function dress(){ // give each level its CT surface, or the generic shape
 L.forEach((v,i)=>{for(const m of [bones[i],ghosts[i]])if(m.userData.own){m.geometry.dispose();m.userData.own=false;}
  bones[i].geometry=ghosts[i].geometry=generic[i];v.plates=v.mesh?[1,-1].map(q=>plate(v.rest||v.mesh.pos,v.mesh.idx,v,q)):null;v.faces=[1,-1].map(q=>face(v,q));if(v.mesh){const g=geoOf(v.mesh);bones[i].geometry=g;const h=v.rest?geoOf({pos:v.rest,idx:v.mesh.idx}):g;ghosts[i].geometry=h;bones[i].userData.own=true;ghosts[i].userData.own=true;}});fracKey='';}
function buildFracture(){const f=IX[st.level],own=L[f].mesh,k=st.level+(own?'ct':st.type+(opened()?'open':'')+(na()&&st.mv.bl?'both':''));if(k===fracKey)return;fracKey=k;
 frags.forEach(m=>{root.remove(m);m.geometry.dispose();});if(archMesh){root.remove(archMesh);archMesh.geometry.dispose();}
 if(own){archMesh=new T.Mesh(new T.BufferGeometry(),M.frac);root.add(archMesh);const rest=L[f].rest||own.pos,m=new T.Mesh(geoOf({pos:new Float32Array(rest),idx:own.idx}),M.frac);m.userData={rest:new Float32Array(rest),seed:[0,0,0],retro:false,soft:true};m.frustumCulled=false;root.add(m);frags=[m];return;}
 if(na()){archMesh=new T.Mesh(new T.BufferGeometry(),M.frac);root.add(archMesh);const t=TY(),list=t.cut?t.cut(L[f],st.mv.bl):[];
  frags=(list.length?Anatomy.split(f,list):[{id:'rest',...Anatomy.whole(f)}]).map(p=>{const m=new T.Mesh(geoOf(p),p.id==='rest'?M.frac:M.part);m.userData={id:p.id};m.matrixAutoUpdate=false;root.add(m);return m;});return;}
 archMesh=new T.Mesh(geoOf(Anatomy.archOnly(f,opened(),undefined,['B1'].includes(st.type))),M.frac);archMesh.matrixAutoUpdate=false;root.add(archMesh);
 frags=Anatomy.pieces(f,st.type,S.neck(f)?.75:1.25).map(p=>{const m=new T.Mesh(geoOf(p),M.frac);m.userData={rest:p.pos.slice(),seed:p.seed,retro:p.retro};m.frustumCulled=false;root.add(m);return m;});}

// screws: threaded shank and tulip head
function screwMesh(s,k,plain,hk='mono'){const g=new T.Group(),hd=new T.Group(),r=s.dia/2,pts=[],pt=S.pitchOf(s),n=Math.max(2,Math.floor(s.len/pt)),cr=y=>S.coreAt(s,y)/2;pts.push(new T.Vector2(0,s.len));for(let i=n;i>0;i--){const y=i*s.len/n-pt/2,t=Math.min(1,(s.len-y)/7+.35),c=cr(y);pts.push(new T.Vector2(c*t,y+pt*.42),new T.Vector2(r*t,y),new T.Vector2(c*t,y-pt*.19));}pts.push(new T.Vector2(Math.max(cr(0),r*.75),-5*k));hd.scale.setScalar(k);if(plain){const q=new T.Mesh(new T.SphereGeometry(r*1.75,16,10),M.ti);q.scale.y=.7;q.position.y=-1;g.add(q);}else g.add(hd);
 g.add(new T.Mesh(new T.LatheGeometry(pts,14),M.ti));
 const c=new T.Mesh(new T.CylinderGeometry(6,5,5,20),M.ti);c.position.y=-6;hd.add(c);
 for(const q of [-1,1]){const w=new T.Mesh(new T.BoxGeometry(3,11,9),M.ti);w.position.set(q*4.6,-11,0);hd.add(w);}
 if(!plain&&hk!=='mono'){const j=new T.Mesh(new T.SphereGeometry(4.6,18,12),M.ti);if(hk==='uni')j.scale.set(1,1,.55);j.position.y=-2.6;hd.add(j);} // the ball under a moving head
 const n2=new T.Mesh(new T.CylinderGeometry(3.4,3.4,3,6),M.ti);n2.position.y=-14.5;hd.add(n2);
 if(s.cem){const b=new T.Mesh(new T.SphereGeometry(7,14,10),mat(0xf4f4ef,{transparent:true,opacity:.75}));b.position.y=s.len-6;b.scale.set(1,1.3,1);g.add(b);}
 return g;}
const scKey=id=>JSON.stringify(st.screws[id])+rodless(id)+S.headOf(st,st.screws[id]);
function syncScrews(){for(const id in screwObj)if(!st.screws[id]||screwObj[id].k!==scKey(id)){root.remove(screwObj[id].g);delete screwObj[id];}
 for(const id in st.screws)if(!screwObj[id]){const s=st.screws[id],g=screwMesh(s,S.size(IX[id.slice(0,-1)]),rodless(id),S.headOf(st,s));g.matrixAutoUpdate=false;g.traverse(o=>o.userData.screw=id);screwObj[id]={g,k:scKey(id)};root.add(g);}}
// a screw that needs no rod: every screw on its side crosses a joint, or it closes a break on its own
function rodless(id){return !S.rodded(st,id.slice(-1))||Object.keys(st.screws).filter(k=>k.slice(-1)===id.slice(-1)).length<2&&!(st.ex||[]).length;}
const headAt=(B,id)=>{const li=IX[id.slice(0,-1)],side=id.slice(-1),g=S.screwGeom(li,side,st.screws[id]),b=S.mid(B,li);return at(b,V.add(g.head,V.mul(g.dir,-4*S.size(li))));};
const heat=u=>{const c=new T.Color(),a=[[0,0x9fb0bb],[.5,0xb9c36a],[.8,0xf0a52b],[1.05,0xe4502e]];u=Math.min(1.05,u);for(let i=1;i<a.length;i++)if(u<=a[i][0]){return c.setHex(a[i-1][1]).lerp(new T.Color(a[i][1]),(u-a[i-1][0])/(a[i][0]-a[i-1][0]));}return c.setHex(a[3][1]);};

// corpectomy cage: a ribbed titanium cylinder between the two neighbouring endplates, in place of the broken body and its discs
const caged=()=>!na()&&st.support==='cage'&&view.stage!=='pre',opened=()=>!na()&&st.lami&&view.stage!=='pre';
M.peek=mat(0xd9c9a3,{roughness:.5});M.peek.color.convertSRGBToLinear();const exG=new T.Group();
M.glass=mat(0xe58a63,{transparent:true,opacity:.25,depthWrite:false});M.glass.color.convertSRGBToLinear();
// see-through bone, for a skull or hip bones that would hide the break
M.clear=mat(0xe9e4d6,{transparent:true,opacity:.22,depthWrite:false});M.clear.color.convertSRGBToLinear();
// special implants, the disc cage and the front plate
function placeFront(B){exG.children.slice().forEach(o=>{o.traverse(c=>c.geometry&&c.geometry.dispose());exG.remove(o);});if(view.stage==='pre')return;
 const F=res.front,bar=(a,b,r)=>{const m=new T.Mesh(new T.TubeGeometry(new T.LineCurve3(a,b),2,r,10,false),M.ti);exG.add(m);return m;};
 const along=(m,o,d)=>{m.position.copy(o);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());exG.add(m);};
 if(F&&F.kind==='disc'){const u=L[F.joint],l=L[F.joint-1],top=S.mid(B,F.joint),fr=F.joint-1===IX[st.level]&&!na()?B.find(b=>b.kind==='frag'):null,low=S.mid(B,F.joint-1),a=v3(fr?at(fr,[0,-.6,0]):at(low,[0,l.h/2-.6,0])),b=v3(at(top,[0,.6-u.h/2,0])),H=Math.max(2.5,a.distanceTo(b)),k=.36,x=new T.Mesh(new T.CylinderGeometry(1,1,H,28),M.peek);
  x.position.copy(a).add(b).multiplyScalar(.5);x.quaternion.copy(quat(top.R));x.scale.set(u.w*k,1,u.d*k);exG.add(x);
  for(const s of [-1,1]){const y=new T.Mesh(new T.BoxGeometry(1,H*1.04,1),M.ti);y.position.copy(x.position).add(new T.Vector3(...V.mv(top.R,[s*u.w*.2,0,u.d*.2])));y.quaternion.copy(x.quaternion);exG.add(y);}}
 if(F&&F.plate){const E=[F.lo,F.hi].map(li=>{const q=S.plateEnd(li,F.style),b=S.mid(B,li);return {q,b,p:v3(at(b,q.p)),ax:new T.Vector3(...V.mv(b.R,q.ax)),ex:new T.Vector3(...V.mv(b.R,q.ex))};}),up=E[1].p.clone().sub(E[0].p),n=up.length(),q=E[0].q,y=up.clone().normalize(),x=E[0].ex.clone().addScaledVector(y,-E[0].ex.dot(y)).normalize(),z=new T.Vector3().crossVectors(x,y);
  const w=q.b/2,c=Math.min(3,w*.4),h=n/2+(F.style==='front'?5:8),sh=new T.Shape();sh.moveTo(-w+c,-h);sh.lineTo(w-c,-h);sh.quadraticCurveTo(w,-h,w,-h+c);sh.lineTo(w,h-c);sh.quadraticCurveTo(w,h,w-c,h);sh.lineTo(-w+c,h);sh.quadraticCurveTo(-w,h,-w,h-c);sh.lineTo(-w,-h+c);sh.quadraticCurveTo(-w,-h,-w+c,-h);
  if(n>24){const g=new T.Path();const gw=w*.45,gh=n/2-6;g.moveTo(-gw,-gh);g.lineTo(-gw,gh);g.lineTo(gw,gh);g.lineTo(gw,-gh);g.closePath();sh.holes.push(g);} // window over the graft
  const m=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:q.t,bevelEnabled:false,curveSegments:6}),M.ti);m.position.copy(E[0].p).add(E[1].p).multiplyScalar(.5);m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));exG.add(m);
  for(const e of E)for(const s of [-1,1])along(screwMesh({dia:e.q.dia,len:e.q.len},1,true),e.p.clone().addScaledVector(e.ex,s*e.q.e).addScaledVector(e.ax,-q.t*.6),e.ax.clone().addScaledVector(e.ex,-s*.1));}
 for(const e of res.extras||[]){const b=S.mid(B,IX[st.level]),R=d=>new T.Vector3(...V.mv(b.R,d));along(screwMesh({dia:e.dia,len:e.len},e.rod?1:.6,!e.rod),v3(at(b,e.entry)),R(e.dir));}
 if((st.ex||[]).includes('c1bar')&&st.screws.C1L&&st.screws.C1R){const a=v3(headAt(B,'C1L')),b=v3(headAt(B,'C1R')),c=S.mid(B,IX.C1),m=v3(at(c,[0,0,-35]));exG.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([a,m,b]),24,1.75,10,false),M.ti));}}
function placeCage(B,f){placeFront(B);cageG.children.slice().forEach(c=>{c.geometry.dispose();cageG.remove(c);});if(!caged())return;
 const lo=L[f-1],up=L[f+1],v=L[f],m=S.mid(B,f),a=v3(lo?at(S.mid(B,f-1),[0,lo.h/2-1,0]):at(m,[0,-v.h/2,0])),b=v3(up?at(S.mid(B,f+1),[0,1-up.h/2,0]):at(m,[0,v.h/2,0])),H=a.distanceTo(b),r=Math.min(v.w,v.d)*.3,p=[[0,0],[r*1.12,0],[r*1.12,2.5]],n=Math.max(2,Math.round((H-5)/3.2));
 for(let i=0;i<n;i++){const y=2.5+(H-5)*i/n,d=(H-5)/n;p.push([r*.82,y+d*.1],[r*.82,y+d*.4],[r,y+d*.55],[r,y+d*.9]);}p.push([r*1.12,H-2.5],[r*1.12,H],[0,H]);
 const c=new T.Mesh(new T.LatheGeometry(p.map(q=>new T.Vector2(q[0],q[1])),28),M.ti);c.position.copy(a);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());cageG.add(c);}

// a movement given in the frame of the broken vertebra, as a matrix
const moveM=m=>{const R=S.turnOf(m),p=S.shift(m,[0,0,0]);return m4({R,p});};
function placePieces(){const H=m4(res.home),mo=res.move;for(const m of frags)m.matrix.copy(H).multiply(moveM(mo[m.userData.id]||mo.self));
 // the transverse ligament, behind the peg: whole, torn through, or pulled off with a piece of bone
 talG.children.slice().forEach(c=>{c.geometry.dispose();talG.remove(c);});const w=TY().tal;if(!w||!view.lig)return;
 const own=id=>mo[id]||mo.self,e=(m,p)=>v3(at(res.home,S.shift(m,p))),a=w==='chip'?e(own('chip'),[12,-1,-1]):e(own('L'),[12.6,-1,-1]),b=e(own('rest'),[-12.6,-1,-1]),peg=v3(at(res.home,[0,-1,-4.6])),tube=(q,m)=>talG.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(q),20,1.5,8,false),m));
 if(w!=='torn'){const c=a.clone().add(b).multiplyScalar(.5);c.z=peg.z;tube([a,c,b],M.lig);}else for(const q of [a,b]){const c=q.clone().lerp(peg,.45),t=q.clone().lerp(peg,.62);c.z-=1.5;t.z-=4;tube([q,c,t],M.torn);}}

// ---------- the rod goes behind the bone at levels without a screw. Drawing only: the calculation keeps a straight rod between heads ----------
const ROD_GAP=.8,backs=new WeakMap();
// how far back (z) the centre of a rod must lie to clear this bone, on a 1 mm grid of x and y
function backOf(geo,R){let c=backs.get(geo);if(c&&c.R===R)return c;const a=geo.attributes.position,ix=geo.index,m=new Map(),put=(x,y,z)=>{for(let i=Math.ceil(x-R);i<=x+R;i++)for(let j=Math.ceil(y-R);j<=y+R;j++){const d=R*R-(x-i)**2-(y-j)**2;if(d<0)continue;const k=i*1000+j,w=z-Math.sqrt(d),o=m.get(k);if(o===undefined||w<o)m.set(k,w);}};
 if(a){const n=ix?ix.count:a.count,g=i=>{const k=ix?ix.getX(i):i;return [a.getX(k),a.getY(k),a.getZ(k)];};for(let i=0;i<n;i+=3){const p=[g(i),g(i+1),g(i+2)];for(const q of p)put(...q);put(...[0,1,2].map(k=>(p[0][k]+p[1][k]+p[2][k])/3));}}
 c={R,m};backs.set(geo,c);return c;}
// how much further back a point of the rod has to go at level li, 0 when it is clear
function rodPush(li,p,R){let w=0;for(const m of li===IX[st.level]?[archMesh,...(na()||L[li].mesh?frags:[])]:[bones[li]]){if(!m)continue;const q=p.clone().applyMatrix4(new T.Matrix4().copy(m.matrix).invert()),z=backOf(m.geometry,R).m.get(Math.round(q.x)*1000+Math.round(q.y));if(z!==undefined)w=Math.max(w,q.z-z);}return w;}
// H: heads from bottom to top as {p, li, k}. Returns the same with extra points where the rod has to pass behind bone: it lies like a taut string over the bones between two heads
function rodPath(B,H){const R=st.rodD/2+ROD_GAP,top=L.length-1,line=(Q,a,b)=>new T.CatmullRomCurve3([a,...Q.map(q=>q.p),b],false,'centripetal'),behind=(l,p,w)=>p.clone().add(v3(V.mv(S.mid(B,l).R,[0,0,-w])));
 // the free end past the last head, moved back if it would meet the next bone
 const e=(h,g,l)=>{const d=h.p.clone().sub(g.p).normalize().multiplyScalar(9);let p=h.p.clone().add(d);if(l<0||l>top)return p;for(let n=0;n<3;n++){let w=0;for(const x of [.5,.75,1])w=Math.max(w,rodPush(l,h.p.clone().lerp(p,x),R)/x);if(w<.1)break;p=behind(l,p,w);}return p;};
 const a=e(H[0],H[1],H[0].li<0?-1:H[0].li-1),b=e(H[H.length-1],H[H.length-2],H[H.length-1].li+1),base=line(H,a,b),N=H.length+1,Q=[H[0]];
 for(let i=1;i<H.length;i++){const h=H[i],g=H[i-1],n=Math.max(4,Math.round(g.p.distanceTo(h.p)/4)),lv=[];for(let l=g.li+1;l<h.li;l++)lv.push(l);
  if(lv.length){const p0=[],need=[],own=[];for(let j=0;j<=n;j++){const p=base.getPoint((i+j/n)/N);p0.push(p);need.push(0);own.push(lv.reduce((m,l)=>Math.abs(S.mid(B,l).p[1]-p.y)<Math.abs(S.mid(B,m).p[1]-p.y)?l:m));}
   let d=need.slice();const push=p=>Math.max(...lv.map(l=>rodPush(l,p,R)));
   for(let r=0;r<4;r++){let more=0;for(let j=1;j<n;j++){let w=0;for(const x of [-.33,0,.33]){const k=x<0?j-1:j+1,p=behind(own[j],p0[j],d[j]).lerp(behind(own[k],p0[k],d[k]),Math.abs(x));w=Math.max(w,push(p));}if(w>.1){need[j]=d[j]+w;more=1;}}
    if(!more)break;d=need.slice();for(let s=0;s<60;s++)for(let j=1;j<n;j++)d[j]=Math.max(need[j],(d[j-1]+d[j+1])/2);}
   if(d.some(x=>x>0))for(let j=1;j<n;j++)Q.push({p:behind(own[j],p0[j],d[j]),k:g.k});}
  Q.push(h);}
 return {Q,cv:line(Q,a,b)};}

// ---------- place everything for one set of body positions ----------
let shown=null;
function pose(B,opt){shown=B;const f=IX[st.level], implants=opt.implants, frag=B.find(b=>b.kind==='frag'), main=S.mid(B,f), inj=opt.injury;
 L.forEach((v,i)=>{const b=S.mid(B,i);bones[i].visible=i!==f;bones[i].matrix.copy(m4(b));ghosts[i].visible=view.ghost;ghosts[i].matrix.copy(m4(S.mid(res.intact,i)));
  for(let q=0;q<2;q++){const id=v.n+'LR'[q],m=marks[i*2+q],g=S.screwGeom(i,'LR'[q],S.defaultScrew(i,'LR'[q])),has=!!st.screws[id];m.visible=!has||!implants;
   const z=v3(V.mv(b.R,g.dir)),qn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),z);m.matrix.compose(v3(at(b,V.add(g.entry,V.mul(g.dir,-3)))),qn,new T.Vector3(1,1,1).multiplyScalar(m.userData.k));}
 });
 // fractured vertebra
 buildFracture();if(na())placePieces();else{archMesh.matrix.copy(m4(main));talG.children.slice().forEach(c=>{c.geometry.dispose();talG.remove(c);});}const h=L[f].h,spread=[0,.5,2.4,4.6][st.frac.app]*(opt.reduced?.55:1)*(S.neck(f)?.55:1),canal=opt.canal/100*(S.neck(f)?14:16.5);
 if(!na())for(const m of frags){const a=m.geometry.attributes.position.array,r=m.userData.rest,sd=m.userData.seed,n=Math.hypot(sd[0],sd[2])||1,k=frags.length<2||Math.hypot(sd[0],sd[2])<.12?0:spread*(m.userData.retro?.15:1),ox=sd[0]/n*k,oz=sd[2]/n*k-(m.userData.retro?canal:0);
  const Rm=main.R,pm=main.p,Rf=frag.R,pf=frag.p;
  for(let i=0;i<r.length;i+=3){const x=r[i]+ox,y=r[i+1],z=r[i+2]+oz,u=Math.max(0,Math.min(1,(y+h/2)/h)),t=m.userData.soft?u*Measure.fade(z,L[f].d):u*u*(3-2*u),yf=y-h/2,s=1-t;
   a[i]=s*(Rm[0]*x+Rm[1]*y+Rm[2]*z+pm[0])+t*(Rf[0]*x+Rf[1]*yf+Rf[2]*z+pf[0]);
   a[i+1]=s*(Rm[3]*x+Rm[4]*y+Rm[5]*z+pm[1])+t*(Rf[3]*x+Rf[4]*yf+Rf[5]*z+pf[1]);
   a[i+2]=s*(Rm[6]*x+Rm[7]*y+Rm[8]*z+pm[2])+t*(Rf[6]*x+Rf[7]*yf+Rf[8]*z+pf[2]);}
  m.geometry.attributes.position.needsUpdate=true;m.geometry.computeVertexNormals();}
 placePelvis(B);
 // discs and posterior ligaments
 // a point of the fractured vertebra, given where it was before the collapse
 const sunk=(x,y,z)=>{const u=Math.max(0,Math.min(1,(y+h/2)/h)),t=u*Measure.fade(z,L[f].d);return V.add(V.mul(at(main,[x,y,z]),1-t),V.mul(at(frag,[x,y-h/2,z]),t));};
 for(let i=1;i<L.length;i++){const a=L[i-1],c=L[i],up=S.mid(B,i),lo=S.mid(B,i-1),p=discs[i].geometry.attributes.position.array,fa=a.faces?a.faces[0]:face(a,1),fc=c.faces?c.faces[1]:face(c,-1);
  const low=(x,y,z)=>i-1!==f?at(lo,[x,y,z]):a.plates?sunk(x,y,z):at(frag,[x,y-h/2,z]),high=(x,y,z)=>i===f&&c.plates?sunk(x,y,z):at(up,[x,y,z]);
  for(let q=0;q<28;q++){const w=q/28*Math.PI*2,cx=Math.cos(w),cz=Math.sin(w),ya=fa[q],yc=fc[q];
   for(let j=0;j<DT.length;j++){const t=DT[j],e=DS[j],k=NQ.indexOf(e),A=low(cx*e*ya.r*a.w/2,ya.y[k],cz*e*ya.r*a.d/2),C=high(cx*e*yc.r*c.w/2,yc.y[k],cz*e*yc.r*c.d/2),m=3*(j*28+q);for(let n=0;n<3;n++)p[m+n]=A[n]*(1-t)+C[n]*t;}}
  discs[i].visible=!c.joint;discs[i].geometry.attributes.position.needsUpdate=true;discs[i].geometry.computeVertexNormals();discs[i].geometry.computeBoundingSphere();
  const s1=L[i-1].sp?[L[i-1].sp,L[i-1].sp]:Anatomy.spine(i-1),s2=L[i].sp?[L[i].sp,L[i].sp]:Anatomy.spine(i),torn=i-1===f&&st.frac.plc===2&&inj,sus=i-1===f&&st.frac.plc===1&&inj,midp=s=>V.mul(V.add(s[0],s[1]),.5),P=at(S.mid(B,i-1),midp(s1)),Q=at(up,midp(s2));
  ligs[i].visible=view.lig&&!(opened()&&!L[f].mesh&&(i===f||i-1===f));ligs[i].material=torn||sus?M.torn:M.lig;
  const I=[1,0,0,0,1,0,0,0,1];setSleeve(ligs[i].geometry,[0,.25,.5,.75,1].map((t,j)=>({b:{p:V.add(V.mul(P,1-t),V.mul(Q,t)),R:I},c:[0,0,0],rx:torn&&j===2?.01:1.3,rz:torn&&j===2?.01:L[i].reg==='c'?3:5})),10);}
 // thecal sac
 // at the fracture the rings share out the height that is left behind the body, so the sac does not fold on itself
 const back=V.sub(at(frag,[0,0,-L[f].d/2]),main.p),left=Math.max(.3,Math.min(1.1,(V.dot(back,[main.R[1],main.R[4],main.R[7]])+h/2)/h));
 let rings=[];L.forEach((v,i)=>{const b=S.mid(B,i),z=-v.d/2-(v.gap?Math.min(11,v.gap/2):v.cz||(v.reg==='c'?8:8.5));for(const y of [-.4,0,.42]){const e=i===f?(y>0?canal:canal*.45):0,yy=i===f?-h/2+(y+.5)*h*left:y*v.h;rings.push({b:{p:at(b,[0,yy,z-e*.5]),R:b.R},c:[0,0,0],rx:6.4+(e?1.2:0),rz:Math.max(.9,5.6-Math.max(0,e-3.5)*.5)});}});
 for(let n=0;n<4;n++)rings=rings.map((q,i)=>i&&i<rings.length-1?{...q,b:{R:q.b.R,p:V.add(V.mul(q.b.p,.5),V.mul(V.add(rings[i-1].b.p,rings[i+1].b.p),.25))}}:q);
 setSleeve(cord.geometry,rings,18);cord.visible=view.cord;placeSoft(B);
 // implants
 for(const id in screwObj){const li=IX[id.slice(0,-1)],g=S.screwGeom(li,id.slice(-1),st.screws[id]),b=S.mid(B,li),y=v3(V.mv(b.R,g.dir)),o=screwObj[id].g;o.visible=implants;
  const up=v3(V.mv(b.R,[0,1,0])),x=new T.Vector3().crossVectors(y,up).normalize(),z=new T.Vector3().crossVectors(x,y);o.matrix.makeBasis(x,y,z).setPosition(v3(at(b,g.entry)));
  // the shaft shows bending stress; the head does too, unless the screw is selected
  const q=view.heat&&implants&&!na()?res.screws.find(x=>x.id===id):null,mt=q?heatMats[Math.round(Math.min(1.05,q.useBend)*20)]:M.ti;
  o.traverse(c=>{if(c.isMesh&&!c.material.transparent)c.material=id===sel&&(!q||c.parent!==o)?M.sel:mt;});}
 $('key').hidden=!(view.heat&&implants&&!na()&&res.screws.length);$('keysel').hidden=!sel;
 rods.children.slice().forEach(c=>{c.geometry.dispose();rods.remove(c);});crossG.children.slice().forEach(c=>{c.geometry.dispose();crossG.remove(c);});
 if(implants){const heads={};for(const side of 'LR'){let ids=L.map(v=>v.n+side).filter(id=>st.screws[id]);heads[side]=ids;if(!S.rodded(st,side))continue;const add=(res.extras||[]).filter(e=>e.rod&&e.side===side);if(ids.length+add.length<2)continue;
   const P=[...add.map(e=>v3(at(S.mid(B,IX[st.level]),V.add(e.entry,V.mul(e.dir,-11))))),...ids.map(id=>v3(headAt(B,id)))];ids=[...add.map(()=>'pelvis'),...ids];const {Q,cv}=rodPath(B,P.map((p,k)=>({p,k,li:ids[k]==='pelvis'?-1:IX[ids[k].slice(0,-1)]}))),N=Q.length+1;
   for(let i=0;i<N;i++){const sg=[];for(let j=0;j<=8;j++)sg.push(cv.getPoint((i+j/8)/N));const seg=i>0&&i<N-1?res.rodSeg.find(r=>r.side===side&&r.lo===IX[ids[Q[i-1].k].slice(0,-1)]):null;
    const mt=heatMats[Math.round((view.heat&&seg?Math.min(1.05,seg.use):0)*20)];rods.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(sg),8,st.rodD/2,10,false),mt));
    for(const q of i===0?[sg[0]]:i===N-1?[sg[8]]:[]){const m=new T.Mesh(new T.SphereGeometry(st.rodD/2,10,8),mt);m.position.copy(q);rods.add(m);}}}
  if(st.cross){const both=L.map(v=>v.n).filter(n=>st.screws[n+'L']&&st.screws[n+'R']).map(n=>IX[n]),pk=[both.filter(l=>l<f).pop(),both.filter(l=>l>f)[0]];
   for(const l of pk)if(l!==undefined){const a=v3(headAt(B,L[l].n+'L')),b=v3(headAt(B,L[l].n+'R')),d=new T.Vector3(...V.mv(S.mid(B,l).R,[0,9,-2]));crossG.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(a.add(d),b.add(d)),2,2.4,8,false),M.ti));}}}
 // Cobb lines
 const a=S.mid(B,Math.min(L.length-1,f+1)),b=S.mid(B,Math.max(0,f-1)),la=a.li,lb=b.li;
 const ends=[];[[a,L[la].h/2,L[la].d/2],[b,-L[lb].h/2,L[lb].d/2]].forEach((c,i)=>{const p=v3(at(c[0],[0,c[1],-c[2]-4])),e=v3(at(c[0],[0,c[1],c[2]+20])),m=lines[i];m.position.copy(p).add(e).multiplyScalar(.5);m.scale.set(1,p.distanceTo(e),1);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),e.clone().sub(p).normalize());ends.push(e);tags[i].position.copy(e).add(new T.Vector3(0,0,2));});
 write(tags[0],'Top of '+L[la].n);write(tags[1],'Bottom of '+L[lb].n);write(tags[2],g(S.cobb(B,la,lb)),true);tags[2].position.copy(ends[0]).add(ends[1]).multiplyScalar(.5).add(new T.Vector3(0,0,14));
 M.frac.color.copy(inj?FRC:BONE);placeSlab();
 placeCage(B,f);const off=bare(),out=caged(),scan=!!L[f].mesh;archMesh.visible=!off;for(const m of frags){m.visible=!off&&(scan||!out);if(!na())m.material=scan&&out?M.glass:M.frac;}talG.visible=!off;if(st.top==='C0'&&!L[L.length-1].mesh)bones[L.length-1].material=na()&&(st.level==='C1'||st.level==='C2')?M.clear:M.bone;if(out)for(const i of [f,f+1])if(discs[i])discs[i].visible=false;if(implants&&res.front&&res.front.kind==='disc'&&discs[res.front.joint])discs[res.front.joint].visible=false;
 if(off)for(const m of [...bones,...ghosts,...discs,...ligs,...marks,cord,pelvis])if(m)m.visible=false;
}
// only the screws and rods are drawn. There is nothing to show before surgery, or without screws
const metal=()=>Object.keys(st.screws).length>0||(st.ex||[]).length>0||!!(res&&res.front);
const bare=()=>view.hw&&view.stage!=='pre'&&metal();
const heatMats=[...Array(22)].map((_,i)=>new T.MeshStandardMaterial({color:heat(i/20).convertSRGBToLinear(),metalness:.45,roughness:.35}));
function looks(){const o=view.bone/100;for(const m of [M.bone,M.frac,M.part]){m.transparent=o<1;m.opacity=o;m.depthWrite=o>.6;}for(const m of [M.bone,M.frac,M.part,M.glass,M.clear,M.disc,M.cord,M.art,M.nerve,M.lig,M.torn]){m.clippingPlanes=view.cut?[cutPlane]:[];m.needsUpdate=true;}}

// ---------- stage changes and animation ----------
const quat=R=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().set(R[0],R[1],R[2],0,R[3],R[4],R[5],0,R[6],R[7],R[8],0,0,0,0,1));
function mix(A,B,t){return A.map((a,i)=>{const b=B[i],q=quat(a.R).slerp(quat(b.R),t),e=new T.Matrix4().makeRotationFromQuaternion(q).elements;return {...b,p:V.add(V.mul(a.p,1-t),V.mul(b.p,t)),R:[e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]]};});}
const calm=matchMedia('(prefers-reduced-motion: reduce)'); let anim=null, dirty=true, t0=0;
const target=()=>({pre:res.pre,red:res.red,load:res.loaded,bend:res.red}[view.stage]);
const opts=()=>({implants:view.stage!=='pre',injury:true,reduced:view.stage!=='pre',canal:view.stage==='pre'?res.canal.pre:res.canal.red});
function go(smooth){const to=target();if(smooth&&shown&&!calm.matches){anim={from:shown,to,t:performance.now()};}else{anim=null;pose(to,opts());}t0=performance.now();dirty=true;}
function frame(now){requestAnimationFrame(frame);if(!res||document.hidden)return;
 if(anim){const t=Math.min(1,(now-anim.t)/600),e=t*t*(3-2*t);pose(mix(anim.from,anim.to,e),opts());if(t===1){anim=null;t0=now;}dirty=true;}
 else if(view.stage==='bend'){const k=calm.matches?1:Math.sin((now-t0)/900);pose(res.bend(k),opts());$('bendnote').textContent=k>=0?'Flexion':'Extension';dirty=true;}
 if(ctl.update())dirty=true;if(dirty){draw();dirty=false;}}
function size(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();dirty=true;if(shown)draw();} // draw at once: resizing clears the canvas
const ro=new ResizeObserver(size);ro.observe(host);ctl.addEventListener('change',()=>dirty=true);
const DIR={post:[0,0,-1],lat:[1,0,0],front:[0,0,1],obl:[-.75,.25,-.75],top:[0,1,-.01]};
// all = fit every level shown; otherwise close in on the fracture, unless the region is short enough to show whole
function camera(k,all){const f=S.mid(res.intact,IX[st.level]).p,d=DIR[k],n=Math.hypot(...d),a=res.intact[0].p,b=V.add(res.intact[res.intact.length-1].p,[0,st.top==='C0'?45:0,0]),span=Math.abs(b[1]-a[1])+45,fit=all||span*2.5<510,hips=fit&&view.pelvis&&IX.S1===0;
 let dist=510*(cam.aspect<.9?1.22:1),c=[0,f[1]-4,f[2]-10];
 if(fit){const low=a[1]-(hips?170:22),high=b[1]+(hips&&L.length<4?60:22),tall=high-low;dist=Math.max(230,tall*2.35+(hips?90:0),(hips?300:130)*2.2/cam.aspect);c=[0,(low+high)/2,(a[2]+b[2])/2-12+(hips&&L.length<6?15:0)];}
 if(k==='top'){c=[0,b[1]-10,(a[2]+b[2])/2-10];dist=430/Math.min(1,cam.aspect);} // looking down from above the highest level, with the front at the top of the screen
 ctl.target.set(...c);cam.position.set(c[0]+d[0]/n*dist,c[1]+d[1]/n*dist,c[2]+d[2]/n*dist);ctl.update();dirty=true;}
$('camAll').onclick=()=>camera(lastCam,true);
// slide the fracture back to the middle: camera and target move together, so angle and zoom stay as they are
$('camMid').onclick=()=>{const d=v3(S.mid(shown,IX[st.level]).p).add(new T.Vector3(0,-4,-10)).sub(ctl.target);ctl.target.add(d);cam.position.add(d);ctl.update();dirty=true;};
// close in on one vertebra without turning the view
function focusOn(n){const li=IX[n],k=S.size(li),p=v3(S.mid(shown,li).p).add(new T.Vector3(0,0,-12*k)),d=cam.position.clone().sub(ctl.target).normalize();ctl.target.copy(p);cam.position.copy(p).addScaledVector(d,Math.max(140,290*k)/Math.min(1,cam.aspect));ctl.update();dirty=true;}

// click a ring to place a screw, a screw to select it
let down=null;const ray=new T.Raycaster();
canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
 const imp=view.stage!=='pre',obj=[...marks.filter(m=>m.visible),...(imp?Object.values(screwObj).map(o=>o.g):[])];const hit=ray.intersectObjects(obj,true)[0];if(!hit)return;
 if(hit.object.userData.screw){pick(hit.object.userData.screw);}else{const id=hit.object.userData.mark;if(!st.screws[id])toggle(id);else pick(id);if(!imp)setStage('red');}});
const toggle=id=>change(()=>{if(st.screws[id]){delete st.screws[id];if(sel===id)sel=null;}else{st.screws[id]=S.defaultScrew(IX[id.slice(0,-1)],id.slice(-1));sel=id;}});
function pick(id){sel=id;if(view.stage==='pre')view.stage='red';ui();pose(shown,opts());dirty=true;}

// ---------- controls ----------
const FR=[['ant','Front height loss',0,80,1,'%'],['post','Back wall height loss',0,60,1,'%'],['com','Comminution of the body',0,95,5,'%'],['canal','Canal narrowing',0,90,1,'%'],['ky','Extra joint angulation',-15,25,1,'°'],['tap','Forward slip',-10,20,1,' mm'],['tlat','Sideways slip',-15,15,1,' mm']];
const FX=[['posture','Prone positioning recovers',0,60,5,'%'],['plan','Planned rod correction',-15,30,1,'°'],['side','Sideways correction, left +',-25,25,1,'°'],['distract','Distraction',0,10,1,' mm']];
const PT=[['bmd','Bone density',.35,1.3,.05,' g/cm²'],['weight','Body weight',40,140,5,' kg']];
const SC=[['len','Length',6,80,1,' mm'],['dia','Outer diameter',3.5,8.5,.5,' mm'],['core','Inner (core) diameter',1.8,7.2,.1,' mm'],['pitch','Thread spacing (pitch)',1,5,.1,' mm'],['dm','Aim, medial +',-60,60,1,'°'],['ds','Aim, cranial +',-60,60,1,'°'],['ex','Entry, outwards +',-20,20,.5,' mm'],['ey','Entry, upwards +',-20,20,.5,' mm'],['ez','Entry, deeper +',-20,20,.5,' mm']];
const slid=(p,a)=>a.map(([k,n,lo,hi,s,u])=>`<label class="sl"><span>${n}</span><output id="${p}-${k}-v"></output><input type="range" id="${p}-${k}" min="${lo}" max="${hi}" step="${s}"></label>`).join('');
$('frS').innerHTML=slid('fr',FR);$('fxS').innerHTML=slid('fx',FX);$('ptS').innerHTML=slid('pt',PT);$('scS').innerHTML=slid('sc',SC);
const bind=(p,a,get)=>a.forEach(([k])=>$(p+'-'+k).addEventListener('input',e=>change(()=>{const o=get();if(o)o[k]=+e.target.value;},p+k)));
bind('fr',FR,()=>st.frac);bind('fx',FX,()=>st);bind('pt',PT,()=>st);bind('sc',SC,()=>st.screws[sel]);
const sync=(p,a,o)=>a.forEach(([k,,,,s,u])=>{const x=o[k]??0;$(p+'-'+k).value=x;$(p+'-'+k+'-v').textContent=(s<.1?x.toFixed(2):Math.round(x*10)/10)+u;});
const opt=(id,o)=>$(id).innerHTML=o.map(([v,n])=>`<option value="${v}">${esc(n)}</option>`).join('');
opt('app',[[1,'Minimal'],[2,'Spread, under half the body'],[3,'Wide, over half the body']]);opt('plc',[[0,'Intact'],[1,'Suspected injury'],[2,'Torn']]);
opt('scHead',[['','As set for all screws'],...Object.entries(S.HEADS)]);opt('scShape',[['cyl','Cylindrical'],['con','Tapered, thicker at the head']]);
opt('neuro',Object.entries(S.NEURO).map(([k,v])=>[k,v[0]]));opt('rod',Object.entries(S.ROD).map(([k,v])=>[k,v.name]));opt('rodD',[3.5,4,4.75,5.5,6,6.35].map(x=>[x,x+' mm']));opt('head',Object.entries(S.HEADS));opt('support',[['none','None'],['cement','Cement augmentation of the body'],['disc','Disc cage: removes the torn disc'],['cage','Body cage: removes the broken body']]);opt('load',Object.entries(S.LOADS).map(([k,v])=>[k,v.name]));
// the types offered at a level, sorted into those the studio calculates and those it only draws
const code=k=>S.typeOf(k).code||k;let tySeen='';
const kinds=n=>S.typesAt(n).filter(k=>!ct||!S.typeOf(k).na);
function typeList(){const ks=kinds(st.level),key=ks.join();if(tySeen===key)return;tySeen=key;const gs=[];for(const k of ks){const t=S.typeOf(k),g=t.na?t.group==='Drawn only'?'Drawn only, not calculated':t.group:'Calculated';let o=gs.find(x=>x[0]===g);if(!o)gs.push(o=[g,[]]);o[1].push(k);}
 $('type').innerHTML=gs.map(([g,a])=>`<optgroup label="${esc(g)}">${a.map(k=>`<option value="${k}">${esc(code(k)+'  '+S.typeOf(k).name)}</option>`).join('')}</optgroup>`).join('');}
function setType(k){st.type=k;st.ex=[];if(S.typeOf(k).na&&st.support!=='disc'||k==='B1'&&st.support==='disc'){st.support='none';st.plate=false;}st.frac=S.pick(S.typeOf(k));if(na()){st.mv=S.startMove(k);if(view.stage!=='pre')view.stage='red';}else{delete st.mv;st.plan=S.TYPES[k].plan;}}
const retype=()=>{const k=S.firstType(st.level,st.type);if(k!==st.type)setType(k);else if(na()&&!st.mv)st.mv=S.startMove(k);};
for(const k of ['d','a'])$('mv-'+k).addEventListener('input',e=>change(()=>{if(st.mv)st.mv[k]=+e.target.value;},'mv'+k));
const on=(id,fn)=>$(id).addEventListener('change',e=>change(()=>fn(e.target.type==='checkbox'?e.target.checked:e.target.value)));
const reach=()=>({up:res.up,down:res.down,index:res.index});
on('level',v=>{const r=reach(),of=IX[st.level],ot=L.length-1-of;if(r.up===ot&&r.up<2)r.up=2;if(r.down===of&&r.down<2)r.down=2;retune(st.level,v);st.level=v;retype();if(ct){refit(v);measured();}st.screws=res.any?S.construct(v,r.up,r.down,r.index):{};sel=null;setTimeout(()=>camera(lastCam));});
on('type',v=>{setType(v);if(ct)measured();});on('mvB',v=>{if(st.mv)st.mv.bl=v;});
on('app',v=>st.frac.app=+v);on('plc',v=>st.frac.plc=+v);on('neuro',v=>st.neuro=v);on('rod',v=>st.rod=v);on('rodD',v=>st.rodD=+v);on('head',v=>{st.head=v;for(const s of Object.values(st.screws))delete s.head;});on('support',v=>{st.support=v;if(v!=='cage'&&v!=='disc')st.plate=false;});on('plate',v=>st.plate=v);on('high',v=>st.high=v);on('worn',v=>st.worn=v);on('scTech',v=>{const o=st.screws[sel],n=S.defaultScrew(IX[sel.slice(0,-1)],sel.slice(-1),v);for(const k of ['pitch','shape','head'])if(o[k])n[k]=o[k];st.screws[sel]={...n,cem:o.cem};});on('load',v=>st.load=v);on('cross',v=>st.cross=v);on('lami',v=>st.lami=v);on('cem',v=>{if(st.screws[sel])st.screws[sel].cem=v;});
const step=(k,d)=>change(()=>{const f=IX[st.level],r=reach();r[k]=Math.max(0,Math.min(4,k==='up'?L.length-1-f:f,r[k]+d));st.screws=S.construct(st.level,r.up,r.down,r.index);sel=null;});
for(const k of ['up','down'])for(const d of [-1,1])$(k+(d<0?'M':'P')).onclick=()=>step(k,d);
$('index').addEventListener('change',e=>change(()=>{for(const q of 'LR')if(e.target.checked){const d=S.defaultScrew(IX[st.level],q);st.screws[st.level+q]={...d,len:Math.min(40,d.len)};}else delete st.screws[st.level+q];}));
$('map').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const id=b.dataset.id;if(!st.screws[id])toggle(id);else if(sel===id)toggle(id);else pick(id);});
$('scDel').onclick=()=>sel&&toggle(sel);
$('scBoth').onclick=()=>change(()=>{const o=sel.slice(0,-1)+(sel.slice(-1)==='L'?'R':'L');const s={...st.screws[sel]};s.len=S.fitLen(IX[o.slice(0,-1)],o.slice(-1),s,s.len);st.screws[o]=s;});
$('scFit').onclick=()=>change(()=>{for(const s of res.screws)if(s.ck.anterior)st.screws[s.id].len=S.fitLen(s.li,s.side,st.screws[s.id],st.screws[s.id].len);});
on('scHead',v=>{const s=st.screws[sel];if(v)s.head=v;else delete s.head;});on('scShape',v=>{const s=st.screws[sel];if(v==='con')s.shape=v;else delete s.shape;});
// core as a share of the outer diameter, so that it suits screws of other sizes
$('scAll').onclick=()=>change(()=>{const o={...st.screws[sel]},q=S.coreOf(o)/o.dia;for(const s of Object.values(st.screws)){for(const k of ['core','pitch','shape','head'])delete s[k];if(o.core)s.core=+(q*s.dia).toFixed(2);for(const k of ['pitch','shape','head'])if(o[k])s[k]=o[k];}});
$('scStd').onclick=()=>change(()=>{for(const k of ['core','pitch','shape','head'])delete st.screws[sel][k];});
$('scAllCem').onclick=()=>change(()=>{const all=Object.values(st.screws),v=!all.every(s=>s.cem);all.forEach(s=>s.cem=v);});
$('undo').onclick=()=>{if(!undo.length)return;redo.push(snap());restore(undo.pop());lastKey='';refresh();};
$('redo').onclick=()=>{if(!redo.length)return;undo.push(snap());restore(redo.pop());refresh();};
$('reset').onclick=()=>{if(ct)return newPlan(ct.auto);change(()=>{st=fresh();sel=null;});setTimeout(()=>camera(lastCam));};
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();}});
let lastCam='obl';document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>camera(lastCam=b.dataset.cam));
function setStage(s){view.stage=s;ui();go(true);save();}
document.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>setStage(b.dataset.stage));
for(const k of ['cut','ghost','cord','va','nr','lig','pelvis','heat','ang','names'])$('v-'+k).addEventListener('change',e=>{view[k]=e.target.checked;looks();go(false);save();});
$('howBtn').onclick=()=>$('how').showModal();$('how').onclick=e=>{if(e.target===$('how'))$('how').close();}; // a click outside the box closes it
$('hw').onclick=()=>{view.hw=!bare();if(view.hw&&view.stage==='pre')view.stage='red';ui();go(false);save();};
$('v-bone').addEventListener('input',e=>{if(view.hw){view.hw=false;ui();go(false);}view.bone=+e.target.value;looks();dirty=true;save();});
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-selected',x===b));document.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==b.dataset.tab);});
$('cmp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const c=table[+b.dataset.i];change(()=>{st.screws=S.construct(st.level,c.up,c.down,c.index);st.support=c.support;st.plate=c.plate;st.ex=[];sel=null;});if(view.stage==='pre')setStage('red');});
// ---------- ways to treat this fracture ----------
const same=()=>JSON.stringify([st.level,st.type,st.screws,st.support,st.plate,st.ex]), chosen=()=>st.ap&&st.ap.key===same()?Approaches.A[st.ap.id]:null;
function useApproach(id){const d=Approaches.A[id].draw;if(ct&&(d.ex||d.lv))return;change(()=>{const p=S.plan(st,d);if(p.top!==st.top||p.bot!==st.bot){st.top=p.top;st.bot=p.bot;applyRange();if(ct)measured();}
  st.screws=p.screws();st.support=p.support;st.plate=p.plate;st.ex=p.ex;if(st.mv&&metal()){st.mv.d=st.mv.a=0;}sel=null;st.ap={id,key:same()};});if(view.stage==='pre')setStage('red');camera(lastCam);}
let apSeen='';
function apUi(){const q=Approaches.list(st.level,st.type),cur=chosen(),key=[st.level,st.type,cur&&st.ap.id,!!ct].join();if(key===apSeen)return;apSeen=key;const cite=r=>`<a href="#refs">[${r.slice().sort((a,b)=>a-b).join(', ')}]</a>`,open=new Set([...document.querySelectorAll('#apList details[open]')].map(e=>e.dataset.id));
 $('apC12').hidden=!q.some(x=>x.id==='harms');$('apFor').textContent=`${full(st.level)} ${code(st.type)}: ${TY().name}`;
 $('apList').innerHTML=['back','front','both','none'].map(r=>{const a=q.filter(x=>x.route===r);return `<h3>${Approaches.ROUTE[r]}</h3>`+(a.length?a.map(x=>{const on=cur&&st.ap.id===x.id,no=x.draw.nodraw||(ct&&(x.draw.ex||x.draw.lv)?'Not drawn with a CT loaded.':'');return `<details class="ap${on?' on':''}" data-id="${x.id}"${on||open.has(x.id)?' open':''}><summary><b>${esc(x.name)}</b><span class="rk r${x.rank}">${Approaches.RANK[x.rank]}</span></summary><p>${esc(x.desc)}${x.note?' <b>'+esc(x.note)+'</b>':''}</p><p><b>When:</b> ${esc(x.when)}</p><p><b>When not:</b> ${esc(x.avoid)} ${cite(x.refs)}</p>${no?`<p class="hint">${esc(no)}</p>`:`${x.draw.part?`<p class="hint">${esc(x.draw.part)}</p>`:''}<button type="button" data-ap="${x.id}">${x.route==='none'?'Clear the implants':on?'Drawn. Draw again':'Draw this'}</button>`}</details>`;}).join(''):`<p class="hint">${r==='none'?'Not a usual choice for this fracture.':'No established option listed for this fracture.'}</p>`);}).join('');}
$('apList').addEventListener('click',e=>{const b=e.target.closest('button');if(b)useApproach(b.dataset.ap);});
$('apLeft').textContent=Approaches.LEFT.join('. ')+'.';
$('copy').onclick=async()=>{const t=summary();try{await navigator.clipboard.writeText(t);$('copy').textContent='Copied';}catch(e){$('sumbox').hidden=false;$('sumlab').textContent='Copy this summary by hand';$('sumtext').value=t;$('sumtext').select();}setTimeout(()=>$('copy').textContent='Copy plan',1600);};

// ---------- region of the spine ----------
const PRE=[['T6-S1','T6 to sacrum'],['C0-C5','Occiput to C5'],['C3-T3','C3 to T3'],['T8-L3','T8 to L3'],['L3-S1','L3 to sacrum'],['C0-S1','Whole spine']];
const full=n=>n==='C0'?'Occiput':n==='S1'?'Sacrum':n, moved=()=>S.range()[0]!==st.top||S.range()[1]!==st.bot;let lvSeen='';
const down_=[...S.NAMES].reverse();opt('top',down_.slice(0,-2).map(n=>[n,full(n)]));opt('bot',down_.slice(2).map(n=>[n,full(n)]));opt('preset',[...PRE,['','My own choice']]);
const levels=()=>S.breakable(st.top,st.bot).filter(n=>!ct||S.FRACTURABLE.includes(n));
function applyRange(){S.setPatient(null);S.setRange(st.top,st.bot);buildRange();if(ct)refit(st.level);}
function restore(q){st=JSON.parse(q);if(moved())applyRange();else if(ct&&ct.level!==st.level)refit(st.level);}
// rods and distraction start smaller in the neck
function retune(a,b){const n=b[0]==='C';if((a[0]==='C')===n)return;st.rodD=n?3.5:5.5;st.distract=n?1:2;}
function setRegion(top,bot){const ok=S.breakable(top,bot).filter(n=>!ct||S.FRACTURABLE.includes(n)),msg=$('regMsg');
 if(!ok.length){msg.hidden=false;msg.textContent=ct?'With a CT loaded, the region needs a level from T9 to L4 with a neighbour on each side.':'Choose a longer region. It needs at least one level that can be fractured, with a neighbour on each side.';ui();return;}
 msg.hidden=true;const r=reach(),any=res.any,of=IX[st.level],ot=L.length-1-of;change(()=>{const old=st.level;st.top=top;st.bot=bot;if(!ok.includes(old)){const sure=S.assessable(top,bot).filter(n=>ok.includes(n)),q=sure.length?sure:ok;st.level=q[Math.floor(q.length/2)];retype();}retune(old,st.level);applyRange();if(ct)measured();const f=IX[st.level];
  // a construct that was only short because the old region ended there goes back to two levels
  if(old!==st.level||(r.up===ot&&r.up<2))r.up=2;if(old!==st.level||(r.down===of&&r.down<2))r.down=2;st.screws=any?S.construct(st.level,Math.min(L.length-1-f,Math.max(1,r.up)),Math.min(f,Math.max(1,r.down)),r.index):{};sel=null;});pl.n=st.level;if(pl.open)axGo(pl.n);camera(lastCam);}
$('preset').addEventListener('change',e=>{const v=e.target.value;if(v)setRegion(...v.split('-'));});
$('top').addEventListener('change',()=>setRegion($('top').value,$('bot').value));$('bot').addEventListener('change',()=>setRegion($('top').value,$('bot').value));

// ---------- axial and sagittal planner: a slice through one vertebra, with movable screw ends ----------
const pl={open:false,view:'ax',n:'',off:0,yaw:0,pitch:0,roll:0,end:'entry'}, axC=$('axC'), AX=[['off','Slice, up +',-30,30,.5,' mm'],['yaw','Yaw, turn',-90,90,1,'°'],['pitch','Pitch, front down +',-90,90,1,'°'],['roll','Roll, left side up +',-90,90,1,'°']];
const slab=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x7fe0d6,transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false}));slab.matrixAutoUpdate=false;slab.visible=false;slab.renderOrder=4;
$('axS').innerHTML=slid('ax',AX);AX.forEach(([k])=>$('ax-'+k).addEventListener('input',e=>{pl[k]=+e.target.value;axDraw();}));
const axLi=()=>IX[pl.n], axV=()=>L[axLi()];
function axPlane(){const v=axV(),c=Math.PI/180,R=V.mm(V.mm(V.rot([0,pl.yaw*c,0]),V.rot([pl.pitch*c,0,0])),V.rot([0,0,pl.roll*c]));const X=[R[0],R[3],R[6]],Y=[R[1],R[4],R[7]],Z=[R[2],R[5],R[8]],o=[0,0,-v.d/2];
 // u = right on screen, w = up on screen, n = direction the slice moves. Sagittal has the front on the left, as on a CT
 return pl.view==='sag'?{o,u:V.mul(Z,-1),w:Y,n:X}:{o,u:X,w:Z,n:Y};}
const sagittal=()=>pl.view==='sag';
// in the sagittal view the screw of the other side is hidden, unless the slice is near it
const axSees=(id,P,g)=>!sagittal()||id===sel||Math.min(Math.abs(axFlat(P,g.entry)[2]),Math.abs(axFlat(P,g.tip)[2]))<8;
const axFlat=(P,q)=>{const d=V.sub(q,P.o);return [V.dot(d,P.u),V.dot(d,P.w),V.dot(d,P.n)-pl.off];};
let axBox=null;
function axFrame(){const M=S.boneOf(axLi());let a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(let i=0;i<M.pos.length;i++){const k=i%3;a[k]=Math.min(a[k],M.pos[i]);b[k]=Math.max(b[k],M.pos[i]);}const v=axV();
 const mz=(a[2]+b[2])/2+v.d/2,k=sagittal()?0:1;axBox={n:pl.n,view:pl.view,...(sagittal()?{x:-mz,z:(a[1]+b[1])/2,fov:Math.max(b[1]-a[1],b[2]-a[2])*1.25}:{x:(a[0]+b[0])/2,z:mz,fov:Math.max(b[0]-a[0],b[2]-a[2])*1.2}),lo:a[k],hi:b[k]};const s=$('ax-off');s.min=Math.floor(a[k]);s.max=Math.ceil(b[k]);pl.off=Math.max(a[k],Math.min(b[k],pl.off));}
const axScale=()=>axC.clientWidth/axBox.fov;
const axPix=(a,b)=>{const k=axScale();return [axC.clientWidth/2+(a-axBox.x)*k,axC.clientHeight/2-(b-axBox.z)*k];};
function axSlice(M,P,off){const p=M.pos,I=M.idx,n=p.length/3,A=new Float64Array(n),B=new Float64Array(n),D=new Float64Array(n),out=[];
 for(let i=0,j=0;i<n;i++,j+=3){const x=p[j]-P.o[0],y=p[j+1]-P.o[1],z=p[j+2]-P.o[2];A[i]=x*P.u[0]+y*P.u[1]+z*P.u[2];B[i]=x*P.w[0]+y*P.w[1]+z*P.w[2];D[i]=x*P.n[0]+y*P.n[1]+z*P.n[2]-off-1e-4;}
 for(let i=0;i<I.length;i+=3){const t=[I[i],I[i+1],I[i+2]],s=[];for(let e=0;e<3;e++){const a=t[e],b=t[(e+1)%3];if(D[a]<0!==D[b]<0){const f=D[a]/(D[a]-D[b]);s.push(A[a]+f*(A[b]-A[a]),B[a]+f*(B[b]-B[a]));}}if(s.length===4)out.push(s);}
 return out;}
function axDraw(){if(!pl.open||!res||!axV())return;if(!axBox||axBox.n!==pl.n||axBox.view!==pl.view)axFrame();
 $('ax-off').closest('label').querySelector('span').textContent=sagittal()?'Slice, left +':'Slice, up +';for(const w of ['ax','sag'])$('axV-'+w).setAttribute('aria-pressed',w===pl.view);
 for(const [k,,,,s,u] of AX){$('ax-'+k).value=pl[k];$('ax-'+k+'-v').textContent=(Math.round(pl[k]*10)/10)+u;}
 const W=axC.clientWidth,H=axC.clientHeight,r=Math.min(2,devicePixelRatio||1);if(!W)return;if(axC.width!==Math.round(W*r)){axC.width=Math.round(W*r);axC.height=Math.round(H*r);}
 const x=axC.getContext('2d'),P=axPlane(),seg=axSlice(S.boneOf(axLi()),P,pl.off).map(q=>[...axPix(q[0],q[1]),...axPix(q[2],q[3])]);x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,axC.width,axC.height);
 // 10 mm grid under the bone
 {const k=axScale(),[gx,gy]=axPix(0,0),s=10*k;x.setTransform(r,0,0,r,0,0);x.strokeStyle='rgba(169,201,196,.13)';x.lineWidth=1;x.beginPath();for(let a=gx-Math.ceil(gx/s)*s;a<=W;a+=s){x.moveTo(a,0);x.lineTo(a,H);}for(let a=gy-Math.ceil(gy/s)*s;a<=H;a+=s){x.moveTo(0,a);x.lineTo(W,a);}x.stroke();x.setTransform(1,0,0,1,0,0);}
 // fill the cut bone row by row, then stroke its edge
 const rows=Array.from({length:axC.height},()=>[]);for(const q of seg){const y1=q[1]*r,y2=q[3]*r,lo=Math.max(0,Math.ceil(Math.min(y1,y2)-.5)),hi=Math.min(axC.height-1,Math.ceil(Math.max(y1,y2)-.5)-1);for(let y=lo;y<=hi;y++)rows[y].push(r*(q[0]+(q[2]-q[0])*((y+.5-y1)/(y2-y1))));}
 x.fillStyle=pl.n===st.level?'#c77a55':'#b9a883';rows.forEach((c,y)=>{c.sort((a,b)=>a-b);for(let i=0;i+1<c.length;i+=2)x.fillRect(c[i],y,c[i+1]-c[i],1);});
 x.setTransform(r,0,0,r,0,0);x.lineCap='round';x.strokeStyle='#fff4d8';x.lineWidth=2.4;x.beginPath();for(const q of seg){x.moveTo(q[0],q[1]);x.lineTo(q[2],q[3]);}x.stroke();
 // artery and nerve roots where this slice crosses them
 {const k=axScale(),n=S.nroot(axLi());for(const [q,r,c,w] of [[S.artery(axLi(),st.high),S.VA_R,'#e0463c','va'],[n&&n.pts,n&&n.r,'#f0c443','nr']])if(q&&view[w])for(const sg of [1,-1]){const p=q.map(a=>axFlat(P,[sg*a[0],a[1],a[2]]));for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];if(a[2]*b[2]>0||a[2]===b[2])continue;const t=a[2]/(a[2]-b[2]),z=axPix(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);x.beginPath();x.arc(z[0],z[1],r*k,0,7);x.fillStyle=c;x.fill();x.lineWidth=1.5;x.strokeStyle='#071d1b';x.stroke();}}}
 const k=axScale();for(const side of 'LR'){const id=pl.n+side,s=st.screws[id];if(!s)continue;const g=S.screwGeom(axLi(),side,s);if(!axSees(id,P,g))continue;const e=axFlat(P,g.entry),t=axFlat(P,g.tip),on=id===sel,a=axPix(e[0],e[1]),b=axPix(t[0],t[1]);
  x.strokeStyle=on?'rgba(79,216,207,.45)':'rgba(190,205,215,.35)';x.lineWidth=Math.max(3,s.dia*k);x.lineCap='butt';x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke();
  // the part of the screw that this slice really cuts
  const h=s.dia/2,f=z=>(z-e[2])/((t[2]-e[2])||1e-9);let c=Math.abs(t[2]-e[2])<.01?(Math.abs(e[2])<h?[0,1]:null):[f(-h),f(h)].sort((m,n)=>m-n);if(c){c=[Math.max(0,c[0]),Math.min(1,c[1])];if(c[1]>c[0]){x.strokeStyle=on?'#4fd8cf':'#cfd9e0';x.beginPath();x.moveTo(a[0]+(b[0]-a[0])*c[0],a[1]+(b[1]-a[1])*c[0]);x.lineTo(a[0]+(b[0]-a[0])*c[1],a[1]+(b[1]-a[1])*c[1]);x.stroke();}}
  for(const [w,q,z,n] of [['entry',a,e[2],'E'],['tip',b,t[2],'T']]){const near=Math.abs(z)<.75;x.beginPath();x.arc(q[0],q[1],on?9:7,0,7);x.fillStyle=near?(on?'#fff':'#cfd9e0'):'#0a2b29';x.fill();x.lineWidth=2;x.strokeStyle=on?'#4fd8cf':'#cfd9e0';x.stroke();x.fillStyle=near?'#0a2b29':'#fff';x.font='600 11px Archivo,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(n,q[0],q[1]+.5);
   if(on&&!near){x.font='500 12px Archivo,system-ui,sans-serif';x.fillStyle='#fff';x.strokeStyle='#071d1b';x.lineWidth=3;const m=`${Math.abs(z).toFixed(0)} mm ${sagittal()?(z>0?'to the left':'to the right'):z>0?'above':'below'}`,y=q[1]+(w==='entry'?22:-20);const tw=x.measureText(m).width+10,cx=Math.max(tw/2+2,Math.min(W-tw/2-2,q[0]));x.fillStyle='#071d1be6';x.fillRect(cx-tw/2,y-9,tw,18);x.fillStyle='#fff';x.fillText(m,cx,y);}}}
 x.font='500 12px Archivo,system-ui,sans-serif';x.fillStyle='#a9c9c4';x.textBaseline='middle';const [tp,bt,lf,rt]=sagittal()?['Top','Bottom','Front','Back']:['Front','Back','Right','Left'];x.textAlign='center';x.fillText(tp,W/2,10);x.fillText(bt,W/2,H-9);x.textAlign='left';x.fillText(lf,6,H/2);x.textAlign='right';x.fillText(rt,W-6,H/2);
 x.fillStyle='#e8f0ee';x.fillRect(10,H-12,10*k,3);x.fillRect(10,H-16,1.5,8);x.fillRect(10+10*k-1.5,H-16,1.5,8);x.textAlign='left';x.fillText('10 mm',10,H-26);
 axText();placeSlab();dirty=true;}
function axText(){const has=q=>!!st.screws[pl.n+q],id=sel&&sel.slice(0,-1)===pl.n?sel:'',s=id&&st.screws[id];$('axAdd').hidden=has('L')&&has('R');$('axAddL').hidden=has('L');$('axAddR').hidden=has('R');$('axEd').hidden=!s;$('axSides').hidden=!(sagittal()&&has('L')&&has('R'));for(const q of 'LR')$('axTo'+q).setAttribute('aria-pressed',sel===pl.n+q);
 $('axHint').textContent=(pl.n===st.level?'Drawn as it was before the fracture. ':'')+(s?'Drag E (entry) or T (tip). The point you drag moves onto this slice. Scroll over the picture to move the slice.':has('L')||has('R')?'Press a screw end to select that screw.':'No screws at this level yet.');if(!s)return;
 const li=axLi(),q=id.slice(-1),c=S.checkScrew(li,q,s),p=S.pathOf(li,q,s),ch=S.channel(li,q,s),a=ch.pa+(s.dm||0),u=ch.ca+(s.ds||0);
 $('axLen').value=s.len;$('axLenV').textContent=s.len+' mm';const bad=c.breach>0||c.anterior||(p&&p.out>1);$('axOut').className=bad?'bad':'';
 $('axOut').textContent=`${pl.n==='C0'?'Occiput':pl.n} ${q==='L'?'left':'right'}: ${s.dia} × ${s.len} mm, aimed ${Math.abs(a).toFixed(0)}° ${a>=0?'inwards':'outwards'}, ${Math.abs(u)<.5?'level':Math.abs(u).toFixed(0)+'° '+(u>0?'up':'down')}. `+(c.breach>0?`${c.breach.toFixed(1)} mm ${c.where} breach of the ${ch.name||'pedicle'}. `:'')+(p?(p.inBone===0?'The screw misses the bone. ':p.out>1?`${p.out.toFixed(0)} mm of its axis is outside bone. `:''):'')+(c.anterior?`The tip is out through the ${c.wall==='front'?'front cortex':c.wall==='side'?'side wall':c.wall==='far'?'far side of the bone':'endplate'}. `:'')+(bad?'':'It stays in bone.')+space(S.nearby(li,q,s,st.high));
 const off=p&&p.inBone>0&&p.surface!==null&&Math.abs(p.surface)>1.5;$('axSurf').hidden=!off;}
function placeSlab(){slab.visible=pl.open&&!!shown&&!!axV()&&!!axBox;if(!slab.visible)return;const b=S.mid(shown,axLi()),P=axPlane(),c=V.add(V.add(P.o,V.mul(P.n,pl.off)),V.add(V.mul(P.u,axBox.x),V.mul(P.w,axBox.z))),k=axBox.fov,m=new T.Matrix4().set(P.u[0]*k,P.w[0]*k,P.n[0],c[0],P.u[1]*k,P.w[1]*k,P.n[1],c[1],P.u[2]*k,P.w[2]*k,P.n[2],c[2],0,0,0,1);slab.matrix.copy(m4(b)).multiply(m);}
function axSync(){if(!pl.open)return;if(sel)pl.n=sel.slice(0,-1);if(!(IX[pl.n]>=0))pl.n=st.level;const o=[...L].reverse().map(v=>v.n),k=o.join();if($('axLv').dataset.k!==k){$('axLv').dataset.k=k;opt('axLv',o.map(n=>[n,full(n)]));}$('axLv').value=pl.n;$('axUp').disabled=axLi()>=L.length-1;$('axDn').disabled=axLi()<=0;axDraw();}
function axGo(n){pl.n=n;axBox=null;pl.yaw=pl.pitch=pl.roll=0;sel=st.screws[n+'L']?n+'L':st.screws[n+'R']?n+'R':null;axHome();axTo('entry',true);ui();if(shown)pose(shown,opts());axSync();}
const axHome=()=>{const c=S.channel(axLi(),'L');pl.off=sagittal()?c.x:c.y;}; // through the left screw channel
function axView(v){pl.view=v;axBox=null;pl.yaw=pl.pitch=pl.roll=0;axHome();axTo(pl.end,true);}
// bring one end of the selected screw onto the slice, or lay the slice along the whole screw
function axTo(w,quiet){const s=sel&&st.screws[sel];if(s&&IX[sel.slice(0,-1)]===axLi()){const g=S.screwGeom(axLi(),sel.slice(-1),s);if(w==='along'&&sagittal()){const d=g.dir,n=V.unit(V.sub([1,0,0],V.mul(d,d[0])));pl.pitch=0;pl.roll=Math.asin(n[1])*180/Math.PI;pl.yaw=Math.atan2(-n[2],n[0])*180/Math.PI;}else if(w==='along'){pl.yaw=0;const d=g.dir,n=V.unit(V.sub([0,1,0],V.mul(d,d[1])));pl.roll=Math.asin(-n[0])*180/Math.PI;pl.pitch=Math.atan2(n[2],n[1])*180/Math.PI;}const P=axPlane();pl.off=V.dot(V.sub(w==='tip'?g.tip:g.entry,P.o),P.n);if(w!=='along')pl.end=w;}if(!quiet)axDraw();}
function axOpen(v){pl.open=v;$('ax').hidden=!v;host.classList.toggle('axon',v);axBtns();size();if(v){if(view.stage==='pre'){view.stage='red';ui();go(false);}const n=sel?sel.slice(0,-1):Object.keys(st.screws)[0]?.slice(0,-1)||st.level,keep=sel;axGo(n);if(keep){sel=keep;axTo('entry',true);ui();axSync();pose(shown,opts());}}else{placeSlab();dirty=true;}}
const axBtns=()=>{$('axBtn').setAttribute('aria-pressed',pl.open&&!sagittal());$('sagBtn').setAttribute('aria-pressed',pl.open&&sagittal());};
// open the planner in one view, switch view, or close it when that view is already showing
function axShow(v,keep){if(pl.open&&pl.view===v){if(!keep)axOpen(false);return;}if(pl.open){axView(v);axBtns();axDraw();}else{pl.view=v;axBox=null;axOpen(true);}}
$('axBtn').onclick=()=>axShow('ax');$('sagBtn').onclick=()=>axShow('sag');for(const w of ['ax','sag'])$('axV-'+w).onclick=()=>axShow(w,true);
for(const q of 'LR')$('axTo'+q).onclick=()=>{pick(pl.n+q);pl.yaw=pl.pitch=pl.roll=0;axTo('entry');};
$('axFocus').onclick=()=>focusOn(pl.n);$('axX').onclick=()=>axOpen(false);for(const [b,w] of [['scAx','ax'],['scSag','sag']])$(b).onclick=()=>{const id=sel;axShow(w,true);if(id&&id.slice(0,-1)===pl.n){sel=id;axTo('entry');}host.scrollIntoView({block:'nearest'});};
$('axLv').addEventListener('change',e=>axGo(e.target.value));$('axUp').onclick=()=>axGo(L[axLi()+1].n);$('axDn').onclick=()=>axGo(L[axLi()-1].n);
$('axE').onclick=()=>axTo('entry');$('axTip').onclick=()=>axTo('tip');$('axAl').onclick=()=>axTo('along');$('axFl').onclick=()=>{pl.yaw=pl.pitch=pl.roll=0;axTo(pl.end);axDraw();};
for(const q of 'LR')$('axAdd'+q).onclick=()=>{toggle(pl.n+q);axTo('entry');};
$('axLen').addEventListener('input',e=>change(()=>{if(sel)st.screws[sel].len=+e.target.value;},'axlen'));
$('axSurf').onclick=()=>change(()=>{const li=axLi(),q=sel.slice(-1),s=st.screws[sel],g=S.screwGeom(li,q,s),p=S.pathOf(li,q,s);st.screws[sel]=S.fromEnds(li,q,s,V.add(g.entry,V.mul(g.dir,p.surface)),g.tip);});
// dragging: move the screw at once, and solve again when it is let go
let axDrag=null;const axAt=e=>{const r=axC.getBoundingClientRect(),k=axScale(),P=axPlane(),a=(e.clientX-r.left-axC.clientWidth/2)/k+axBox.x,b=(axC.clientHeight/2-(e.clientY-r.top))/k+axBox.z;return V.add(V.add(P.o,V.mul(P.n,pl.off)),V.add(V.mul(P.u,a),V.mul(P.w,b)));};
axC.addEventListener('pointerdown',e=>{const r=axC.getBoundingClientRect(),P=axPlane();let best=null;for(const q of 'LR'){const id=pl.n+q,s=st.screws[id];if(!s)continue;const g=S.screwGeom(axLi(),q,s);if(!axSees(id,P,g))continue;for(const w of ['entry','tip']){const f=axFlat(P,g[w]),p=axPix(f[0],f[1]),d=Math.hypot(p[0]-e.clientX+r.left,p[1]-e.clientY+r.top)-(id===sel?3:0);if(d<20&&(!best||d<best.d))best={d,id,w,g};}}
 if(!best)return;e.preventDefault();axC.focus({preventScroll:true});axC.setPointerCapture(e.pointerId);if(best.id!==sel){pick(best.id);axSync();}pl.end=best.w;axDrag={...best,from:{...st.screws[best.id]},x:e.clientX,y:e.clientY,moved:false};});
function axMove(id,w,q,from){const s=id.slice(-1),li=axLi(),g=S.screwGeom(li,s,from);return S.fromEnds(li,s,from,w==='entry'?q:g.entry,w==='tip'?q:g.tip);}
axC.addEventListener('pointermove',e=>{if(!axDrag||(!axDrag.moved&&Math.hypot(e.clientX-axDrag.x,e.clientY-axDrag.y)<3))return;axDrag.moved=true;st.screws[axDrag.id]=axMove(axDrag.id,axDrag.w,axAt(e),axDrag.from);syncScrews();if(!anim)pose(shown,opts());axDraw();});
const axEnd=()=>{if(!axDrag)return;const d=axDrag;axDrag=null;if(!d.moved)return;const s=st.screws[d.id];st.screws[d.id]=d.from;change(()=>{st.screws[d.id]=s;});};
axC.addEventListener('pointerup',axEnd);axC.addEventListener('pointercancel',axEnd);
// scrolling moves the slice in half-millimetre steps: up or left with the wheel away from you
let axRoll=0;axC.addEventListener('wheel',e=>{if(e.ctrlKey||!axBox)return;e.preventDefault();if(axDrag)return;axRoll-=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1)*.01;const n=Math.trunc(axRoll/.5)*.5;if(!n)return;axRoll-=n;pl.off=Math.max(axBox.lo,Math.min(axBox.hi,pl.off+n));axDraw();},{passive:false});
// arrow keys nudge the chosen end by half a millimetre; Page Up and Page Down move the slice
axC.addEventListener('keydown',e=>{const m={ArrowLeft:[-.5,0],ArrowRight:[.5,0],ArrowUp:[0,.5],ArrowDown:[0,-.5]}[e.key];if(e.key==='PageUp'||e.key==='PageDown'){e.preventDefault();pl.off=Math.max(axBox.lo,Math.min(axBox.hi,pl.off+(e.key==='PageUp'?1:-1)));return axDraw();}if(!m||!sel)return;e.preventDefault();const P=axPlane(),s=st.screws[sel],g=S.screwGeom(axLi(),sel.slice(-1),s),q=V.add(g[pl.end],V.add(V.mul(P.u,m[0]),V.mul(P.w,m[1])));change(()=>{st.screws[sel]=axMove(sel,pl.end,q,s);},'axkey');});

// ---------- CT import ----------
const MAXB=300e6;
function measured(){const i=ct.fit.info;st.side=i.real&&Math.abs(i.lat)>=5?clampR(i.lat,-25,25):0;if(!i.real){st.frac=S.pick(S.TYPES[st.type]);return;} // no collapse here: a virtual fracture of the chosen type
 Object.assign(st.frac,{ant:Math.round(i.ant*100),post:Math.round(i.post*100),ky:clampR(i.ky,-15,25),tap:clampR(i.tap,-10,20),tlat:clampR(i.tlat,-15,15),canal:Math.round(Math.min(.9,i.canal)*100)});}
const clampR=(x,a,b)=>Math.round(Math.max(a,Math.min(b,x||0)));
function refit(level){ct.here=ct.M.filter(m=>IX[m.n]>=0).map(m=>({...m,li:IX[m.n]}));ct.fit=Measure.fit(ct.here,level);ct.level=level;S.setPatient(ct.fit.data);dress();}
function newPlan(level){st={...fresh(),level,posture:0};sel=null;undo=[];redo=[];if(moved())applyRange();else refit(level);measured();st.screws=S.construct(level,2,2,false);refresh();camera(lastCam);}
function useCT(list,notes=[]){const M=Measure.measure(list),near=M.filter(m=>S.FRACTURABLE.includes(m.n));if(!near.length)throw new Error('None of these levels lies between T9 and L4, where the studio can place a fracture.');
 const s=Measure.suspect(near.filter(m=>M.some(q=>q!==m&&Math.abs(q.li-m.li)<=2)));ct={M,notes,auto:s?s.n:near[0].n,loss:s?s.loss:0};view.stage='pre';lastCam='lat';pin=null;newPlan(ct.auto);ctUI();}
function leaveCT(){ct=null;pin=null;S.setPatient(null);dress();st=fresh();sel=null;undo=[];redo=[];try{load(JSON.parse(localStorage.getItem(KEY)));}catch(e){}refresh();camera(lastCam);ctUI();}
function ctUI(msg,bad){const lat=ct&&ct.fit.info.real?Math.abs(ct.fit.info.lat||0):0;const o=$('ctMsg');o.textContent=msg||'';o.className='hint'+(bad?' err':'');$('ctBox').hidden=!ct;$('ctHow').open=!ct;if(!ct)return;
 const f=ct.auto,lossy=ct.loss>=.12;$('ctFound').textContent=lossy?`${f} looks collapsed: its front is ${Math.round(ct.loss*100)}% lower than its neighbours suggest. Check that this is the right level.`:`No clear collapse was found, so ${f} is only a starting point. Choose the fractured level under Fracture.`;if(lat>=5)$('ctFound').textContent+=` The spine also tilts ${lat.toFixed(0)}° sideways across ${ct.level}. The plan starts with the rods set to straighten this. Change it under Fixation if the tilt was there before the injury.`;
 $('ctNotes').hidden=!ct.notes.length;$('ctNotes').innerHTML=ct.notes.map(q=>`<li>${q.to?`Moved a detached piece (${q.ml.toFixed(1)} ml) from ${q.from} to ${q.to}. Check both levels.`:`Left out a detached piece (${q.ml.toFixed(1)} ml) labelled ${q.from}. It may be a fracture fragment, so this level's measurements may be wrong.`}</li>`).join('');
 const odd=Measure.check(ct.here);$('ctOdd').hidden=!odd.length;$('ctOdd').textContent=odd.length?`Check ${odd.join(', ')}: the shape looks wrong. Part of the bone may be missing or labelled as the next level. Correct it in Slicer before trusting its screws.`:'';
 $('ctRows').innerHTML=ct.M.slice().reverse().map(m=>{const p=q=>m.ped[q]?m.ped[q].w.toFixed(1):'–';return `<tr class="${m.n===st.level?'cur':''}"><td>${m.n}</td><td>${m.ha.toFixed(0)}</td><td>${m.hp.toFixed(0)}</td><td>${p('L')}</td><td>${p('R')}</td><td>${m.hu??'–'}</td></tr>`;}).join('');}
async function readCT(files){files=[...files];if(!files.length)return;
 if(files.some(f=>/\.(dcm|nii|gz|nrrd|zip)$/i.test(f.name)))return ctUI('That is a raw scan. The studio needs segmented bones: segment the scan in 3D Slicer first, then import the result.',true);
 if(files.reduce((a,f)=>a+f.size,0)>MAXB)return ctUI('These files are over 300 MB together. Use the Slicer script, which makes a much smaller file.',true);
 ctUI('Measuring the vertebrae…');await new Promise(r=>setTimeout(r,60));
 const before=ct,old=snap();try{ct=null;S.setPatient(null);S.setRange('T6','S1');shown=null;buildRange();const d=Measure.readFiles(await Promise.all(files.map(async f=>({name:f.name,buf:await f.arrayBuffer()}))));
  if(!d.bones.length)throw new Error('No vertebra names were found. File names need a level, such as L1 or vertebrae_L1.');
  useCT(d.bones,d.notes);if(d.skipped.length)$('ctMsg').textContent=`Ignored ${d.skipped.length} file${d.skipped.length>1?'s':''} without a T1 to L5 level in the name.`;
 }catch(e){ct=before;st=JSON.parse(old);applyRange();refresh();ctUI('Import failed. '+(e instanceof SyntaxError?'The file could not be read as an export.':e.message),true);}}
$('ctFile').addEventListener('change',e=>{readCT(e.target.files).finally(()=>e.target.value='');});
host.addEventListener('dragover',e=>e.preventDefault());host.addEventListener('drop',e=>{e.preventDefault();document.querySelector('[data-tab=ct]').click();readCT(e.dataTransfer.files);});
$('ctLeave').onclick=leaveCT;$('import').onclick=()=>{document.querySelector('[data-tab=ct]').click();document.querySelector('[data-tab=ct]').scrollIntoView({block:'nearest'});};
$('ctScript').onclick=async()=>{const b=$('ctScript');try{await navigator.clipboard.writeText(SLICER_SCRIPT);b.textContent='Copied';}catch(e){$('sumbox').hidden=false;$('sumlab').textContent='Copy this script by hand';$('sumtext').value=SLICER_SCRIPT;$('sumtext').select();$('sumbox').scrollIntoView();}setTimeout(()=>b.textContent='Copy the Slicer script',1600);};

// ---------- readouts ----------
const g=x=>{const r=Math.round(x)||0;return r===0?'0°':Math.abs(r)+'° '+(r>0?'kyphosis':'lordosis');}, side=x=>{const r=Math.round(x)||0;return r?Math.abs(r)+'° '+(r>0?'right':'left'):'0°';}, W=['ok','warn','bad'], WORD=['Pass','Caution','Fail'], VW={'Passes checks':0,Borderline:1,'At risk':2,Unstable:2};
const apText=()=>{const a=chosen();return a?`\nApproach chosen: ${Approaches.ROUTE[a.route].toLowerCase()}, ${a.name} (references ${a.refs.slice().sort((x,y)=>x-y).join(', ')} in the app)`:'';};
const frontName=()=>{const F=res.front;return F?(F.kind==='cage'?'body cage':'disc cage')+(F.plate?' and plate':''):'';},exName=()=>res.extras?(st.ex||[]).map(k=>S.EXTRA[k].name.toLowerCase()).join(', '):'';
const gapText=(x,n)=>x===null||x>12?'':x<0?` It touches the ${n}.`:` ${x.toFixed(1)} mm from the ${n}.`, space=n=>gapText(n.va,'vertebral artery')+gapText(n.nr,'nearest nerve root');
const cname=()=>{const a=chosen(),p=[];if(!res.any)return 'No fixation';if(a&&a.route!=='none')return a.name;if(Object.keys(st.screws).length)p.push(`${res.up} above, ${res.down} below${res.index?', plus fracture level':''}`);if(res.front)p.push(frontName());if(exName())p.push(exName());const t=p.join('; ');return t[0].toUpperCase()+t.slice(1);};
const hits=s=>Math.min(s.near.va??99,s.near.nr??99);
function ui(){
 const N=na();document.body.classList.toggle('na',N);typeList();apUi();
 {const f=IX[st.level],can=v=>!!S.front({...st,support:v,plate:true}),pl=S.front({...st,plate:true});for(const o of $('support').options)o.disabled=(o.value==='disc'||o.value==='cage')&&!can(o.value)||N&&o.value==='cement';$('plate').checked=!!(res.front&&res.front.plate);$('plate').disabled=!(pl&&pl.plate);$('plateNote').textContent=!pl?'Choose a disc or body cage first. A plate is only drawn and calculated together with a cage.':!pl.plate?'The great vessels leave no room for a side plate down to S1.':pl.style==='front'?'On the front of the spine, 2 screws in each vertebra.':'On the left side of the bodies, 2 screws in each vertebra.';}
 for(const k of ['level','type','neuro','rod','rodD','head','support','load'])$(k).value=st[k];const lv=levels().join();if(lvSeen!==lv){lvSeen=lv;opt('level',levels().map(n=>[n,n]));$('level').value=st.level;}$('top').value=st.top;$('bot').value=st.bot;$('preset').value=PRE.some(p=>p[0]===st.top+'-'+st.bot)?st.top+'-'+st.bot:'';$('app').value=st.frac.app;$('plc').value=st.frac.plc;$('cross').checked=st.cross;$('lami').checked=st.lami;$('index').checked=res.index;
 sync('fr',FR,st.frac);sync('fx',FX,st);sync('pt',PT,st);$('upN').textContent=res.up;$('downN').textContent=res.down;
 $('bmdword').textContent=st.bmd<.6?'Poor hold, osteoporotic range':st.bmd<.85?'Reduced hold':'Good hold';
 $('high').checked=!!st.high;$('high').closest('div').hidden=!(IX.C2>=0);$('worn').checked=!!st.worn;for(const k of ['cut','ghost','cord','va','nr','lig','pelvis','heat','ang','names'])$('v-'+k).checked=view[k];$('v-bone').value=view.bone;
 document.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.stage===view.stage));$('bendnote').hidden=view.stage!=='bend';
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;
 $('map').innerHTML=L.map((v,i)=>i).reverse().map(i=>{const n=L[i].n,b=q=>{const s=res.screws.find(x=>x.id===n+q),has=st.screws[n+q],c=!has?'':s.use>1||s.fat>1||s.ck.breach>=2||hits(s)<0?'bad':s.use>.8||s.fat>.5||hits(s)<1||s.ck.breach>0||s.ck.anterior?'warn':'ok';return `<button type="button" data-id="${n+q}" class="${c}${sel===n+q?' on':''}" aria-label="${n} ${q==='L'?'left':'right'}, ${has?'screw '+has.dia+' by '+has.len:'no screw'}">${has?has.dia+' × '+has.len:'Add'}</button>`;};return `<div class="${n===st.level?'fx':''}">${b('L')}<b>${n==='C0'?'Occ':n}</b>${b('R')}</div>`;}).join('');
 const out=res.screws.filter(x=>x.ck.anterior);$('scFit').hidden=!out.some(x=>S.fitLen(x.li,x.side,st.screws[x.id],st.screws[x.id].len)<st.screws[x.id].len);$('scFit').textContent=`Shorten ${out.map(x=>x.id).join(', ')} to stay in the bone`;
 const s=sel&&st.screws[sel];$('scBox').hidden=!s;$('scHint').hidden=!!s;pinUi();$('hw').disabled=!metal();$('hw').setAttribute('aria-pressed',bare());if(s){const r=res.screws.find(x=>x.id===sel);$('scName').textContent=`${sel.slice(0,-1)} ${sel.slice(-1)==='L'?'left':'right'}`;sync('sc',SC,{...s,core:S.coreOf(s),pitch:S.pitchOf(s)});$('scHead').value=s.head||'';$('scShape').value=s.shape||'cyl';$('scStd').disabled=!(s.core||s.pitch||s.shape||s.head);{const g=Math.round((S.grip(s)-1)*100),d=(s.dia-S.coreOf(s))/2;$('scDes').textContent=`Thread depth ${d.toFixed(2)} mm, core ${Math.round(S.coreOf(s)/s.dia*100)}% of the outer diameter. ${g?`Estimated hold in bone is ${Math.abs(g)}% ${g>0?'more':'less'} than with the usual core.`:'Usual hold for this size.'} Thread spacing is drawn but does not change the results, because published tests disagree.${s.shape==='con'?' A tapered core counts for bending, not for hold.':''}`;}$('cem').checked=s.cem;const tn=S.techs(sel.slice(0,-1)),tq=tn&&(tn[s.tech||'']);$('scTechBox').hidden=!tn||!!ct;if(tn){$('scTech').innerHTML=Object.entries(tn).map(([k,v])=>`<option value="${k}">${esc(v.label)}</option>`).join('');$('scTech').value=s.tech||'';}$('scWarn').innerHTML=tq?(tq.warn?'<b>'+esc(tq.warn)+'</b> ':'')+`<a href="#refs">[${tq.ref.join(', ')}]</a>`:'';$('scWarn').hidden=!tq||!!ct;
  $('scOut').innerHTML=`Grade ${r.ck.grade}${r.ck.breach?`, ${r.ck.breach.toFixed(1)} mm ${r.ck.where} breach`:', inside the '+(S.channel(r.li,r.side,s).name||'pedicle')}${r.ck.anterior?`, tip out through the ${r.ck.wall==='front'?'front cortex':r.ck.wall==='side'?'side wall':r.ck.wall==='far'?'far side of the bone':'endplate'}`:''}. Fills ${Math.round(r.ck.fill*100)}% of the ${S.channel(r.li,r.side,s).name||'pedicle'} width. `+(N?'':`Bending ${r.moment.toFixed(1)} Nm. Pull ${Math.round(r.pull)} N of ${Math.round(r.cap)} N; sideways ${Math.round(r.shear)} N of ${Math.round(r.capSide)} N.${r.fat!==null?` Load is ${Math.round(r.fat*100)}% of the level that loosened screws in tests.`:''}`)+space(r.near);}
 // a fracture that is only drawn: say so, say why, and show what is published instead of numbers
 if(N){const t=TY(),m=st.mv,two=t.bl&&m.bl;$('verdict').className='none';$('vw').textContent='Cannot assess this fracture';$('vc').textContent=`${full(st.level)} ${code(st.type)}${two?' BL':''}. ${t.name}. ${cname()}`;$('vr').textContent='The app draws and classifies it, but gives no stability result.';
  $('naWhy').textContent=t.why;$('naDesc').textContent=t.desc;$('naAo').textContent=t.ao+(two?' BL':'');$('naGroup').textContent=(t.group==='Drawn only'?'':t.group+', ')+code(st.type);$('naCare').innerHTML=esc(t.care)+' <a href="#refs">['+t.refs.join(', ')+']</a>';
  for(const k of ['d','a']){const q=t[k],e=$('mv-'+k);e.closest('label').hidden=!q;if(q){e.min=q[1];e.max=q[2];e.step=q[3];e.value=m[k];$('mv-'+k+'-v').textContent=m[k]+q[5];$('mv-'+k+'-n').textContent=q[0];}}
  $('mvBox').hidden=!t.bl;$('mvB').checked=!!m.bl;$('mvNone').hidden=!!(t.d||t.a);
  const bad=res.screws.filter(x=>x.ck.breach>0||x.ck.anterior);$('naScrews').textContent=(res.front?`Front of the spine: ${frontName()}. `:'')+(exName()?`Special implants: ${exName()}, drawn at a fixed position that fits this generic bone. `:'')+(!res.any?'No screws placed.':!res.screws.length?'':`${res.screws.length} screws placed. ${bad.length?bad.map(x=>`${x.id}: ${x.ck.breach>0?x.ck.breach.toFixed(1)+' mm '+x.ck.where+' breach':'tip out of the bone'}`).join('; ')+'.':'All stay inside the bone.'} This checks position only, in generic bone, not whether the fixation would hold.`)+(()=>{const o=[];for(const [k,n] of [['va','vertebral artery'],['nr','nerve roots']]){const x=res.screws.filter(s=>s.near[k]!==null).sort((a,b)=>a.near[k]-b.near[k])[0];if(x)o.push(x.near[k]<0?` The ${x.id} screw touches the ${n}.`:` Closest to the ${n}: ${x.id}, ${x.near[k].toFixed(1)} mm.`);}return o.length?o.join('')+' These follow generic paths.':'';})();
  {const c=res.c12;$('c12').hidden=!c;if(c){const row=(n,o,p)=>`<tr><td>${n}</td>`+['fe','lat','ax'].map(k=>`<td>${Math.round(p[k])}%</td>`).join('')+'</tr>';$('c12rows').innerHTML=row('Injured, no screws',c.injured,c.pInjured)+(c.fixed?row('With these screws',c.fixed,c.pFixed):'');$('c12note').textContent=c.fixed?'':'Place screws that join C1 to C2 to see what they leave.';}}
  $('cmp').innerHTML='';return;}
 // verdict
 const w=VW[res.verdict];$('verdict').className=W[w];$('vw').textContent=res.verdict;$('vc').textContent=`${ct?'CT anatomy. ':''}${st.level} ${code(st.type)}. ${cname()}`;$('neckNote').hidden=!S.neck(IX[st.level]);if(st.worn&&res.screws.length)$('vc').textContent+='. What if: every screw has worked loose';
 const top=res.checks.filter(c=>c.s===Math.max(...res.checks.map(c=>c.s))&&c.s>0);$('vr').textContent=!res.any?`${res.score.name} ${res.score.tlics}, ${res.score.advice}. Motion ${Math.round(res.maxPct)}% of intact.`:top.length?'Because of: '+top.map(c=>c.n.toLowerCase()).join(', ')+'.':'All checks pass.';
 const K=res.k,al=[['Injured',K.pre],['Corrected',K.red],['Under load',K.load],['Normal here',K.norm]],mx=Math.max(20,...al.map(a=>Math.abs(a[1])));
 $('align').innerHTML=al.map(([n,x])=>`<div class="bar"><span>${n}</span><i><u style="${x>=0?'left:50%':'right:50%'};width:${Math.abs(x)/mx*50}%"></u></i><b>${g(x)}</b></div>`).join('');
 $('corr').innerHTML=`<b>${res.correction.toFixed(0)}°</b> corrected, front height ${Math.round(res.h.pre.ant)}% to ${Math.round(res.h.red.ant)}%, canal narrowing ${Math.round(res.canal.pre)}% to ${Math.round(res.canal.red)}%.`+(Math.max(Math.abs(res.lean.pre),Math.abs(res.lean.red))>=1.5?` Sideways tilt ${side(res.lean.pre)} to <b>${side(res.lean.red)}</b>, ${side(res.lean.load)} under load.`:'');
 const P=res.pct;$('motion').innerHTML=[['Flexion and extension',P.fe,res.rom.fe],['Side bending',P.lat,res.rom.lat],['Rotation',P.ax,res.rom.ax]].map(([n,x,d])=>`<div class="bar m"><span>${n}</span><i><u class="${W[x<50?0:x<100?1:2]}" style="left:0;width:${Math.min(100,x/2)}%"></u><s></s></i><b>${Math.round(x)}% <small>${d.toFixed(1)}°</small></b></div>`).join('');
 $('checks').innerHTML=res.checks.map(c=>`<li class="${W[c.s]}"><b>${WORD[c.s]}</b><span>${esc(c.n)}<small>Target ${esc(c.t)}</small></span><em>${esc(c.v)}</em></li>`).join('');
 const sc=res.score;$('scores').innerHTML=`<tr><td>${sc.name}</td><td>${sc.morph} + ${sc.plc} + ${sc.ne}</td><td><b>${sc.tlics}</b></td><td>${sc.advice}</td></tr>`+(sc.lsc?`<tr><td>Load sharing</td><td>${sc.lsc.join(' + ')}</td><td><b>${sc.ls}</b></td><td>${sc.ls>=7?'short posterior fixation alone at risk':'posterior fixation reasonable'}</td></tr>`:'');
 $('cmp').innerHTML=table.map((c,i)=>{const r=c.r,cur=c.up===res.up&&c.down===res.down&&c.index===res.index&&res.any===r.any&&c.support===st.support&&c.plate===!!(res.front&&res.front.plate);return `<tr class="${cur?'cur':''}"><td class="name"><button type="button" data-i="${i}">${c.name}</button></td><td>${r.screws.length?r.span:r.front&&r.front.plate?r.front.hi-r.front.lo:0}</td><td>${Math.round(r.pct.fe)}%</td><td>${Math.round(r.pct.lat)}%</td><td>${Math.round(r.pct.ax)}%</td><td>${r.any?r.correction.toFixed(0)+'°':'–'}</td><td>${r.loss.toFixed(1)}°</td><td>${r.screws.length?Math.round(r.maxRod*100)+'%':'–'}</td><td>${r.screws.length?Math.round(r.maxBend*100)+'%':'–'}</td><td><strong class="${W[VW[r.verdict]]}">${r.verdict}</strong></td></tr>`;}).join('');
}
const VERSION='1.6.3',NOTICE='For education and research only. Not validated. Not for clinical use or clinical decision-making.',CREDIT='© 2026 Ganesalingam Narenthiran. All rights reserved. g.narenthiran@gmail.com';
{const e=$('top0'),fit=()=>document.documentElement.style.setProperty('--head',e.offsetHeight+'px');new ResizeObserver(fit).observe(e);fit();}
const pc3=o=>[o.fe,o.lat,o.ax].map(x=>Math.round(x)).join(' / ');
function summary(){const r=res,K=r.k,F=st.frac;if(na()){const t=TY(),m=st.mv;return `Spine fixation studio, version ${VERSION}: virtual plan
${NOTICE}
${CREDIT}
Anatomy: generic
Fracture: ${full(st.level)} ${code(st.type)}${t.bl&&m.bl?' BL':''}, ${t.name} (${t.ao})${t.d?`; ${t.d[0].toLowerCase()} ${m.d}${t.d[5]}`:''}${t.a?`; ${t.a[0].toLowerCase()} ${m.a}${t.a[5]}`:''}
Region: ${full(st.top)} to ${full(st.bot)}
Stability: not assessed. ${t.why}${r.c12?`
C1-C2 motion, % of normal (flexion-extension / side bending / rotation): injured ${pc3(r.c12.pInjured)}${r.c12.pFixed?`; with these screws ${pc3(r.c12.pFixed)}`:''}`:''}
Published guidance: ${t.care} (${t.refs.length>1?'references':'reference'} ${t.refs.join(', ')} in the app)
Construct drawn: ${cname()}
Screws: ${Object.entries(st.screws).map(([k,s])=>`${k} ${tname(k,s).toLowerCase()} ${s.dia}x${s.len}`).join('; ')||'none'}${res.front?`
Front of the spine: ${frontName()}`:''}${exName()?`
Special implants: ${exName()}`:''}${apText()}`;}return `Spine fixation studio, version ${VERSION}: virtual plan
${NOTICE}
${CREDIT}
Anatomy: ${ct?'imported from CT, levels '+ct.M.map(m=>m.n).join(' '):'generic'}
Fracture: ${st.level} ${code(st.type)} ${TY().name}; front height loss ${F.ant}%, back ${F.post}%, comminution ${F.com}%, canal ${F.canal}%, PLC ${['intact','suspected','torn'][F.plc]}, neurology ${S.NEURO[st.neuro][0].toLowerCase()}
Region: ${full(st.top)} to ${full(st.bot)}
Scores: ${r.score.name} ${r.score.tlics} (${r.score.advice})${r.score.lsc?`; load sharing ${r.score.ls} of 9`:''}
Construct: ${cname()}; ${r.screws.length?r.span:0} motion segments; ${S.ROD[st.rod].name} ${st.rodD} mm rods; ${heads()} screw heads; crosslinks ${st.cross?'yes':'no'}; front support ${r.front?frontName():st.support}; laminectomy ${st.lami?'yes':'no'}${apText()}
Screws: ${Object.entries(st.screws).map(([k,s])=>`${k}${s.tech?' '+tname(k,s).toLowerCase():''} ${s.dia}x${s.len}${s.dm?`, aim ${Math.abs(s.dm)}° ${s.dm>0?'medial':'lateral'}`:''}${s.ds?`, ${Math.abs(s.ds)}° ${s.ds>0?'cranial':'caudal'}`:''}${s.ex?`, entry ${Math.abs(s.ex)} mm ${s.ex>0?'out':'in'}`:''}${s.ey?`, entry ${Math.abs(s.ey)} mm ${s.ey>0?'up':'down'}`:''}${s.ez?`, entry ${Math.abs(s.ez)} mm ${s.ez>0?'deeper':'shallower'}`:''}${s.cem?' cement':''}${design(s)?', '+design(s):''}`).join('; ')||'none'}
Local angle: injured ${g(K.pre)}, corrected ${g(K.red)}, under load ${g(K.load)}, normal ${g(K.norm)}
Sideways tilt: injured ${side(r.lean.pre)}, corrected ${side(r.lean.red)}, under load ${side(r.lean.load)}; planned correction ${st.side||0}° (left +)
Motion against intact: flexion-extension ${Math.round(r.pct.fe)}%, side bending ${Math.round(r.pct.lat)}%, rotation ${Math.round(r.pct.ax)}%
Verdict: ${r.verdict}
${r.checks.map(c=>`- ${WORD[c.s]}: ${c.n}, ${c.v}`).join('\n')}`;}

// ---------- pinned plan: a second plan kept beside the current one ----------
const mark3=q=>q.map(x=>+x.toFixed(1));
// every screw as a row of plain numbers. Points are in mm from the centre of that vertebra: left +, up +, front +
// screw design in words, only where it differs from the usual one
const design=s=>[s.core?`core ${S.coreOf(s).toFixed(1)} mm`:'',s.pitch?`pitch ${s.pitch} mm`:'',s.shape==='con'?'tapered core':'',s.head?S.HEADS[s.head].toLowerCase()+' head':''].filter(Boolean).join(', ');
const heads=()=>{const q=[...new Set((res.screws.length?Object.values(st.screws):[st]).map(s=>S.HEADS[S.headOf(st,s)].toLowerCase()))];return q.join(' and ');};
const screwRows=()=>[...res.screws].sort((a,b)=>b.li-a.li||(a.side<b.side?-1:1)).map(x=>{const s=st.screws[x.id],q=S.screwGeom(x.li,x.side,s),c=S.channel(x.li,x.side,s);
 return [full(L[x.li].n),x.side==='L'?'Left':'Right',s.dia,s.len,...mark3(q.entry),...mark3(q.tip),+(c.pa+(s.dm||0)).toFixed(1),+(c.ca+(s.ds||0)).toFixed(1),s.cem?'yes':'no',x.ck.grade,+x.ck.breach.toFixed(1),x.ck.where||'none',x.ck.anterior?'yes':'no',na()?null:Math.round(x.useBend*100),na()?null:Math.round(x.usePull*100),tname(x.id,s),+S.coreOf(s).toFixed(2),S.pitchOf(s),s.shape==='con'?'tapered':'cylindrical',S.HEADS[S.headOf(st,s)],x.near.va===null?'':+x.near.va.toFixed(1),x.near.nr===null?'':+x.near.nr.toFixed(1),na()||x.fat===null?'':Math.round(x.fat*100)];});
const tname=(id,s)=>{const t=S.techs(id.slice(0,-1));return t?(t[s.tech||'']||t['']).label:id.startsWith('C0')?'Occipital':'Pedicle';};
// name, value, unit, and how many decimals to show
const facts=()=>{if(na())return ['Local angle after correction','Local angle under load','Flexion and extension','Side bending','Rotation','Rod stress','Screw bending','Screw hold used'].map((n,i)=>[n,null,i<2?'°':'%',i<2?1:0]);const r=res,p=r.pct,n=x=>r.screws.length?x:null;return [['Local angle after correction',r.k.red,'°',1],['Local angle under load',r.k.load,'°',1],['Flexion and extension',p.fe,'%',0],['Side bending',p.lat,'%',0],['Rotation',p.ax,'%',0],['Rod stress',n(r.maxRod*100),'%',0],['Screw bending',n(r.maxBend*100),'%',0],['Screw hold used',n(r.maxPull*100),'%',0]];};
const snapPlan=()=>({st:snap(),name:cname(),verdict:res.verdict,rod:`${S.ROD[st.rod].name} ${st.rodD} mm`,screws:Object.keys(st.screws).length,facts:facts(),rows:screwRows()});
// everything apart from the implants and the correction should match, or the two plans are not a fair comparison
const SAME=[['fractured level',s=>s.level],['fracture',s=>[s.type,s.frac,s.mv||0]],['neurology',s=>s.neuro],['bone density',s=>s.bmd],['body weight',s=>s.weight],['activity',s=>s.load],['spine region',s=>[s.top,s.bot]]];
function pinUi(){$('pinBtn').textContent=pin?'Pin this plan instead':'Pin this plan';$('pinBox').hidden=!pin;$('pinHint').hidden=!!pin;if(!pin)return;
 const now=snapPlan(),old=JSON.parse(pin.st),odd=SAME.filter(q=>JSON.stringify(q[1](old))!==JSON.stringify(q[1](st))).map(q=>q[0]),same=pin.st===now.st,num=(x,u,d)=>x===null?'–':(+x.toFixed(d)+0)+u;
 $('pinRows').innerHTML=[['Construct',pin.name,now.name],['Screws',pin.screws,now.screws],['Rods',pin.rod,now.rod],['Verdict',pin.verdict,now.verdict]].map(r=>`<tr><td>${r[0]}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td></td></tr>`).join('')
  +now.facts.map(([n,x,u,d],i)=>{const o=pin.facts[i][1],c=x===null||o===null?null:+x.toFixed(d)-+o.toFixed(d);return `<tr><td>${n}</td><td>${num(o,u,d)}</td><td>${num(x,u,d)}</td><td>${c===null?'':Math.abs(c)<.05?'same':(c>0?'+':'−')+Math.abs(c).toFixed(d)}</td></tr>`;}).join('');
 $('pinNote').textContent=odd.length?`Not a like-for-like comparison: ${odd.join(', ')} changed since you pinned.`:same?'The two plans are the same for now. Change the current plan to compare.':'';$('pinNote').hidden=!$('pinNote').textContent;$('pinLoad').disabled=same;}
$('pinBtn').onclick=()=>{pin=snapPlan();pinUi();save();};
$('pinOff').onclick=()=>{pin=null;pinUi();save();$('pinBtn').focus();};
$('pinLoad').onclick=()=>{const q=pin.st;change(()=>{restore(q);sel=null;});camera(lastCam);};

// ---------- CSV export ----------
const cell=x=>{const t=x===null||x===undefined?'':String(x);return /[",\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;};
function csv(){const F=st.frac,now=snapPlan(),P=pin&&JSON.parse(pin.st),two=f=>[f(st),P?f(P):''],ty=s=>S.typeOf(s.type).name,fr=f=>s=>S.typeOf(s.type).na?'':f(s);
 const rows=[['Spine fixation studio','version '+VERSION],[NOTICE],[CREDIT],['Anatomy',ct?'imported from CT':'generic'],[],['Measure','Unit','Current plan','Pinned plan'],
  ['Region','',...two(s=>full(s.top)+' to '+full(s.bot))],['Fractured level','',...two(s=>s.level)],['Fracture type','',...two(s=>code(s.type)+(s.mv&&s.mv.bl?' BL':'')+' '+ty(s))],['AO label','',...two(s=>S.typeOf(s.type).ao||'AO '+code(s.type))],['Shift of the pieces','mm',...two(s=>s.mv?s.mv.d:'')],['Tilt of the pieces','deg',...two(s=>s.mv?s.mv.a:'')],['Why it was not assessed','',...two(s=>S.typeOf(s.type).why||'')],['Front height loss','%',...two(fr(s=>s.frac.ant))],['Back wall height loss','%',...two(fr(s=>s.frac.post))],['Comminution','%',...two(fr(s=>s.frac.com))],['Canal narrowing','%',...two(fr(s=>s.frac.canal))],
  ['Bone density','g/cm2',...two(s=>s.bmd)],['Body weight','kg',...two(s=>s.weight)],['Activity','',...two(s=>S.LOADS[s.load].name)],
  ['Construct','',now.name,pin?pin.name:''],['Rods','',now.rod,pin?pin.rod:''],['Screw head','',...two(s=>S.HEADS[s.head])],['Crosslinks','',...two(s=>s.cross?'yes':'no')],['Approach chosen','',...two(s=>s.ap&&Approaches.A[s.ap.id]&&s.ap.key===JSON.stringify([s.level,s.type,s.screws,s.support,s.plate,s.ex])?Approaches.ROUTE[Approaches.A[s.ap.id].route]+': '+Approaches.A[s.ap.id].name:'')],['Front column support','',...two(s=>({none:'none',cement:'cement',disc:'disc cage',cage:'body cage'}[s.support]))],['Front plate','',...two(s=>s.plate?'yes':'no')],['Special implants','',...two(s=>(s.ex||[]).map(k=>S.EXTRA[k].name).join('; '))],['Laminectomy','',...two(s=>s.lami?'yes':'no')],['High-riding artery at C2 (example)','',...two(s=>s.high?'yes':'no')],['What if every screw has worked loose','',...two(s=>s.worn?'yes':'no')],
  ['Prone positioning recovers','%',...two(s=>s.posture)],['Planned rod correction','deg',...two(s=>s.plan)],['Sideways correction (left +)','deg',...two(s=>s.side||0)],['Distraction','mm',...two(s=>s.distract)],
  ...now.facts.map(([n,x,u],i)=>[n+(u==='°'?' (kyphosis +)':i<5?' (of intact)':' (of limit)'),u==='°'?'deg':'%',x===null?'':+x.toFixed(1),pin&&pin.facts[i][1]!==null?+pin.facts[i][1].toFixed(1):'']),['Verdict','',now.verdict,pin?pin.verdict:''],[],
  ['Screw positions are in mm from the centre of each vertebra: left +, up +, front +'],
  ['Plan','Level','Side','Diameter mm','Length mm','Entry left','Entry up','Entry front','Tip left','Tip up','Tip front','Aim inwards deg','Aim up deg','Cement','Grade','Breach mm','Breach wall','Tip out of bone','Bending % of limit','Hold % used','Screw type','Core diameter mm','Thread pitch mm (drawn only)','Core shape','Head','Space to artery mm (generic)','Space to nerve root mm (generic)','Load to loosening %'],
  ...now.rows.map(r=>['Current',...r]),...(pin?pin.rows.map(r=>['Pinned',...r]):[])];
 return '\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';}
const saver=self.claude?.use?self.claude.use('downloads').catch(()=>null):null;let saverIs;if(saver)saver.then(d=>saverIs=d);
$('csv').onclick=async()=>{const text=csv(),filename=`spine-plan-${st.level}-${code(st.type).replace(/[^\w]+/g,'-')}.csv`,b=$('csv'),tell=t=>{b.textContent=t;setTimeout(()=>b.textContent='Export CSV',1800);};
 const byHand=()=>{$('sumbox').hidden=false;$('sumlab').textContent='Saving is not available here. Copy this text into a file ending in .csv';$('sumtext').value=text.slice(1);$('sumtext').select();};
 if(saver){if(!saverIs)return byHand();try{await saverIs.save({filename,data:text});tell('Saved');}catch(e){if(/declin|cancel|denied|abort/i.test((e&&(e.code||e.name)||'')+' '+(e&&e.message||'')))tell('Not saved');else byHand();}return;}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);tell('Saved');};

let seen='';
function refresh(){if(moved())applyRange();retype();if(na()&&(view.stage==='load'||view.stage==='bend'))view.stage='red';const sk=JSON.stringify(st.screws);if(seen&&seen[1]!==sk&&seen[0]===st.level&&view.stage==='pre')view.stage='red';seen=[st.level,sk];
 try{res=S.solve(st);table=S.compare(st);$('err').hidden=true;}catch(e){$('err').hidden=false;$('err').textContent='This construct could not be solved. Undo the last change. ('+e.message+')';return;}
 if(sel&&!st.screws[sel])sel=null;buildFracture();syncScrews();ui();axSync();if(ct)ctUI($('ctMsg').textContent);go(true);save();}

function start(d){try{load(JSON.parse(localStorage.getItem(KEY)));}catch(e){}load(d);
 setTimeout(()=>{S.setRange(st.top,st.bot);buildStatic();buildRange();looks();size();refresh();camera(lastCam);$('wait').remove();requestAnimationFrame(frame);window.studio={get st(){return st;},get res(){return res;},get ct(){return ct;},readCT,view,cam,rods,bones,get broken(){return [archMesh,...frags];}};},30);}
self.claude?.hot?.snapshot?.(()=>ct?{}:({st,view,pin}));
if(self.claude?.hot?.ready)self.claude.hot.ready(d=>start(d||{}));else start(self.claude?.hot?.data);
}
