/* Fractures that the studio draws and classifies but does not calculate, from C1 to the sacrum.
   Each type has a name, its AO label, a description, published guidance with reference numbers (the list in index.html),
   the reason it cannot be assessed, sliders for how far the pieces have moved, break lines and movements.
   Points are in the vertebra's own frame, in mm: x = patient's left, y = up, z = front. Angles are in degrees, flexion +. */
(function(root){
'use strict';
const WHY={
 ring:'C1 is a ring without a body or discs. The calculation treats a fracture as a crushed body between two discs, so it has nothing to work on here. It also has no transverse ligament. That ligament decides whether a C1 fracture is stable, and it has to be seen on MRI.',
 joint:'There is no full result. The calculation joins C1 and C2 with a simple spring. It has no transverse or alar ligaments and no contact between the peg and C1, so it cannot show how a torn ligament lets C1 slide.',
 peg:'There is no full result. The calculation moves C2 as one solid bone, so the peg cannot move on the body. It has no transverse or alar ligaments. It also cannot predict healing, which is the main question in a peg fracture and depends on age, gap, displacement and comminution.',
 pars:'This break separates the arch of C2 from its body. The calculation has one solid C2, so it cannot let the two halves move apart. Stability depends on the C2–3 disc and the anterior longitudinal ligament, which have to be judged on MRI.',
 body2:'The calculation moves C2 as one solid bone and was not built for breaks through its body, where loads pass sideways into the C1–2 joints.',
 facet:'The calculation joins both facet joints and the ligaments behind the spine into one central spring. It cannot weaken or lock one side, and it has no facet contact, so its numbers would be wrong for this injury.',
 minor:'This injury leaves the body, the discs and the main ligaments intact. The calculation would only describe an uninjured spine, which would add nothing.',
 sacrum:'The sacrum is the fixed base of the calculation, so nothing below L5 can move. The pelvis is only drawn. The sacroiliac joints, the pelvic ring and iliac screws carry no load here, and they decide the stability of this injury. Published tests of sacral fixation measure shift of the pelvis under load, which this model cannot reproduce.',
 tail:'The sacrum is the fixed base of the calculation, so a break in it cannot be tested. This one lies below the sacroiliac joints, outside the path of body weight.'};
const max=Math.max,min=Math.min,abs=Math.abs;
// the same piece on the right, or on both sides
const sides=(two,id,g)=>two?[{id:id+'L',g},{id:id+'R',g:(x,y,z)=>g(-x,y,z)}]:[{id:id+'L',g}];
const flip=m=>({t:m.t&&[-m.t[0],m.t[1],m.t[2]],r:m.r&&[m.r[0],-m.r[1],-m.r[2]],o:m.o&&[-m.o[0],m.o[1],m.o[2]]});
const both=(id,m)=>({[id+'L']:m,[id+'R']:flip(m)});
// ---- C1 ----
const front=c=>({id:'ant',g:(x,y,z)=>max(abs(x)-c,5-z)}), rear={id:'post',g:(x,y,z)=>z+13};
const burst=(chip)=>()=>[...(chip?[{id:'chip',g:(x,y,z)=>Math.hypot(x-13.3,y+1,z)-3.6}]:[]),front(6),rear,{id:'L',g:x=>-x}];
const burstMove=(v,d)=>({L:{t:[d/2,0,0]},rest:{t:[-d/2,0,0]},ant:{t:[0,0,d*.22]},post:{t:[0,0,-d*.28]},chip:{t:[-1.5,0,-.5]}});
const over=(n)=>['Overhang of C1 on C2, both sides added',0,16,.5,n,' mm'];
const SPENCE='The overhang was once used to judge the ligament (6.9 mm, or 8.1 mm on plain films), but it does not reliably show whether the ligament is torn.';
// ---- C2 ----
const dens=(k,y0=10.2)=>()=>[{id:'dens',g:(x,y,z)=>max((y0+k*(max(-4.5,min(6.5,z))-1)-y)/Math.hypot(1,k),abs(x)-7,-5.4-z)}];
const densMove=(v,d,a)=>{const m={t:[0,0,d],r:[a,0,0],o:[0,9.6,1]};return {dens:m,up:m,crumb:{t:[0,0,d*.3]}};};
const slipD=n=>['Peg shift, forward +',-12,12,.5,n,' mm'], tiltD=n=>['Peg tilt, forward +',-40,40,1,n,'°'];
const pars=(x,y,z)=>(z+12.6-.4*y)/1.08;
const arch=()=>[{id:'arch',g:pars}];
const hang=(o,jump)=>(v,d,a)=>({self:{t:[0,0,d],r:[a,0,0],o},arch:jump?{t:[0,3.5,5],r:[a*.5,0,0],o:[0,-9,-20]}:{}});
const slipH=n=>['Forward slip of C2 on C3',0,14,.5,n,' mm'], tiltH=n=>['Tilt at C2–3, kyphosis +',-30,30,1,n,'°'];
// ---- sacrum: break lines beside, through or inside the row of foramina ----
const line=(top,y)=>y>-25?17+(top-17)*(y+25)/38:17+.14*(y+25);
const lat=top=>(x,y)=>(top===30?30:line(top,y))-x;
const halfUp=(d)=>({t:[d*.3,d,-d*.2]});
const oneSide=(v,d)=>({latL:halfUp(d),hipL:halfUp(d)});
const low=c=>[{id:'low',g:(x,y,z)=>y*.916+z*.4+c}];
const upper={id:'cen',g:(x,y,z)=>max(abs(x)-line(29,y),-(y*.916+z*.4+50))};
const uShape=(v,d,a)=>{const m={t:[0,d*.35,-d],r:[-a,0,0],o:[0,-32,-16]};return {cen:{},rest:m,hipL:m,hipR:m,coc:m,sym:m};};
const upL=n=>['Upward shift of the left side',0,25,1,n,' mm'];

const T={
 // ---------- C1 ----------
 J1:{code:'Type 1',name:'Front arch only',at:'C1',group:'Gehweiler types',ao:'AO IIA',why:'ring',refs:[28,29],
  desc:'Break through the front arch alone. It matches Jefferson type 1.',care:'Usually stable. A hard collar for 6 weeks is recommended.',d:['Forward shift of the piece',0,8,.5,1.5,' mm'],cut:()=>[front(8)],move:(v,d)=>({ant:{t:[0,0,d]}})},
 J2:{code:'Type 2',name:'Back arch only',at:'C1',group:'Gehweiler types',ao:'AO IIA',why:'ring',refs:[28,29],
  desc:'Break through the back arch alone, usually on both sides. It matches Jefferson type 2.',care:'Usually stable. A hard collar for 6 weeks is recommended.',d:['Backward shift of the piece',0,10,.5,2,' mm'],cut:()=>[rear],move:(v,d)=>({post:{t:[0,-d*.2,-d]}})},
 J3a:{code:'Type 3a',name:'Jefferson burst, transverse ligament intact',at:'C1',group:'Gehweiler types',ao:'AO IIA',why:'ring',tal:'whole',refs:[28,29],
  desc:'Breaks through the front and back arches, and the lateral masses spread. The transverse ligament holds. '+SPENCE,care:'Treated as stable: a hard collar, with close follow-up for spreading, non-union or C1–2 instability.',d:over(3),cut:burst(),move:burstMove},
 J3b:{code:'Type 3b, Dickman I',name:'Jefferson burst, ligament torn in its substance',at:'C1',group:'Gehweiler types',ao:'AO IIB',why:'ring',tal:'torn',refs:[28,29,30],
  desc:'The same burst, with the transverse ligament torn through its middle. '+SPENCE,care:'Unstable. A ligament torn in its substance is not expected to heal without internal fixation. C1–2 fusion is recommended; some newer studies support fixing C1 alone.',d:over(9),cut:burst(),move:burstMove},
 J3c:{code:'Type 3b, Dickman II',name:'Jefferson burst, ligament pulled off with bone',at:'C1',group:'Gehweiler types',ao:'AO IIB',why:'ring',tal:'chip',refs:[28,29,30],
  desc:'The same burst, with the ligament pulled off the lateral mass on a piece of bone. '+SPENCE,care:'Unstable. In one series a rigid brace alone healed 74% of bony avulsions. If the piece has moved little, the German society suggests fixing C1 alone, or a halo for 6 to 12 weeks. If it is badly displaced, C1–2 fusion is recommended.',d:over(8),cut:burst(true),move:burstMove},
 J4:{code:'Type 4',name:'Lateral mass',at:'C1',group:'Gehweiler types',ao:'AO IIA',why:'ring',refs:[28,29],
  desc:'Break through one lateral mass, little displaced.',care:'Most are treated in a hard collar. Check the vertebral artery if the break reaches its foramen.',d:['Outward shift of the piece',0,10,.5,1,' mm'],cut:()=>[{id:'mass',g:(x,y,z)=>max(9-x,-(z*.85+(x-18)*.5+1.5))}],move:(v,d)=>({mass:{t:[d*.8,0,d*.5]}})},
 J4s:{code:'Type 4, sagittal split',name:'Lateral mass split front to back',at:'C1',group:'Gehweiler types',ao:'AO IIA',why:'ring',refs:[28,29],
  desc:'A large outer piece of the lateral mass is split off both arches. The occipital condyle can sink into the gap.',care:'Regarded as unstable. Without surgery the piece often drifts outwards, with neck pain and a tilted head. Fixing C1 alone may be enough.',d:['Outward shift of the piece',0,12,.5,4,' mm'],cut:()=>[{id:'mass',g:(x,y,z)=>17.5-x+.12*z}],move:(v,d)=>({mass:{t:[d,-d*.12,0]}})},
 J5:{code:'Type 5',name:'Transverse process only',at:'C1',group:'Gehweiler types',ao:'AO IIA',why:'ring',refs:[28,29],
  desc:'Break through the transverse process alone.',care:'Stable. A hard collar for 6 weeks is recommended, and the vertebral artery should be checked with CT or MR angiography.',d:['Outward shift of the piece',0,8,.5,1.5,' mm'],cut:()=>[{id:'tp',g:x=>27-x}],move:(v,d)=>({tp:{t:[d,-d*.3,0]}})},
 JT:{c12:1,code:'Ligament only',name:'Transverse ligament torn, no fracture',at:'C1',group:'C1–2 joint injuries',ao:'AO IIB',why:'joint',tal:'torn',refs:[28,29,30],
  desc:'The transverse ligament is torn but C1 is not broken. More than 3 mm between the front arch and the peg on bending films points to instability.',care:'A tear in the substance of the ligament is not expected to heal by itself, so early surgery is advised. In the same series a rigid brace healed 74% of bony avulsions.',d:['Extra gap in front of the peg',0,10,.5,4,' mm'],move:(v,d)=>({self:{t:[0,0,d]}})},
 JC:{code:'Dislocation',name:'C1 shifted on C2',at:'C1',group:'C1–2 joint injuries',ao:'AO IIC',why:'joint',tal:'torn',refs:[29],
  desc:'C1 has moved bodily on C2, in any direction. AO type C means displacement or translation.',care:'Unstable. The source used here classifies the injury but gives no treatment plan.',d:['Forward shift of C1',-10,16,.5,8,' mm'],a:['Turn of C1, towards the right +',-45,45,1,0,'°'],move:(v,d,a)=>({self:{t:[0,0,d],r:[0,-a,0],o:[0,0,3]}})},
 // ---------- C2 ----------
 D1:{code:'Type I',name:'Tip of the peg',at:'C2',group:'Peg: Anderson and D’Alonzo, with Grauer',ao:'AO IIIA',why:'peg',refs:[29,31,33],
  desc:'The tip is pulled off by an alar ligament. It is very rare.',care:'Alone, a hard collar for 6 to 8 weeks. It can be the only sign of a dislocation between skull and C1, so look for that first.',d:['Shift of the tip',0,8,.5,1.5,' mm'],cut:()=>[{id:'tip',g:(x,y,z)=>(17.6-.5*x-y)/1.12}],move:(v,d)=>({tip:{t:[d*.5,d,0]}})},
 D2a:{c12:1,code:'Type IIA',name:'Base of the peg, level and undisplaced',at:'C2',group:'Peg: Anderson and D’Alonzo, with Grauer',ao:'AO IIIA',why:'peg',refs:[31,32,33,36],
  desc:'A level break at the base, with less than 1 mm of shift and no comminution.',care:'May be treated in a hard collar if stable on moving films. Base fractures carry a risk of non-union, higher with age.',d:slipD(0),a:tiltD(0),cut:dens(0),move:densMove},
 D2b:{c12:1,code:'Type IIB',name:'Base of the peg, sloping down and back, or displaced',at:'C2',group:'Peg: Anderson and D’Alonzo, with Grauer',ao:'AO IIIA to IIIC',why:'peg',refs:[31,32,33,36],
  desc:'The break slopes from the front above to the back below, or is level with more than 1 mm of shift.',care:'The slope suits a front (anterior) screw if bone is good and the peg can be reduced. Shift above 5 mm, tilt, older age and comminution raise the risk of non-union.',d:slipD(-4),a:tiltD(-8),cut:dens(.55),move:densMove},
 D2c:{c12:1,code:'Type IIC',name:'Base of the peg, sloping down and forward, or comminuted',at:'C2',group:'Peg: Anderson and D’Alonzo, with Grauer',ao:'AO IIIA to IIIC',why:'peg',refs:[31,32,33,36],
  desc:'The break slopes from the back above to the front below, or its base is comminuted.',care:'A front screw does not hold this slope well, so fixation from behind at C1–2 is preferred when surgery is chosen.',d:slipD(3.5),a:tiltD(10),cut:()=>[{id:'crumb',g:(x,y,z)=>Math.hypot(x+2.5,(y-8.8)*1.2,z-5)-3.4},...dens(-.55)()],move:densMove},
 D3:{code:'Type III',name:'Through the base into the body of C2',at:'C2',group:'Peg: Anderson and D’Alonzo, with Grauer',ao:'AO IIIA to IIIC',why:'peg',refs:[31,33,36],
  desc:'The break runs down into the body and often into the C1–2 joints. It is also called a horizontal upper body fracture (Benzel type 3).',care:'Heals better than type II. If undisplaced and stable, a hard collar. Surgery is considered when it is displaced or unstable.',d:slipD(2),a:tiltD(4),cut:()=>[{id:'dens',g:(x,y,z)=>max(1.5+.022*x*x-y,-9.5-z)}],move:densMove},
 H1:{code:'Type I',name:'Hairline break of the arch',at:'C2',group:'Hangman’s: Levine and Edwards',ao:'AO IIIA',why:'pars',refs:[34,35,36],
  desc:'Break through both sides of the arch, with less than 3 mm of slip and no tilt. The C2–3 disc and front ligament are intact.',care:'Stable. A rigid collar, with films to rule out later slip.',d:slipH(1.5),a:tiltH(0),cut:arch,move:hang([0,-8,0])},
 H2:{code:'Type II',name:'Slip and tilt, disc and front ligament torn',at:'C2',group:'Hangman’s: Levine and Edwards',ao:'AO IIIB',why:'pars',refs:[34,35,36,37],
  desc:'More than 3 mm of slip with clear tilt. Levine and Edwards traced it to extension followed by severe flexion, so it is drawn in kyphosis. The German society describes the tilt as lordotic, over 11°, with the front ligament torn. Set the slider to match the scan.',care:'Published advice differs. Levine and Edwards used traction then a halo vest, and two reviews support care without surgery. The German society recommends surgery, usually C2–3 fusion from the front.',d:slipH(5),a:tiltH(12),cut:arch,move:hang([0,-8,0])},
 H2a:{code:'Type IIa',name:'Severe tilt, little slip',at:'C2',group:'Hangman’s: Levine and Edwards',ao:'AO IIIB',why:'pars',refs:[34,35,36,37],
  desc:'Marked kyphosis hinging on the front ligament, with the back of the disc torn. One review also labels it AO IIIC.',care:'Avoid traction, which increases the displacement. Reduce in gentle extension. The German society then recommends a brace if reduction holds; two reviews favour surgery, because fewer than half healed without it.',d:slipH(1.5),a:tiltH(16),cut:arch,move:hang([0,-8,8])},
 H3:{code:'Type III',name:'Arch break with C2–3 facet dislocation',at:'C2',group:'Hangman’s: Levine and Edwards',ao:'AO IIIC',why:'pars',refs:[34,35,36],
  desc:'The arch is broken and one or both C2–3 facet joints are dislocated.',care:'Grossly unstable. Surgery is recommended. The dislocation has to be reduced, from behind if closed reduction fails.',d:slipH(6),a:tiltH(12),cut:arch,move:hang([0,-8,0],true)},
 HX:{code:'Atypical',name:'One side through the arch, the other through the back of the body',at:'C2',group:'Hangman’s: Levine and Edwards',ao:'AO IIIA to IIIC',why:'pars',refs:[35],
  desc:'An uneven break. The back wall of the body can stay with the arch, so the cord may be squeezed if C2 slips forward.',care:'No agreed classification. Treatment depends on the displacement, the C2–3 disc and the front ligament.',d:slipH(2.5),a:tiltH(0),cut:()=>[{id:'arch',g:(x,y,z)=>{const t=max(0,min(1,(x+6)/12));return t*pars(x,y,z)+(1-t)*(z+4);}}],move:hang([0,-8,0])},
 X1:{code:'Benzel type 1',name:'Body, front and back halves apart',at:'C2',group:'Body of C2: Benzel',ao:'AO IIIA',why:'body2',refs:[29,36],
  desc:'An upright break across the body, separating front from back.',care:'Nearly all healed without surgery in the published series.',d:['Shift of the front piece',0,8,.5,1.5,' mm'],cut:()=>[{id:'fr',g:(x,y,z)=>-3.6-z+.1*y}],move:(v,d)=>{const m={t:[0,0,d]};return {fr:m,up:m};}},
 X2:{code:'Benzel type 2',name:'Body, split to one side of the midline',at:'C2',group:'Body of C2: Benzel',ao:'AO IIIA',why:'body2',refs:[29,36],
  desc:'An upright break running front to back, separating one side.',care:'Nearly all healed without surgery in the published series. Displacement or comminution of the joint may change that.',d:['Outward shift of the piece',0,8,.5,1.5,' mm'],cut:()=>[{id:'side',g:(x,y,z)=>max(6-x,-12-z)}],move:(v,d)=>({side:{t:[d,-d*.3,0]}})},
 // ---------- C3 to L5 ----------
 A0:{code:'A0',name:'Spinous or transverse process',at:'sub',group:'Drawn only',ao:'AO A0',why:'minor',refs:[38,39,11,40],
  desc:'A minor break that does not affect stability. A bruise in the body seen only on MRI is also A0. In the neck the spinous process is drawn here, elsewhere a transverse process.',care:'Treated without surgery: early movement and pain relief.',d:['Shift of the piece',0,12,.5,3,' mm'],
  cut:v=>{const b=v.d/2;if(v.reg==='c')return [{id:'tip',g:(x,y,z)=>z+b+(v.n==='C7'?29:21.5)}];const px=v.cw+v.pw/2,tx=v.reg==='l'?v.w/2+17:v.n==='T12'?v.w/2+4:v.w/2+11,c=(px+tx)/2+1;return [{id:'tip',g:(x,y,z)=>max(c-x,z+b+8)}];},
  move:(v,d)=>({tip:{t:v.reg==='c'?[0,-d,-d*.3]:[d*.6,-d*.8,0]}})},
 F1:{code:'F1',name:'Small facet fracture, undisplaced',at:'neck',group:'Drawn only',ao:'AO F1',why:'facet',bl:true,refs:[38,39],
  desc:'The piece is under 1 cm and under 40% of the lateral mass, and has not moved.',care:'Stable. A collar if needed, with films at 6 weeks to look for a later slip.',d:['Shift of the piece',0,8,.5,.5,' mm'],
  cut:(v,two)=>sides(two,'fc',(x,y,z)=>max(v.h/2+2.4-y+.35*(z+v.d/2+7),v.cw-4-x)),move:(v,d)=>both('fc',{t:[d*.3,d*.5,d*.6]})},
 F2:{code:'F2',name:'Large or displaced facet fracture',at:'neck',group:'Drawn only',ao:'AO F2',why:'facet',bl:true,refs:[38,39],
  desc:'The piece is over 1 cm, over 40% of the lateral mass, or displaced.',care:'Potentially unstable and usually part of a B or C injury, which then guides treatment. The piece may press on the nerve root.',d:['Shift of the piece',0,10,.5,3.5,' mm'],
  cut:(v,two)=>sides(two,'fc',(x,y,z)=>max(v.h/2-2.6-y+.35*(z+v.d/2+7),v.cw-4-x,z+v.d/2)),move:(v,d)=>both('fc',{t:[d*.2,d*.4,d],r:[14,0,0],o:[v.cw+5,v.h/2,-v.d/2-7]})},
 F3:{code:'F3',name:'Floating lateral mass',at:'neck',group:'Drawn only',ao:'AO F3',why:'facet',bl:true,refs:[38,39],
  desc:'The pedicle and lamina on the same side are both broken, so the lateral mass is loose.',care:'Usually part of an unstable injury that can involve the levels above and below; both should then be included in the fixation.',d:['Outward shift of the lateral mass',0,8,.5,2,' mm'],a:['Forward turn of the lateral mass',0,45,1,15,'°'],
  cut:(v,two)=>sides(two,'lm',(x,y,z)=>max(v.cw-.3-x,z+v.d/2+1.6)),move:(v,d,a)=>both('lm',{t:[d,0,0],r:[a,0,0],o:[v.cw+5,0,-v.d/2-10]})},
 F4:{code:'F4',name:'Subluxed, perched or dislocated facet',at:'neck',group:'Drawn only',ao:'AO F4',why:'facet',bl:true,refs:[38,39],
  desc:'The facet of the vertebra above has lost over half its contact, or is perched or locked in front. The level chosen here is the lower of the two.',care:'A sign of a B or C injury, so unstable. The German society recommends urgent reduction and surgical stabilisation. To calculate a construct for a complete dislocation, the nearest type is C.',d:['Forward shift of the vertebra above',0,14,.5,6,' mm'],a:['Tilt of the vertebra above, kyphosis +',-5,30,1,8,'°'],
  move:(v,d,a,two)=>({up:two?{t:[0,1.5,d],r:[a,0,0],o:[0,v.h/2,0]}:{t:[0,1,d*.6],r:[a*.6,-1.8*d,0],o:[0,v.h/2,0]}})},
 // ---------- sacrum ----------
 SA1:{code:'A1',name:'Coccyx, or ligament pulled off with bone',at:'S1',group:'A: below the sacroiliac joints',ao:'AO sacral A1',why:'tail',refs:[41],
  desc:'A coccyx injury, or a small piece pulled off the lower edge of the sacrum by a ligament. Surgeons agreed poorly on this type (κ 0.20).',care:'Does not affect the stability of the pelvis or spine.',d:['Shift of the piece',0,12,1,4,' mm'],a:['Forward tilt of the coccyx',0,60,1,25,'°'],cut:()=>[{id:'chip',g:(x,y)=>max(10-x,y+66)}],move:(v,d,a)=>({chip:{t:[d,-d*.6,0]},coc:{r:[-a,0,0],o:[0,-88,-34]}})},
 SA2:{code:'A2',name:'Crosswise break, undisplaced',at:'S1',group:'A: below the sacroiliac joints',ao:'AO sacral A2',why:'tail',refs:[41],
  desc:'A crosswise break below the sacroiliac joints that has not moved.',care:'Does not affect the stability of the pelvis or spine.',cut:()=>low(66),move:()=>({low:{}})},
 SA3:{code:'A3',name:'Crosswise break, displaced',at:'S1',group:'A: below the sacroiliac joints',ao:'AO sacral A3',why:'tail',refs:[41],
  desc:'A crosswise break below the sacroiliac joints that has moved.',care:'Does not affect the stability of the pelvis or spine, but the sacral nerve roots should be examined.',d:['Forward shift of the lower piece',0,20,1,8,' mm'],a:['Forward tilt of the lower piece',0,60,1,20,'°'],cut:()=>low(66),move:(v,d,a)=>{const m={t:[0,0,d],r:[-a,0,0],o:[0,-60,-27]};return {low:m,coc:m};}},
 SB1:{code:'B1',name:'Lengthwise break into the canal',at:'S1',group:'B: back of the pelvic ring',ao:'AO sacral B1',why:'sacrum',refs:[41],
  desc:'A lengthwise break near the midline that enters the spinal canal.',care:'The back of the pelvic ring may be unstable; the link between spine and pelvis is kept.',d:upL(2),cut:()=>[{id:'latL',g:x=>3.5-x}],move:oneSide},
 SB2:{code:'B2',name:'Lengthwise break through the ala',at:'S1',group:'B: back of the pelvic ring',ao:'AO sacral B2',why:'sacrum',refs:[41],
  desc:'A lengthwise break to the outside of the foramina and canal.',care:'The back of the pelvic ring may be unstable; the link between spine and pelvis is kept.',d:upL(5),cut:()=>[{id:'latL',g:lat(30)}],move:oneSide},
 SB3:{code:'B3',name:'Lengthwise break through the foramina',at:'S1',group:'B: back of the pelvic ring',ao:'AO sacral B3',why:'sacrum',refs:[41],
  desc:'A lengthwise break through the foramina that spares the canal. The foramina are not drawn in this simplified sacrum.',care:'The back of the pelvic ring may be unstable; the link between spine and pelvis is kept. Examine the sacral nerve roots.',d:upL(5),cut:()=>[{id:'latL',g:lat(29)}],move:oneSide},
 SC0:{code:'C0',name:'U-shaped break, undisplaced',at:'S1',group:'C: between spine and pelvis',ao:'AO sacral C0',why:'sacrum',refs:[41],
  desc:'Lengthwise breaks on both sides joined by a crosswise one, not displaced.',care:'In the group that makes the link between spine and pelvis unstable, but the mildest of it.',cut:()=>[upper],move:()=>({})},
 SC1:{code:'C1',name:'Lengthwise break inside the S1 facet',at:'S1',group:'C: between spine and pelvis',ao:'AO sacral C1',why:'sacrum',refs:[41],
  desc:'A lengthwise break to the inner side of the S1 facet. The facet goes with the outer piece and is no longer continuous with the middle of the sacrum.',care:'The link between spine and pelvis may be unstable.',d:upL(6),cut:()=>[{id:'latL',g:lat(15)}],move:oneSide},
 SC2:{code:'C2',name:'Lengthwise breaks on both sides, no crosswise break',at:'S1',group:'C: between spine and pelvis',ao:'AO sacral C2',why:'sacrum',refs:[41],
  desc:'Complete lengthwise breaks on both sides without a crosswise one.',care:'The link between spine and pelvis is unstable.',d:['Upward shift of the pelvis',0,25,1,6,' mm'],cut:()=>sides(true,'lat',lat(29)),move:(v,d)=>({...both('lat',{t:[0,d,-d*.2]}),...both('hip',{t:[0,d,-d*.2]}),sym:{t:[0,d,-d*.2]}})},
 SC3:{code:'C3',name:'U-shaped break, displaced',at:'S1',group:'C: between spine and pelvis',ao:'AO sacral C3',why:'sacrum',refs:[41],
  desc:'Lengthwise breaks on both sides joined by a crosswise one, displaced. The spine and upper sacrum are cut off from the pelvis.',care:'The link between spine and pelvis is unstable, and injury to the sacral roots is common.',d:['Forward shift of the upper sacrum',0,25,1,9,' mm'],a:['Forward tilt of the upper sacrum',0,60,1,18,'°'],cut:()=>[upper],move:uShape}
};
for(const k in T){T[k].na=true;T[k].why=WHY[T[k].why];if(T[k].tal===undefined)T[k].tal=T[k].at==='C1'?'whole':'';}
// starting amounts of shift and tilt
const start=k=>{const t=T[k];return t&&{d:t.d?t.d[4]:0,a:t.a?t.a[4]:0,bl:false};};
const at=n=>n==='C1'||n==='C2'||n==='S1'?Object.keys(T).filter(k=>T[k].at===n):n==='C0'?[]:Object.keys(T).filter(k=>T[k].at==='sub'||(T[k].at==='neck'&&n[0]==='C'));
root.Fractures={T,start,at,FIRST:{C1:'J3a',C2:'D2b',S1:'SB2'}};
if(typeof module!=='undefined')module.exports=root.Fractures;
})(typeof window!=='undefined'?window:globalThis);
