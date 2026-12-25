/* Spine fixation studio: established ways to treat each fracture, from the front, the back, both or without surgery.
   Text and what to draw. The label (often, alternative, avoid) is this app's reading of the cited sources, not a guideline. No calculation here. */
(function(root){
'use strict';
const ROUTE={none:'Without surgery',front:'From the front',back:'From the back',both:'Front and back (360°)'};
const RANK=['Usually avoided','Alternative','Often used'];
const VA='Vertebral artery close to the screw. Check it on CT angiography; the path shown here is generic.';
/* draw: lv = screws at named levels and their type; rel = [levels above, levels below, screws in the broken level];
   t = screw type wherever the level has it; sup = disc cage or body replacement; plate; ex = special implants; nodraw = why it is not drawn */
const A={
 // ---------- without surgery ----------
 collar:{route:'none',name:'Hard collar',desc:'Rigid collar, usually 6 to 12 weeks, with repeat films.',when:'Stable break, no nerve injury.',avoid:'Unstable or displaced injury, or loss of position on follow-up films.',refs:[33,39],draw:{}},
 halo:{route:'none',name:'Halo vest',desc:'Ring fixed to the skull and joined to a vest, for about 6 to 12 weeks.',when:'Unstable upper neck break that lines up well, when surgery is unwanted or risky.',avoid:'Older or frail patients tolerate it poorly. It does not hold a torn transverse ligament well enough to replace fusion.',refs:[29,33],draw:{}},
 brace:{route:'none',name:'Brace or early movement',desc:'Pain relief and walking early, with or without a brace, and repeat standing films.',when:'Back ligaments intact, no nerve injury, little angulation.',avoid:'Torn back ligaments, nerve injury, or angulation that increases on standing.',refs:[40],draw:{}},
 pelvis0:{route:'none',name:'Protected weight-bearing',desc:'Pain relief, limited loading and repeat films.',when:'Undisplaced break with a stable pelvic ring and no nerve root injury.',avoid:'Displacement, an unstable ring or root compression.',refs:[41],draw:{}},
 // ---------- C1 ----------
 c1fix:{route:'back',name:'C1 alone: lateral mass screws and a bar',desc:'Screws in both lateral masses, pulled together by a bar behind the arch. C1–2 rotation is kept.',when:'Burst or split lateral mass that has spread, when the wish is to avoid fusion.',avoid:'Large C1–2 shift, or a comminuted lateral mass that cannot hold a screw. Its use when the ligament is torn is still debated.',refs:[29,60],draw:{lv:{C1:''},ex:['c1bar']}},
 c1front:{route:'front',name:'C1 alone: plate through the mouth',desc:'A plate across the front arch placed through the mouth.',when:'Used in a few centres to close the front of the ring directly.',avoid:'Needs a transoral approach and special plates.',refs:[61],draw:{nodraw:'The transoral plate is not drawn.'}},
 // ---------- C1-2 from behind ----------
 harms:{route:'back',name:'C1 lateral mass and C2 pedicle screws',desc:'Screws and rods on both sides (Goel and Harms).',when:'Unstable C1–2 injury or a base-of-peg break that needs fusion. C1 can be reduced after the screws are in.',avoid:'Narrow C2 pedicle or a high vertebral artery on that side. Loses most neck rotation.',refs:[42,59],draw:{lv:{C1:'',C2:''}}},
 c12pars:{route:'back',name:'C1 lateral mass and C2 pars screws',desc:'As above, with a shorter C2 screw that stops below the vertebral artery.',when:'The C2 pedicle is too narrow for a screw.',avoid:'Weakest of the C2 screws when pulled out in cadavers.',refs:[45,42],draw:{lv:{C1:'',C2:'pars'}}},
 c12lam:{route:'back',name:'C1 lateral mass and C2 laminar screws',desc:'Two crossing screws in the C2 laminae, joined to C1.',when:'A high or medial vertebral artery rules out pedicle and transarticular screws.',avoid:'Broken or thin laminae. With a broken peg it resisted side bending less well than pedicle screws.',refs:[43,45],draw:{lv:{C1:'',C2:'lam'}}},
 c12ta:{route:'back',name:'C1–2 transarticular screws (Magerl)',desc:'One screw on each side from C2 through the joint into C1, usually with bone graft and a cable or hook behind.',when:'C1–2 lines up and the artery is out of the way. 72 of 75 patients fused in one series.',avoid:'C1–2 cannot be reduced first, or the vertebral artery is high or medial, in up to 1 in 5 patients. '+VA,refs:[46,43],draw:{lv:{C2:'ta'}}},
 c12front:{route:'front',name:'C1–2 joint screws from the front',desc:'Two screws from the front of C2 up into the C1 lateral masses.',when:'Fusion is needed but surgery from behind is not possible.',avoid:'Less common. Swallowing trouble is possible.',refs:[58],draw:{nodraw:'Front C1–2 joint screws are not drawn.'}},
 occ:{route:'back',name:'Occiput to C2 fusion',desc:'Plate and screws in the occiput joined to C2.',when:'Dislocation between skull and C1, or a C1 too broken to hold screws.',avoid:'C1–2 fixation would do: this also loses nodding.',refs:[29,33],draw:{lv:{C0:'',C2:''}}},
 occ3:{route:'back',name:'Occiput to C3 fusion',desc:'As occiput to C2, with one more level for hold.',when:'C2 also broken, or bone poor.',avoid:'A shorter fixation would hold.',refs:[33],draw:{lv:{C0:'',C2:'',C3:''}}},
 // ---------- peg ----------
 odo:{route:'front',name:'One front screw up the peg',desc:'A lag screw from the front lower edge of C2 to the tip. C1–2 rotation is kept.',when:'Level or down-and-back slope, good bone, transverse ligament intact, and the peg can be lined up.',avoid:'Slope down and forward, comminution, poor bone, a torn ligament, an old break, or a barrel chest. More non-union and swallowing trouble in older patients.',refs:[59,32,58],draw:{ex:['odo1']}},
 odo2:{route:'front',name:'Two front screws up the peg',desc:'Two parallel screws.',when:'As for one screw, in a peg wide enough for both.',avoid:'A narrow peg. Otherwise as for one screw.',refs:[59],draw:{ex:['odo2']}},
 odoboth:{route:'both',name:'Peg screw and C1–2 fusion',desc:'A front screw plus fixation from behind.',when:'Rare: some breaks of both C1 and C2, or after one operation has failed.',avoid:'One approach would hold. Screws from behind usually do.',refs:[59],draw:{lv:{C1:'',C2:'pars'},ex:['odo1']}},
 // ---------- hangman ----------
 hlag:{route:'back',name:'C2 pedicle screws across the break',desc:'A screw through each broken pedicle, no rods. The break closes and no joint is fused.',when:'The break has moved but the C2–3 disc is sound.',avoid:'C2–3 disc torn or facets dislocated: it does not hold that joint. '+VA,refs:[35,36],draw:{lv:{C2:''}}},
 h23front:{route:'front',name:'C2–3 disc removal, cage and plate',desc:'Fuses the torn disc only.',when:'C2–3 disc and front ligament torn, with slip or tilt. The German society usually prefers this in type II.',avoid:'Locked C2–3 facets that need reducing from behind.',refs:[35,58],draw:{sup:'disc',plate:true}},
 h23back:{route:'back',name:'C2 pedicle and C3 lateral mass screws',desc:'Rods join C2 to C3 on both sides.',when:'Dislocated C2–3 facets that need opening from behind, or a break that needs closing as well.',avoid:'Disc material pressing on the cord from in front. '+VA,refs:[35,36],draw:{lv:{C2:'',C3:''}}},
 h13back:{route:'back',name:'C1 to C3 fixation',desc:'C1 and C3 lateral mass screws, skipping C2.',when:'C2 cannot hold screws.',avoid:'C2–3 fixation is possible: this also loses neck rotation.',refs:[36],draw:{lv:{C1:'',C3:''}}},
 h360:{route:'both',name:'C2–3 from front and back',desc:'Disc cage and plate, with C2 and C3 screws.',when:'Dislocated facets with a torn disc, or poor bone.',avoid:'One approach holds.',refs:[35,36],draw:{sup:'disc',plate:true,lv:{C2:'',C3:''}}},
 // ---------- C3 to C7 ----------
 acdf:{route:'front',name:'Disc removal, cage and plate',desc:'Removes the torn disc above this vertebra and fuses that one joint.',when:'Injury of disc and ligaments, or a facet dislocation that lines up again. A disc fragment can be taken off the cord.',avoid:'Broken facets on both sides, broken endplates, poor bone or a dislocation that cannot be reduced: add fixation from behind. A plate held less than screws from behind in cadavers.',refs:[64,65,52,53,69],draw:{sup:'disc',plate:true}},
 accf:{route:'front',name:'Body replacement, cage and plate',desc:'Removes the broken body and both discs, and bridges the gap.',when:'Burst or split body, above all with bone on the cord.',avoid:'Torn back ligaments or poor bone, when used alone.',refs:[39,54,57],draw:{sup:'cage',plate:true}},
 lm1:{route:'back',name:'Lateral mass screws, 1 above and 1 below',desc:'Screws and rods. Pedicle screws are used from C7 down.',when:'Facet dislocation, or torn back ligaments with a sound body in front.',avoid:'Disc or bone pressing on the cord from in front, or a body too broken to carry load.',refs:[39,53,56],draw:{rel:[1,1,0]}},
 lm2:{route:'back',name:'Lateral mass screws, 2 above and 2 below',desc:'Longer fixation.',when:'Fracture-dislocation, poor bone or a stiff (ankylosed) spine.',avoid:'A shorter one would hold: more joints are lost.',refs:[39],draw:{rel:[2,2,0]}},
 cps:{route:'back',name:'Neck pedicle screws, 1 above and 1 below',desc:'About twice the pull-out strength of lateral mass screws.',when:'Very unstable injury or poor bone, in experienced hands with navigation.',avoid:'Narrow pedicles. '+VA,refs:[47,50],draw:{rel:[1,1,0],t:'ped'}},
 tfs:{route:'back',name:'Transfacet screws',desc:'One screw on each side through the joint above and the joint below, without rods.',when:'Mostly added to a front plate.',avoid:'Broken facets. In a cadaver test it held flexion and extension less well than lateral mass rods.',refs:[49,51],draw:{facet:true}},
 n360d:{route:'both',name:'Disc cage and plate, with lateral mass screws',desc:'Front fusion of the torn joint plus screws 1 above and 1 below.',when:'Dislocation with broken facets, poor bone, or a cord that needs freeing in front.',avoid:'One approach holds: longer surgery with two wounds.',refs:[56,52,64],draw:{sup:'disc',plate:true,rel:[1,1,0]}},
 n360c:{route:'both',name:'Body replacement and plate, with lateral mass screws',desc:'Replaces the body and holds front and back.',when:'Burst body with torn back ligaments, a fracture-dislocation or poor bone.',avoid:'Back ligaments are intact and a front plate holds.',refs:[54,57],draw:{sup:'cage',plate:true,rel:[1,1,0]}},
 // ---------- C7 itself ----------
 c7ped:{route:'back',name:'With C7 pedicle screws',desc:'C5 and C6 lateral mass, C7 pedicle and T1 pedicle screws.',when:'C7 pedicles are intact and wide enough. The stiffest C7 anchor in a computer study.',avoid:'Broken or narrow C7 pedicles.',refs:[48,44],draw:{lv:{C6:'',C5:'',T1:'',C7:''}}},
 c7mass:{route:'back',name:'With C7 lateral mass screws',desc:'C5 to C7 lateral mass and T1 pedicle screws.',when:'The pedicle cannot be used and the lateral mass is thick enough.',avoid:'The C7 lateral mass is often thin. The least stiff C7 anchor in the same study.',refs:[48],draw:{lv:{C6:'',C5:'',T1:'',C7:'mass'}}},
 c7lam:{route:'back',name:'With C7 laminar screws',desc:'Crossing screws in the C7 laminae.',when:'Pedicle and lateral mass both unsuitable. Pull-out close to pedicle screws in cadavers.',avoid:'Broken laminae, or a laminectomy planned at C7.',refs:[44,48],draw:{lv:{C6:'',C5:'',T1:'',C7:'lam'}}},
 c7facet:{route:'back',name:'With C7 to T1 transfacet screws',desc:'Screws through the C7–T1 joints, joined to C5 and C6.',when:'A backup anchor when the C7 facets are intact.',avoid:'Broken C7 or T1 facets.',refs:[49],draw:{lv:{C6:'',C5:'',C7:'facet'}}},
 // ---------- T1 to L5 ----------
 short:{route:'back',name:'Short fixation, 1 above and 1 below',desc:'Pedicle screws and rods, open.',when:'Good bone, and a body that still carries load.',avoid:'Load sharing score of 7 or more, dislocation or poor bone.',refs:[40,55],draw:{rel:[1,1,0]}},
 index:{route:'back',name:'Short fixation with screws in the broken level',desc:'As short fixation, with two more screws.',when:'The broken pedicles are intact: stiffer without fixing more joints.',avoid:'Broken pedicles.',refs:[40],draw:{rel:[1,1,1]}},
 perc:{route:'back',name:'Through the skin (percutaneous)',desc:'The same screws through small cuts, without fusion. The model gives it the same result as short fixation.',when:'No need to open the canal. Reviews found less infection, shorter surgery and similar alignment.',avoid:'Canal must be opened, or the dislocation reduced directly.',refs:[63],draw:{rel:[1,1,0]}},
 long:{route:'back',name:'Long fixation, 2 above and 2 below',desc:'Pedicle screws and rods.',when:'Fracture-dislocation, thoracic break, comminuted body or poor bone.',avoid:'A shorter one would hold, above all in the mobile low lumbar spine.',refs:[40],draw:{rel:[2,2,0]}},
 long3:{route:'back',name:'Very long fixation, 3 above and 3 below',desc:'Pedicle screws and rods.',when:'Stiff (ankylosed) spine or very poor bone.',avoid:'Normal, mobile spine.',refs:[40],draw:{rel:[3,3,0]}},
 cem:{route:'back',name:'Cement in the body, with short fixation',desc:'Cement (vertebroplasty or kyphoplasty) in the broken body. The model draws it with screws 1 above and 1 below.',when:'Poor bone, back wall intact. Cement alone is used for painful wedge fractures.',avoid:'Broken back wall that could let cement into the canal; young patients.',refs:[40],draw:{sup:'cement',rel:[1,1,0]}},
 tfront:{route:'front',name:'Body replacement with side plate',desc:'Through the chest or flank: removes the body and bridges the gap. From T1 to T3 the plate sits on the front.',when:'Bone on the cord, back ligaments intact, good bone.',avoid:'Torn back ligaments or dislocation: in cadavers front fixation alone was the least stiff.',refs:[55],draw:{sup:'cage',plate:true}},
 t360:{route:'both',name:'Short fixation behind, body replacement in front',desc:'Screws 1 above and 1 below, then a cage. Usually no plate is added.',when:'Comminuted body that cannot carry load (load sharing score 7 or more). Trials found less late loss of correction.',avoid:'Those trials found more blood loss and longer surgery, with no difference in pain or function.',refs:[62,55,40],draw:{sup:'cage',rel:[1,1,0]}},
 t360p:{route:'both',name:'Short fixation behind, cage and plate in front',desc:'The stiffest of the four in a cadaver burst model.',when:'Very unstable injury or failed earlier fixation.',avoid:'Screws and a cage already hold.',refs:[55],draw:{sup:'cage',plate:true,rel:[1,1,0]}},
 tback360:{route:'both',name:'All from behind: long fixation and cage past the cord',desc:'The body is removed and a cage placed from behind, so there is one wound.',when:'Fracture-dislocation with bone on the cord, or a chest unfit for a front approach.',avoid:'Low lumbar levels, where the nerve roots are in the way. More bleeding.',refs:[40],draw:{sup:'cage',rel:[2,2,0]}},
 // ---------- sacrum ----------
 is:{route:'back',name:'Iliosacral screws',desc:'One long screw on each side from the hip bone into the S1 body, through the skin.',when:'Undisplaced or reduced break at the back of the pelvic ring.',avoid:'Displacement that cannot be reduced, or an unusual upper sacrum. Can injure the gluteal artery or the nerve roots.',refs:[68,66],draw:{ex:['is']}},
 sp2:{route:'back',name:'Lumbopelvic fixation, S2-alar-iliac screws',desc:'L4 and L5 pedicle screws joined to screws from S2 across the joint into the hip bone.',when:'The spine has lost its link with the pelvis, or the ring is vertically unstable.',avoid:'Simple stable breaks. Wound problems and prominent metal are common in reviews.',refs:[66,67],draw:{lv:{L5:'',L4:''},ex:['s2ai']}},
 spi:{route:'back',name:'Lumbopelvic fixation, iliac screws',desc:'L4 and L5 pedicle screws joined to screws from the back of the iliac crest.',when:'As above, when the S2 path is broken.',avoid:'Thin skin over the crest: these heads are more prominent.',refs:[66,67],draw:{lv:{L5:'',L4:''},ex:['iliac']}},
 tri:{route:'back',name:'Triangular fixation',desc:'Lumbopelvic fixation plus iliosacral screws.',when:'Vertically unstable break that must resist both upward shift and rotation.',avoid:'As for each part alone.',refs:[66],draw:{lv:{L5:'',L4:''},ex:['iliac','is']}},
 ring:{route:'both',name:'Back fixation with the front of the pelvic ring',desc:'Iliosacral screws, with a plate or external frame at the front of the pelvis.',when:'The front of the ring is also broken or open.',avoid:'The front of the ring is stable.',refs:[41,66],draw:{ex:['is'],part:'Only the iliosacral screws are drawn, not the front plate or frame.'}},
 sdec:{route:'back',name:'Free the sacral nerve roots',desc:'Opening the back of the sacrum, sometimes with a small plate.',when:'Displaced piece with bladder, bowel or root loss.',avoid:'No nerve injury.',refs:[41],draw:{nodraw:'Sacral decompression is not drawn.'}}
};
// fracture -> approaches, as [id, label 0-2, note]
const c12=n=>[['harms',n],['c12pars',1],['c12lam',1],['c12ta',n>1?1:n]];
const LIST={
 J1:[['collar',2],['halo',1]],J2:[['collar',2]],J3a:[['collar',2],['halo',1],['c1fix',1],['c1front',1]],
 J3b:[...c12(2),['c1fix',1],['c1front',1],['halo',1],['occ',1],['c12front',1]],J3c:[['halo',2],['c1fix',2],['collar',1],...c12(1),['c1front',1],['occ',1]],
 J4:[['collar',2],['halo',1],['c1fix',1],['harms',1],['occ',1]],J4s:[['c1fix',2],['halo',1],...c12(1),['occ',1]],J5:[['collar',2]],
 JT:[...c12(2),['c12front',1],['halo',0,'Suits only a ligament pulled off with bone.'],['occ',0]],JC:[...c12(2),['occ',1],['halo',0],['c12front',1]],
 D1:[['collar',2],['occ',1,'Only if the skull is also loose on C1.']],D2a:[['collar',2],['halo',1],['odo',1],['odo2',1],...c12(1)],
 D2b:[['odo',2],['odo2',1],...c12(2),['collar',1,'Often chosen in frail older patients, accepting a higher risk of non-union.'],['halo',1],['c12front',1],['odoboth',1],['occ',0]],
 D2c:[...c12(2),['odo',0],['odo2',0],['collar',1],['halo',1],['c12front',1],['odoboth',0],['occ',1]],
 D3:[['collar',2],['halo',1],...c12(1),['odo',0,'The break lies in the body, below where the screw needs to grip.'],['occ3',1]],
 H1:[['collar',2],['halo',1]],H2:[['h23front',2],['halo',1],['collar',1],['hlag',0],['h23back',1],['h13back',1],['h360',1]],
 H2a:[['h23front',2],['h23back',2],['halo',1,'No traction: it opens this break.'],['hlag',0],['h13back',1],['h360',1]],
 H3:[['h23back',2],['h23front',1,'After the facets have been reduced.'],['h360',2],['h13back',1],['hlag',0],['halo',0]],
 HX:[['collar',1],['halo',1],['h23front',1],['h23back',1],['hlag',1],['h360',1]],
 X1:[['collar',2],['halo',2],['h23front',1],['h23back',1],['occ3',1]],X2:[['collar',2],['halo',1],...c12(1),['occ3',1]],
 F1:[['collar',2]],F2:[['collar',1],['acdf',2],['lm1',1],['n360d',1]],F3:[['lm1',2],['acdf',1],['n360d',1],['lm2',1],['cps',1]],
 F4:[['acdf',2],['lm1',2],['n360d',2],['cps',1],['lm2',1],['tfs',0],['collar',0]],
 SA1:[['pelvis0',2]],SA2:[['pelvis0',2]],SA3:[['pelvis0',2],['sdec',1]],
 SB1:[['is',2],['pelvis0',1],['ring',1],['tri',1]],SB2:[['is',2],['pelvis0',2],['ring',1],['tri',1]],SB3:[['is',2],['pelvis0',1],['ring',1],['tri',1],['sdec',1]],
 SC0:[['is',2],['pelvis0',1],['sp2',1]],SC1:[['tri',2],['sp2',2],['is',1],['ring',1]],SC2:[['sp2',2],['spi',1],['tri',2],['is',1,'Only if undisplaced.'],['ring',1]],
 SC3:[['sp2',2],['spi',1],['tri',2],['sdec',1],['is',0,'Alone it does not hold a displaced U-shaped break.']]
};
const NECK={A0:[['collar',2]],A1:[['collar',2],['acdf',1],['lm1',1]],A2:[['accf',2],['collar',1],['n360c',1]],A3:[['accf',2],['collar',1],['acdf',1],['lm1',1],['n360c',1]],
 A4:[['accf',2],['n360c',2],['lm2',1],['lm1',1],['collar',0]],B1:[['lm1',2],['collar',1],['acdf',1],['cps',1],['n360d',1]],B2M:[['lm1',2],['acdf',1],['cps',1],['n360d',1],['collar',0]],
 B2L:[['acdf',2],['lm1',2],['n360d',1],['cps',1],['tfs',1],['collar',0]],B2:[['n360c',2],['accf',1],['lm2',1],['cps',1],['collar',0]],
 B3:[['acdf',2],['n360d',1],['lm2',1,'In a stiff (ankylosed) spine, longer fixation from behind is usual.'],['lm1',1],['collar',0]],
 C:[['n360c',2,'When the body is also broken, as drawn here.'],['n360d',2],['acdf',2],['lm1',1],['lm2',2],['cps',1],['collar',0]]};
const TRUNK={A0:[['brace',2]],A1:[['brace',2],['cem',1],['short',1],['perc',1]],A2:[['short',2],['brace',1],['perc',1],['t360',1],['tfront',1]],
 A3:[['brace',2],['short',2],['index',2],['perc',2],['long',1],['t360',1],['cem',1],['tfront',1]],A4:[['index',2],['long',2],['t360',2],['short',1],['perc',1],['tfront',1],['t360p',1],['tback360',1],['brace',1]],
 B1:[['short',2],['perc',2],['brace',1],['index',1],['tfront',0]],B2M:[['short',2],['index',1],['perc',1],['long',1],['tfront',0],['brace',0]],B2L:[['short',2],['long',1],['perc',1],['tfront',0],['brace',0]],
 B2:[['long',2],['index',2],['t360',2],['short',1],['t360p',1],['tback360',1],['tfront',0],['brace',0]],B3:[['long',2],['long3',2,'Usual in a stiff (ankylosed) spine.'],['perc',1],['short',0],['brace',0]],
 C:[['long',2],['t360',1],['tback360',1],['long3',1],['t360p',1],['short',0],['tfront',0],['brace',0]]};
const C7=[['c7ped',1],['c7mass',1],['c7lam',1],['c7facet',1]];
// the list for one fracture at one level, best first inside each route
function list(level,type){let a=LIST[type]||(level[0]==='C'?NECK:TRUNK)[type]||[];
 if(level==='C7'&&a.some(q=>q[0]==='lm1'))a=[...a,...C7];
 if(level==='L5')a=a.filter(q=>q[0]!=='t360p').map(q=>q[0]==='tfront'?['tfront',0]:q);
 return a.map(([id,rank,note])=>({id,rank,note:note||'',...A[id],...(level==='L5'&&id==='tfront'?{draw:{nodraw:'The great vessels leave no room for a side plate to S1, so this is not drawn.'}}:{})})).sort((x,y)=>y.rank-x.rank);}
// what this list does not cover
const LEFT=['Cables, wires, hooks, clamps and bands on their own (Gallie, Brooks and similar)','Crossing screws in the back arch of C1','Laminar screws in the upper chest spine','Cortical-path lumbar screws and lumbar facet screws','Front pedicle screws in the neck','One-sided rods','Direct screws across a split body','Cages placed through the side without removing the body','Disc replacement','Fusion for tumour, infection or deformity'];
root.Approaches={A,ROUTE,RANK,LIST,NECK,TRUNK,list,LEFT};
if(typeof module!=='undefined')module.exports=root.Approaches;
})(typeof window!=='undefined'?window:globalThis);
