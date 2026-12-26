import type {CoopProgress} from './coop-save';
/** Transport independent room. Socket identity and slot ownership stay server-side. */
export const COOP_PROTOCOL=12;
// Existing courtyard mechanisms, accessible only from the open front.
// Keep the host independent of the Expo terrain module. The 1 m samples
// are regression-tested against island.height over both activation areas.
export const ROOM_ROTORS=[
  {x:18.5,z:-5,ground:[
    5.293006,5.280447,5.201862,5.067376,4.891318,
    5.452062,5.441576,5.3617,5.220626,5.031334,
    5.5733,5.562727,5.480869,5.333804,5.132862,
    5.648742,5.635877,5.551386,5.39911,5.188477]},
  {x:23.5,z:-5,ground:[
    4.690655,4.483148,4.285469,4.111459,3.97075,
    4.810197,4.575243,4.344253,4.132923,3.953292,
    4.893449,4.633438,4.371316,4.124287,3.90654,
    4.933573,4.651706,4.361648,4.081718,3.823222]},
] as const;
export function rotorGround(index:0|1,x:number,z:number){
  const r=ROOM_ROTORS[index],u=x-r.x+2,v=z-r.z;
  const i=Math.min(3,Math.floor(u)),j=Math.min(2,Math.floor(v));
  const row=(n:number)=>r.ground[n]+(r.ground[n+1]-r.ground[n])*(u-i);
  const h=row(i+j*5);
  return h+(row(i+(j+1)*5)-h)*(v-j);
}
export function roomRotorAt(p:{x:number;y:number;z:number}):0|1|-1{
  if(!Number.isFinite(p.x+p.y+p.z))return -1;
  for(const i of [0,1] as const){
    const r=ROOM_ROTORS[i],dx=p.x-r.x,dz=p.z-r.z,d=Math.hypot(dx,dz);
    if(dz>=.65&&Math.abs(dx)<=2&&d>=.90&&d<=2.2&&Math.abs(p.y-rotorGround(i,p.x,p.z))<=.15)return i;
  }
  return -1;
}
export const TRAINING_FOE={id:0 as const,x:0,y:3.935390705724494,z:17,maxHp:6};
export const TRAINING_LOCK_MS=2100;
// Temporary two-person wind relay, no rewards or persistence. Only the
// host can charge a pad or open the relay, after the training foe is gone.
export const WIND_PADS=[{x:-1.7,y:3.708,z:20},{x:1.7,y:3.488,z:20}] as const;
export const WIND_REACH=1.35,WIND_OPEN_MS=12000;
export const windPadNear=(p:{x:number;y:number;z:number},pad:0|1)=>Math.hypot(p.x-WIND_PADS[pad].x,p.z-WIND_PADS[pad].z)<=WIND_REACH&&Math.abs(p.y-WIND_PADS[pad].y)<=.85;
// Shared two-post survey: the exact existing western meadow observation
// landmarks, not a local quest or arbitrary injected world progress.
export const SURVEY_POSTS=[{x:-15,y:3.251609545799045,z:29,name:'Ближний пост'},{x:-25,y:2.1483036447493196,z:29,name:'Западный пост'}] as const;
export const SURVEY_REACH=1.60;
export const surveyPostNear=(p:{x:number;y:number;z:number},stage:0|1)=>Math.hypot(p.x-SURVEY_POSTS[stage].x,p.z-SURVEY_POSTS[stage].z)<=SURVEY_REACH&&Math.abs(p.y-SURVEY_POSTS[stage].y)<=.85;
// Optional host-owned visit to the existing dry East Cove north overlook.
// This is room-only social exploration, never a quest, reward or save field.
export const COOP_LOOKOUT={x:42.8,y:2.1608963334008706,z:-7,reach:.65} as const;
export const coopLookoutNear=(p:{x:number;y:number;z:number})=>Math.hypot(p.x-COOP_LOOKOUT.x,p.z-COOP_LOOKOUT.z)<=COOP_LOOKOUT.reach&&Math.abs(p.y-COOP_LOOKOUT.y)<=.25;
// Second optional visit only after the first north viewpoint was visited.
// The smaller disk fits the dry southern spur's actual player clearance.
export const COOP_SOUTH_LOOKOUT={x:41,y:1.1566127308561076,z:-17.3,reach:.5} as const;
export const coopSouthLookoutNear=(p:{x:number;y:number;z:number})=>Math.hypot(p.x-COOP_SOUTH_LOOKOUT.x,p.z-COOP_SOUTH_LOOKOUT.z)<=COOP_SOUTH_LOOKOUT.reach&&Math.abs(p.y-COOP_SOUTH_LOOKOUT.y)<=.2;
const TRAINING_COOLDOWN_MS=800;
export const ROOM_TICK_MS=100;
export const COOP_PING_MS=20000,COOP_PING_COOLDOWN_MS=1000;
export const COOP_MEET_MS=90000,COOP_MEET_DONE_MS=6000,COOP_MEET_REACH=1.2;
export const COOP_SIGNAL_MS=4500,COOP_SIGNAL_COOLDOWN_MS=1800;
export const COOP_SIGNAL_LABELS=['Готов','Подожди','Нужна помощь','Сюда'] as const;
export type CoopSignal=0|1|2|3;
export const validCoopSignal=(v:unknown):v is CoopSignal=>v===0||v===1||v===2||v===3;
export const RESCUE_MS=1200,RESCUE_HP=2,RESCUE_REACH=1.8;
export function rescueNear(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number}){
 return Math.hypot(a.x-b.x,a.z-b.z)<=RESCUE_REACH&&Math.abs(a.y-b.y)<=.85;
}
// Host-verified inner disks of the two authored mainland rest sites.
// Bilinear heights sampled from actual island.ts; no server import of
// the whole world. Geometry tests compare to the current world and the
// solo REST_SITES coordinates, including player/collider margin.
export const COOP_REST_SITES=[
 {name:'Чайная',x:1.2,z:25.1,r:.8,ox:0,oz:24,heights:[
  [3.6597,3.5268,3.4255,3.3604],
  [3.7772,3.6228,3.497,3.4072],
  [3.9159,3.7401,3.5888,3.4721],
  [4.0658,3.8689,3.6917,3.5464],
 ]},
 {name:'Приют путника',x:-2.75,z:36.8,r:.8,ox:-4,oz:35,heights:[
  [5.1823,5.0985,4.9556,4.7539],
  [5.0293,4.9436,4.8039,4.6082],
  [4.8228,4.7347,4.5993,4.412],
  [4.5672,4.4767,4.3466,4.1704],
 ]},
] as const;
export function coopRestGround(site:0|1,x:number,z:number){
 const s=COOP_REST_SITES[site],u=x-s.ox,v=z-s.oz,i=Math.min(2,Math.max(0,Math.floor(u))),j=Math.min(2,Math.max(0,Math.floor(v))),a=u-i,b=v-j;
 return (s.heights[j][i]*(1-a)+s.heights[j][i+1]*a)*(1-b)+(s.heights[j+1][i]*(1-a)+s.heights[j+1][i+1]*a)*b;
}
export function coopRestSiteAt(p:{x:number;y:number;z:number}):0|1|-1{
 if(!Number.isFinite(p.x+p.y+p.z))return -1;
 for(const i of [0,1] as const){
  const s=COOP_REST_SITES[i];
  if(Math.hypot(p.x-s.x,p.z-s.z)<=s.r&&Math.abs(p.y-coopRestGround(i,p.x,p.z))<=.16)return i;
 }
 return -1;
}
// Separate spawn points within the validated inner shelter disk.
export function coopRetryPoint(id:0|1){const s=COOP_REST_SITES[1],x=s.x+(id===0?-.4:.4);return {x,y:coopRestGround(1,x,s.z),z:s.z};}
const ENEMY_WINDUP=.58,ENEMY_COOLDOWN=1.35,ENEMY_SPEED=1.65,ENEMY_REACH=2.05;
const clamp=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v));
// Ground samples taken from the unchanged 0.0.204 terrain in this tiny,
// obstacle-free training patch: x=-4..4, z=15..22. Bilinear host height
// matches the rendered terrain within centimeters; recalculate on map merge.
const PATCH_HEIGHT=[
  [4.4962,4.4183,4.3715,4.3579,4.3739,4.4108,4.4557,4.4935,4.5079],
  [4.3403,4.2457,4.1788,4.1442,4.141,4.1627,4.1986,4.2345,4.2549],
  [4.2083,4.0992,4.0137,3.9585,3.9354,3.9407,3.9656,3.9978,4.0225],
  [4.1063,3.9854,3.883,3.8081,3.765,3.7527,3.765,3.7913,3.8181],
  [4.0388,3.9093,3.7922,3.6987,3.6358,3.605,3.6028,3.6208,3.647],
  [4.009,3.8738,3.7445,3.634,3.5516,3.5015,3.483,3.49,3.5125],
  [4.018,3.8803,3.7412,3.6153,3.5138,3.4438,3.4072,3.4005,3.4157],
  [4.0651,3.9278,3.7813,3.6416,3.5217,3.4312,3.3746,3.3513,3.3556],
];
export function trainingGround(x:number,z:number){
  const u=clamp(x+4,0,8),v=clamp(z-15,0,7),i=Math.min(7,Math.floor(u)),j=Math.min(6,Math.floor(v)),a=u-i,b=v-j;
  return (PATCH_HEIGHT[j][i]*(1-a)+PATCH_HEIGHT[j][i+1]*a)*(1-b)+(PATCH_HEIGHT[j+1][i]*(1-a)+PATCH_HEIGHT[j+1][i+1]*a)*b;
}
// Lissa's four committed strokes follow the existing authored impact/
// follow-through timings. Yuki's three medium-range shots are independent
// training timings, not final balance or an import of PGR's orb mechanic.
export const TRAINING_BASICS=[
  [{range:4,windupMs:297,cooldownMs:520,chainMs:1060,damage:1},
   {range:4,windupMs:347,cooldownMs:620,chainMs:1170,damage:1},
   {range:5.1,windupMs:566,cooldownMs:1005,chainMs:1580,damage:2},
   {range:6.1,windupMs:555,cooldownMs:790,chainMs:1340,damage:2}],
  [{range:9.5,windupMs:180,cooldownMs:420,chainMs:900,damage:1},
   {range:10,windupMs:230,cooldownMs:480,chainMs:1000,damage:1},
   {range:10,windupMs:340,cooldownMs:620,chainMs:1200,damage:2}],
] as const;
export const trainingRange=(hero:0|1)=>TRAINING_BASICS[hero][0].range;
export const nextBasicStep=(hero:0|1,previous:number)=>previous%TRAINING_BASICS[hero].length+1;
export const TRAINING_ABILITIES=[
  {kind:'seal' as const,name:'Печать',range:8.7,height:4,windupMs:660,cooldownMs:5000,radius:3.7,damage:2},
  {kind:'ray' as const,name:'Световой диск',range:10,height:3,windupMs:480,cooldownMs:3600,radius:0,damage:2},
] as const;
// Separate training skills. Charged motion is host-owned only inside
// the verified obstacle-free training patch; elsewhere the cut stays anchored.
export const TRAINING_ALTERNATE_ABILITIES=[
  {kind:'charged' as const,name:'Разрез',range:6.2,height:2.5,windupMs:525,cooldownMs:1650,radius:2,damage:2},
  {kind:'feather' as const,name:'Перо',range:10,height:3,windupMs:600,cooldownMs:3000,radius:0,damage:2},
] as const;
// Imported footprint and two-second interruption from the separate Yuki prototype.
export const TRAINING_FIELD={kind:'field' as const,name:'Поле',range:10,height:3.1,windupMs:600,cooldownMs:3600,radius:2.6,damage:2};
export const FIELD_HALF_LENGTH=4.025,FIELD_HALF_WIDTH=2.6,FIELD_STUN=2;
export function fieldContains(center:CastPoint,angle:number,point:CastPoint){
  const dx=point.x-center.x,dz=point.z-center.z;
  return Math.abs(dx*Math.sin(angle)+dz*Math.cos(angle))<=FIELD_HALF_LENGTH&&Math.abs(dx*Math.cos(angle)-dz*Math.sin(angle))<=FIELD_HALF_WIDTH&&Math.abs(point.y-center.y)<=3.1;
}
export type TrainingCastKind=typeof TRAINING_ABILITIES[number]['kind']|typeof TRAINING_ALTERNATE_ABILITIES[number]['kind']|typeof TRAINING_FIELD.kind;
export const alternateCast=(kind:TrainingCastKind)=>kind==='charged'||kind==='feather';
export const trainingAbility=(hero:0|1,kind:TrainingCastKind)=>kind==='field'?TRAINING_FIELD:alternateCast(kind)?TRAINING_ALTERNATE_ABILITIES[hero]:TRAINING_ABILITIES[hero];
const trackingCast=(kind:TrainingCastKind)=>kind==='ray'||kind==='feather';
export const chargedCorridor=(origin:{x:number;y:number;z:number},angle:number,point:{x:number;y:number;z:number})=>{
  const dx=point.x-origin.x,dz=point.z-origin.z,forward=dx*Math.sin(angle)+dz*Math.cos(angle),side=dx*Math.cos(angle)-dz*Math.sin(angle);
  return forward>=-.6&&forward<=6.2&&Math.abs(side)<=2&&Math.abs(point.y-origin.y)<=2.5;
};
type CastPoint={x:number;y:number;z:number};
export const PRAYER_GAUGE=4,PRAYER_WINDOW=5000,PRAYER_INTRO=180,PRAYER_PICK_GAP=300,PRAYER_RECOVERY=1200,DOMAIN_CHARGE=3,DOMAIN_WINDOW=8000;
type Prayer={mode:'prayer'|'domain';serial:number;origin:CastPoint;center:CastPoint;angle:number;picks:(0|1|2)[];endsAt:number;nextAt:number};
const prayerColor=(v:unknown):v is 0|1|2=>v===0||v===1||v===2;
export const CHARGE_MOTION_MS=1050;
export type ChargeMotion={serial:number;angle:number;elapsedMs:number;planned:number;done:boolean};
export const trainingGrounded=(p:CastPoint)=>p.x>=-3.65&&p.x<=3.65&&p.z>=15.2&&p.z<=21.8&&Math.abs(p.y-trainingGround(p.x,p.z))<=.16;
export function chargeTravel(elapsedMs:number){
  const u=clamp((elapsedMs/CHARGE_MOTION_MS-.24)/.36,0,1);
  return 2.2*u*u*(3-2*u);
}
// The rectangle and its player-radius margin were tested against the
// exact solo obstacle list and ground mesh. No authority outside it.
export function chargeStep(p:CastPoint,angle:number,requested:number,target:CastPoint|null){
  const dx=Math.sin(angle),dz=Math.cos(angle);
  const xRoom=dx>1e-8?(3.65-p.x)/dx:dx< -1e-8?(-3.65-p.x)/dx:Infinity;
  const zRoom=dz>1e-8?(21.8-p.z)/dz:dz< -1e-8?(15.2-p.z)/dz:Infinity;
  let amount=Math.max(0,Math.min(requested,xRoom,zRoom));
  if(target){
    const x=target.x-p.x,z=target.z-p.z,forward=x*dx+z*dz,side=Math.abs(x*dz-z*dx);
    if(side<2&&Math.abs(target.y-p.y)<2.5)amount=Math.min(amount,Math.max(0,forward-.60));
  }
  const x=clamp(p.x+dx*amount,-3.65,3.65),z=clamp(p.z+dz*amount,15.2,21.8);
  return {x,y:trainingGround(x,z),z,amount};
}
// Host-committed ordinary jump uses an explicit connected safe corridor
// from the practice ground, around the hub gate posts, between the western
// trail posts and into both survey stops. Keep charged combat movement in
// its original rectangle. Each sampled region is actual island terrain,
// tested against every physical obstacle/platform, slope and shore bound.
export const WEST_JUMP_BOUNDS={minX:-26.5,maxX:-13.5,minZ:28.65,maxZ:30.95} as const;
export const WEST_LINK_BOUNDS=[
  {minX:-3.4,maxX:-1.8,minZ:21.75,maxZ:30.05},
  {minX:-13.6,maxX:-2,minZ:29,maxZ:30.05},
] as const;
const TRAINING_JUMP_BOUNDS={minX:-3.65,maxX:3.65,minZ:15.2,maxZ:21.8} as const;
// The southern plaza-to-shelter approach is an ordinary walkable route.
// Commit jumps only along its verified open center, stopping north of
// the actual roof overhang (z=33.72) with an avatar-radius margin.
export const SOUTH_SHELTER_JUMP_BOUNDS={minX:-3.4,maxX:-2.1,minZ:30,maxZ:33.35} as const;
// An independent open forecourt in front of both mechanisms. Ordinary
// host-owned jumps are permitted only inside this checked strip; the
// outer approach remains walking-only and the relay boost remains west.
export const ROTOR_COURT_JUMP_BOUNDS={minX:17.2,maxX:24.8,minZ:-3.45,maxZ:2.35} as const;
const JUMP_REGIONS=[TRAINING_JUMP_BOUNDS,...WEST_LINK_BOUNDS,WEST_JUMP_BOUNDS,SOUTH_SHELTER_JUMP_BOUNDS,ROTOR_COURT_JUMP_BOUNDS];
// The taller relay leap never enters the northern platform footprint.
// Existing ordinary jump limits and connected western corridor are intact.
const WIND_LEAP_REGIONS=[{...TRAINING_JUMP_BOUNDS,minZ:17.4},...WEST_LINK_BOUNDS,WEST_JUMP_BOUNDS];
type JumpBounds={readonly minX:number;readonly maxX:number;readonly minZ:number;readonly maxZ:number};
const WEST_JUMP_HEIGHT=[
  [1.7389,1.9336,2.1155,2.2734,2.4014,2.4984,2.5687,2.6208,2.6663,2.7183,2.7896,2.891,3.0295,3.2075,3.4222],
  [1.6904,1.9236,2.1483,2.3514,2.524,2.6623,2.768,2.8473,2.9106,2.9703,3.0396,3.1303,3.2516,3.4083,3.6002],
  [1.6886,1.9566,2.221,2.4667,2.6822,2.861,3.002,3.1093,3.1911,3.2593,3.3268,3.4064,3.5089,3.6413,3.8063],
  [1.7353,2.0333,2.333,2.6173,2.8726,3.0898,3.2649,3.3994,3.4999,3.5767,3.6423,3.71,3.7921,3.8976,4.0317],
] as const;
const WEST_LINK_NS_HEIGHT=[
  [4.018,3.8803,3.7412,3.6153],
  [4.0651,3.9278,3.7813,3.6416],
  [4.1478,4.0132,3.8617,3.7097],
  [4.2615,4.1317,3.977,3.8143],
  [4.4,4.2764,4.1201,3.948],
  [4.5556,4.4391,4.2825,4.1022],
  [4.7193,4.6101,4.454,4.2667],
  [4.8813,4.7792,4.6242,4.4309],
  [5.0314,4.9357,4.7821,4.5837],
  [5.1596,5.0692,4.917,4.7146],
  [5.2561,5.1697,5.0192,4.8138],
] as const;
const WEST_LINK_EW_HEIGHT=[
  [3.4083,3.6002,3.822,4.0633,4.31,4.5456,4.7529,4.9157,5.0213,5.0609,5.0314,4.9357,4.7821,4.5837],
  [3.6413,3.8063,4.0012,4.2181,4.445,4.6666,4.8663,5.0275,5.1363,5.1821,5.1596,5.0692,4.917,4.7146],
  [3.8976,4.0317,4.1944,4.3808,4.5811,4.7817,4.9668,5.1202,5.2267,5.2745,5.2561,5.1697,5.0192,4.8138],
] as const;
// Exact integer-lattice terrain samples of the southern approach.
// Shared z=30/31 rows match the existing north-south link table.
const SOUTH_SHELTER_JUMP_HEIGHT=[
  [5.1596,5.0692,4.917],
  [5.2561,5.1697,5.0192],
  [5.3127,5.2289,5.0799],
  [5.3223,5.2397,5.0924],
  [5.2798,5.1971,5.0518],
] as const;
// Independent 1 m terrain lattice x=17..25,z=-4..3, also tested
// against the real rotor mesh envelope and actual ground/obstacles.
const ROTOR_COURT_JUMP_HEIGHT=[
  [5.45579,5.40992,5.29810,5.13104,4.92364,4.69331,4.45820,4.23528,4.03857],
  [5.57708,5.53046,5.41489,5.23918,5.01688,4.76485,4.50151,4.24494,4.01102],
  [5.65127,5.60248,5.48325,5.30030,5.06553,4.79485,4.50652,4.21934,3.94757],
  [5.67209,5.61982,5.49720,5.30873,5.06440,4.77880,4.46963,4.15597,3.84890],
  [5.63536,5.57849,5.45299,5.26105,5.01054,4.71440,4.38937,4.05436,3.72235],
  [5.53924,5.47693,5.34933,5.15628,4.90339,4.60166,4.26648,3.91616,3.57258],
  [5.38435,5.31611,5.18747,4.99597,4.74483,4.44290,4.10386,3.74500,3.38555],
  [5.17384,5.09954,4.97117,4.78406,4.53905,4.24260,3.90641,3.54635,3.18098],
] as const;
const inJumpBounds=(x:number,z:number,r:JumpBounds)=>x>=r.minX&&x<=r.maxX&&z>=r.minZ&&z<=r.maxZ;
function sampleJumpGround(rows:readonly(readonly number[])[],x:number,z:number,x0:number,z0:number){
  const u=x-x0,v=z-z0,i=Math.min(rows[0].length-2,Math.floor(u)),j=Math.min(rows.length-2,Math.floor(v)),a=u-i,b=v-j;
  return (rows[j][i]*(1-a)+rows[j][i+1]*a)*(1-b)+(rows[j+1][i]*(1-a)+rows[j+1][i+1]*a)*b;
}
export function jumpGround(x:number,z:number){
  if(inJumpBounds(x,z,WEST_JUMP_BOUNDS))return sampleJumpGround(WEST_JUMP_HEIGHT,x,z,-27,28);
  if(inJumpBounds(x,z,TRAINING_JUMP_BOUNDS))return trainingGround(x,z);
  if(inJumpBounds(x,z,WEST_LINK_BOUNDS[0]))return sampleJumpGround(WEST_LINK_NS_HEIGHT,x,z,-4,21);
  if(inJumpBounds(x,z,WEST_LINK_BOUNDS[1]))return sampleJumpGround(WEST_LINK_EW_HEIGHT,x,z,-14,29);
  if(inJumpBounds(x,z,SOUTH_SHELTER_JUMP_BOUNDS))return sampleJumpGround(SOUTH_SHELTER_JUMP_HEIGHT,x,z,-4,30);
  if(inJumpBounds(x,z,ROTOR_COURT_JUMP_BOUNDS))return sampleJumpGround(ROTOR_COURT_JUMP_HEIGHT,x,z,17,-4);
  return trainingGround(x,z); // host never begins/commits a jump there
}
// Temporary map invitations can name only the authored, visible landmarks.
// Host resolves safe ground positions; rotor signs point to the open front
// instead of the solid mechanical base. No coordinate or save field comes
// from the guest. The caller additionally checks the peaceful room state.
export function roomMapInvitePoint(marker:unknown,relayCompleted:boolean,surveyStage:0|1|2,northVisited:boolean):CastPoint|null{
  const westSurvey=relayCompleted, east=relayCompleted&&surveyStage===2;
  switch(marker){
    case 'training':return {x:TRAINING_FOE.x,y:TRAINING_FOE.y,z:TRAINING_FOE.z};
    case 'wind-0':case 'wind-1':return {...WIND_PADS[marker==='wind-0'?0:1]};
    case 'rest-0':case 'rest-1':{
      const i=marker==='rest-0'?0:1,{x,z}=COOP_REST_SITES[i];return {x,y:coopRestGround(i,x,z),z};
    }
    case 'survey-0':case 'survey-1':{
      if(!westSurvey)return null;const {x,y,z}=SURVEY_POSTS[marker==='survey-0'?0:1];return {x,y,z};
    }
    case 'east-start':if(!east)return null;return {x:0,y:trainingGround(0,20),z:20};
    case 'rotor-start':return {x:0,y:trainingGround(0,20),z:20};
    case 'rotor-0':case 'rotor-1':{
      const i=marker==='rotor-0'?0:1,{x}=ROOM_ROTORS[i],z=-3.35;return {x,y:rotorGround(i,x,z),z};
    }
    case 'east-lookout':if(!east)return null;return {x:COOP_LOOKOUT.x,y:COOP_LOOKOUT.y,z:COOP_LOOKOUT.z};
    case 'east-south':if(!east||!northVisited)return null;return {x:COOP_SOUTH_LOOKOUT.x,y:COOP_SOUTH_LOOKOUT.y,z:COOP_SOUTH_LOOKOUT.z};
    default:return null;
  }
}
// Host-verified points of the real hub plaza, inside the existing western
// link strip. Prefer distinct slot positions and avoid a nearby partner.
export const COOP_VILLAGE={x:-3,z:29.5,near:4.32} as const;
export const COOP_VILLAGE_POINTS=[[-3.35,29.45],[-2.55,29.45],[-1.9,29.4],[-3.3,29.99],[-2.05,29.99]] as const;
export const coopVillageNear=(p:CastPoint)=>Math.hypot(p.x-COOP_VILLAGE.x,p.z-COOP_VILLAGE.z)<=COOP_VILLAGE.near;
export function coopVillageArrival(id:0|1,partner:CastPoint|null){
  const order=id===0?[0,3,1,2,4]:[1,2,4,0,3];
  for(const i of order){const [x,z]=COOP_VILLAGE_POINTS[i],y=jumpGround(x,z);
    if(!partner||Math.hypot(x-partner.x,z-partner.z)>=.75||Math.abs(y-partner.y)>.85)return {x,y,z};
  }
  return null;
}
export const jumpGrounded=(p:CastPoint)=>JUMP_REGIONS.some(r=>inJumpBounds(p.x,p.z,r))&&Math.abs(p.y-jumpGround(p.x,p.z))<=.16;
// The parabola mirrors solo 8.8 m/s and 19 m/s² gravity. Use a union of
// verified rectangles, clipping the swept ray at the first gap, not its
// endpoint. This permits connected seams but never jumps across a corner
// outside the authored safe route, even if the destination is inside.
export const JUMP_MS=930,JUMP_HEIGHT=2.04,JUMP_MAX_PACE=4;
export const WIND_LEAP_HEIGHT=2.8,WIND_LEAP_PACE=6.4;
type RoomJump={serial:number;origin:CastPoint;angle:number;pace:number;elapsedMs:number;done:boolean;boosted?:true};
export function jumpLift(elapsedMs:number,boosted=false){
  const u=clamp(elapsedMs/JUMP_MS,0,1);
  return (boosted?WIND_LEAP_HEIGHT:JUMP_HEIGHT)*4*u*(1-u);
}
function jumpRayInterval(r:JumpBounds,x:number,z:number,dx:number,dz:number){
  let lo=0,hi=Infinity;
  for(const [p,v,min,max] of [[x,dx,r.minX,r.maxX],[z,dz,r.minZ,r.maxZ]]){
    if(Math.abs(v)<1e-8){if(p<min||p>max)return null;continue;}
    const a=(min-p)/v,b=(max-p)/v;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  }
  return hi>=lo?{lo,hi,r}:null;
}
export function jumpPoint(origin:CastPoint,angle:number,pace:number,elapsedMs:number,boosted=false){
  const ms=clamp(elapsedMs,0,JUMP_MS),d=clamp(pace,0,boosted?WIND_LEAP_PACE:JUMP_MAX_PACE)*ms/1000;
  const dx=Math.sin(angle),dz=Math.cos(angle);
  const intervals=(boosted?WIND_LEAP_REGIONS:JUMP_REGIONS).map(r=>jumpRayInterval(r,origin.x,origin.z,dx,dz)).filter(v=>v!==null).sort((a,b)=>a.lo-b.lo);
  let covered=0,landing=intervals.find(v=>v.lo===0)?.r;
  if(!landing){const p=chargeStep(origin,angle,d,null);return {x:p.x,y:p.y+jumpLift(ms,boosted),z:p.z};}
  for(const {lo,hi,r} of intervals){
    if(lo>covered)break;
    if(d<=hi&&d>=lo){covered=d;landing=r;break;}
    if(hi>covered){covered=hi;landing=r;}
  }
  const amount=Math.min(covered,d);
  const x=clamp(origin.x+dx*amount,landing.minX,landing.maxX),z=clamp(origin.z+dz*amount,landing.minZ,landing.maxZ);
  return {x,y:jumpGround(x,z)+jumpLift(ms,boosted),z};
}
type RoomBasic={serial:number;actor:Hero;hero:Hero;step:number;length:number;origin:CastPoint;center:CastPoint;angle:number;windupMs:number;remainingMs:number};
type RoomCast={serial:number;actor:Hero;hero:Hero;kind:TrainingCastKind;origin:CastPoint;center:CastPoint;impactOrigin?:CastPoint;angle:number;windupMs:number;remainingMs:number};
export interface RoomConnection {
  send(message: string): void;
  close(code: number, reason: string): void;
}
type Hero=0|1;
type Pose={x:number;y:number;z:number;face:number;pace:number;hp:number;menu:boolean;blocked:boolean};
type Slot={id:Hero;hero:Hero;token:string;conn:RoomConnection|null;offlineAt:number;retryPending:boolean;seq:number;last:number;attackSeq:number;attackAt:number;combatUntil:number;abilityAt:[number,number];altAbilityAt:[number,number];fieldAt:number;prayerGauge:number;domainCharge:number;domainProtectedUntil:number;prayer:Prayer|null;motion:ChargeMotion|null;jump:RoomJump|null;cast:RoomCast|null;basic:RoomBasic|null;basicStep:number;basicReadyAt:number;basicChainUntil:number;pose:Pose};
const validHero=(h:unknown):h is Hero=>h===0||h===1;
const finite=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function createCoopRoom({code,token,holdMs=12000,now=Date.now,trainingAi=true,progress={foeHp:6,relayCompleted:false},onProgress}:{code:string;token:()=>string;holdMs?:number;now?:()=>number;trainingAi?:boolean;progress?:CoopProgress;onProgress?:(progress:CoopProgress)=>void}) {
  if(!/^\d{6}$/.test(code))throw Error('Room code must have six digits');
  if(!progress||!Number.isInteger(progress.foeHp)||progress.foeHp<0||progress.foeHp>6||typeof progress.relayCompleted!=='boolean'||progress.relayCompleted&&progress.foeHp!==0||progress.survey!==undefined&&((progress.survey!==1&&progress.survey!==2)||!progress.relayCompleted))throw Error('Invalid training checkpoint');
  const slots:(Slot|null)[]=[null,null];
  const pending=new Map<RoomConnection,number>();
  let revision=0,stopped=false,enemyHp=progress.foeHp,strikeSerial=0,enemyStrikeSerial=0,castSerial=0,prayerSerial=0,jumpSerial=0;
  let lastTick=now(),enemyX=TRAINING_FOE.x,enemyY=TRAINING_FOE.y,enemyZ=TRAINING_FOE.z,enemyFace=Math.PI,enemyWindup=0,enemyCooldown=enemyHp>0?.35:0,enemyStun=0,enemyTarget:Hero|null=null;
  let windPads:[Hero|null,Hero|null]=[null,null],windOpenUntil=0,relayCompleted=progress.relayCompleted,windUsed:[boolean,boolean]=[false,false];
  let surveyStage:0|1|2=progress.survey??0,surveyReady:[boolean,boolean]=[false,false];
  let lookoutVisited=false,lookoutReady:[boolean,boolean]=[false,false];
  let southLookoutVisited=false,southLookoutReady:[boolean,boolean]=[false,false];
  let checkpoint={...progress};
  let practiceActive=false,practiceReady:[boolean,boolean]=[false,false];
  const pings:[(CastPoint&{endsAt:number})|null,(CastPoint&{endsAt:number})|null]=[null,null];
  type MapOffer={marker:string;serial:number};
  const mapOffers:[MapOffer|null,MapOffer|null]=[null,null];
  let offerSerial=0,meetingSerial=0;
  let meeting:{serial:number;actor:Hero;marker:string;point:CastPoint;endsAt:number;ready:[boolean,boolean];complete:boolean}|null=null;
  // Owned by the room, never serialized into a player's progress.
  const rotors:({actor:0|1;started:number}|null)[]=[null,null];
  function rotorSnapshot(){
    const t=now();
    return rotors.map(r=>r&&{actor:r.actor,ageMs:Math.max(0,Math.floor(t-r.started))});
  }
  const pingAt=[-Infinity,-Infinity],signalAt=[-Infinity,-Infinity];
  let retryReady:[boolean,boolean]=[false,false];
  const retryEligible=()=>slots.some(s=>!!s?.conn)&&slots.every(s=>!s||!!s.conn&&s.pose.hp===0);
  const clearRetry=()=>{retryReady=[false,false];};
  let rescue:{actor:Hero;target:Hero;origin:CastPoint;hp:number;remainingMs:number;lastAt:number}|null=null;
  const fresh=(s:Slot|null,t:number):s is Slot=>!!s?.conn&&s.pose.hp>0&&t-s.last<=700;
  const dist=(s:Slot)=>Math.hypot(s.pose.x-enemyX,s.pose.z-enemyZ);
  const heightOK=(s:Slot)=>Math.abs(s.pose.y-enemyY)<=1.7;
  const lock=(s:Slot,t:number)=>{s.combatUntil=Math.max(s.combatUntil,t+TRAINING_LOCK_MS);if(s.pose.menu)s.pose={...s.pose,menu:false};};
  const tell=(conn:RoomConnection,msg:object)=>conn.send(JSON.stringify(msg));
  const windEligible=(s:Slot|null,t:number,pad:Hero)=>fresh(s,t)&&!s.pose.menu&&!s.pose.blocked&&s.pose.pace<1&&t>=s.combatUntil&&!s.cast&&!s.basic&&!s.motion&&!s.jump&&!s.prayer&&windPadNear(s.pose,pad);
  function updateWind(t:number){
    if(windOpenUntil){
      if(t<windOpenUntil)return true;
      windOpenUntil=0;windPads=[null,null];windUsed=[false,false];return true;
    }
    let changed=false;
    for(const i of [0,1] as const){const owner=windPads[i];if(owner!==null&&!windEligible(slots[owner],t,i)){windPads[i]=null;changed=true;}}
    return changed;
  }
  const practiceEligible=(s:Slot|null,t:number):s is Slot=>checkpoint.foeHp===0&&!practiceActive&&enemyHp===0&&!windOpenUntil&&windPads.every(p=>p===null)&&slots.every(p=>!!p?.conn&&p.pose.hp>0)&&fresh(s,t)&&!s.pose.menu&&!s.pose.blocked&&s.pose.pace<.8&&t>=s.combatUntil&&!s.cast&&!s.basic&&!s.motion&&!s.jump&&!s.prayer&&(windPadNear(s.pose,0)||windPadNear(s.pose,1));
  function updatePractice(t:number){
    let changed=false;
    if(practiceActive&&(enemyHp===0||slots.some(p=>!p?.conn)||slots.every(p=>p?.pose.hp===0))){endPractice();return true;}
    for(const i of [0,1] as const)if(practiceReady[i]&&!practiceEligible(slots[i],t)){practiceReady[i]=false;changed=true;}
    return changed;
  }
  function endPractice(){
    if(!practiceActive)return;practiceActive=false;practiceReady=[false,false];enemyHp=0;cancelOnDefeat();
    for(const s of slots)if(s?.motion)finishMotion(s);
  }
  const surveyEligible=(s:Slot|null,t:number):s is Slot=>enemyHp===0&&relayCompleted&&surveyStage!==2&&fresh(s,t)&&!s.pose.menu&&!s.pose.blocked&&s.pose.pace<1&&t>=s.combatUntil&&!s.cast&&!s.basic&&!s.motion&&!s.jump&&!s.prayer&&surveyPostNear(s.pose,surveyStage);
  function updateSurvey(t:number){
    let changed=false;
    for(const i of [0,1] as const)if(surveyReady[i]&&!surveyEligible(slots[i],t)){surveyReady[i]=false;changed=true;}
    return changed;
  }
  const lookoutAvailable=()=>surveyStage===2&&relayCompleted&&enemyHp===0&&!practiceActive;
  const lookoutEligible=(s:Slot|null,t:number,south=false):s is Slot=>lookoutAvailable()&&(south?lookoutVisited&&!southLookoutVisited:!lookoutVisited)&&slots.every(p=>!!p?.conn&&p.pose.hp>0)&&fresh(s,t)&&!s.pose.menu&&!s.pose.blocked&&s.pose.pace<.8&&t>=s.combatUntil&&!s.cast&&!s.basic&&!s.motion&&!s.jump&&!s.prayer&&(south?coopSouthLookoutNear(s.pose):coopLookoutNear(s.pose));
  function updateLookout(t:number){
    let changed=false;
    for(const i of [0,1] as const){
      if(lookoutReady[i]&&!lookoutEligible(slots[i],t)){lookoutReady[i]=false;changed=true;}
      if(southLookoutReady[i]&&!lookoutEligible(slots[i],t,true)){southLookoutReady[i]=false;changed=true;}
    }
    return changed;
  }
  // Ordinary movement is still reported by the trusted local clients.
  // Aid never teleports either actor or modifies persistent progress.
  function rescueEligible(helper:Slot|null,target:Slot|null,t:number):helper is Slot{
    return fresh(helper,t)&&!!target?.conn&&target.pose.hp===0&&helper.id!==target.id&&
      !helper.pose.menu&&!helper.pose.blocked&&helper.pose.pace<.8&&!helper.cast&&!helper.basic&&!helper.motion&&!helper.jump&&!helper.prayer&&
      !target.pose.blocked&&!target.jump&&!target.motion&&rescueNear(helper.pose,target.pose);
  }
  function checkRescue(t:number){
    if(!rescue)return false;
    const r=rescue,helper=slots[r.actor],target=slots[r.target];
    if(!rescueEligible(helper,target,t)||helper.pose.hp!==r.hp||Math.hypot(helper.pose.x-r.origin.x,helper.pose.y-r.origin.y,helper.pose.z-r.origin.z)>.30){rescue=null;return true;}
    return false;
  }
  function advanceRescue(t:number,dt:number){
    if(checkRescue(t))return true;
    if(!rescue)return false;
    rescue.remainingMs=Math.max(0,rescue.remainingMs-Math.min(dt*1000,Math.max(0,t-rescue.lastAt)));
    rescue.lastAt=t;
    if(rescue.remainingMs<=1e-6){
      const target=slots[rescue.target]!;
      target.pose={...target.pose,hp:RESCUE_HP,pace:0,menu:false,blocked:false};
      target.last=-Infinity; // must send a new living heartbeat before actions
      rescue=null;
    }
    return true;
  }
  // Temporary exploration signals use only the last accepted owner pose.
  // Local movement remains trusted LAN data; the marker never changes it
  // or implies server collision/quest/terrain ownership.
  function checkPings(t:number){
    let changed=false;
    const both=slots.every(s=>!!s?.conn);
    for(const i of [0,1] as const)if(pings[i]&&(!both||!slots[i]?.pose.hp||pings[i]!.endsAt<=t)){pings[i]=null;mapOffers[i]=null;changed=true;}
    return changed;
  }
  // The recipient explicitly accepts an unexpired authenticated map offer.
  // Readiness and completion are recomputed by the host from fresh poses.
  // This is a room-only social objective, never progress or a save field.
  const meetingAvailable=()=>checkpoint.foeHp===0&&!practiceActive&&enemyHp===0&&slots.every(s=>!!s?.conn&&s.pose.hp>0);
  const meetingReady=(s:Slot|null,t:number,p:CastPoint)=>fresh(s,t)&&!s.pose.menu&&!s.pose.blocked&&!s.retryPending&&s.pose.pace<.8&&t>=s.combatUntil&&!s.cast&&!s.basic&&!s.motion&&!s.jump&&!s.prayer&&
    Math.hypot(s.pose.x-p.x,s.pose.z-p.z)<=COOP_MEET_REACH&&Math.abs(s.pose.y-p.y)<=.55;
  function checkMeeting(t:number){
    let changed=false;
    for(const i of [0,1] as const)if(mapOffers[i]&&(!pings[i]||!meetingAvailable())){mapOffers[i]=null;changed=true;}
    if(!meeting)return changed;
    if(!meetingAvailable()||meeting.endsAt<=t){meeting=null;return true;}
    if(meeting.complete)return changed;
    const ready:[boolean,boolean]=[meetingReady(slots[0],t,meeting.point),meetingReady(slots[1],t,meeting.point)];
    if(ready[0]!==meeting.ready[0]||ready[1]!==meeting.ready[1]){meeting.ready=ready;changed=true;}
    if(ready.every(Boolean)){meeting.complete=true;meeting.endsAt=t+COOP_MEET_DONE_MS;changed=true;}
    return changed;
  }
  const meetingSnapshot=()=>meeting?{serial:meeting.serial,actor:meeting.actor,marker:meeting.marker,...meeting.point,ready:[...meeting.ready],complete:meeting.complete,remainingMs:Math.max(1,Math.ceil(meeting.endsAt-now()))}:null;
  const windSnapshot=()=>{const openMs=Math.max(0,windOpenUntil-now());return {pads:[...windPads],openMs,...(openMs>0?{used:[...windUsed]}:{})};};
  const snapshot=()=>({type:'state',revision:++revision,mapInviteDismiss:true,...(checkpoint.foeHp===0&&!practiceActive?{rotors:rotorSnapshot(),mapInvites:true,...(mapOffers.some(Boolean)||meeting?{mapOffers:[...mapOffers]}:{}),...(meeting?{rendezvous:meetingSnapshot()}: {})}:{}),practice:checkpoint.foeHp===0?{active:practiceActive,ready:[...practiceReady]}:null,retry:retryEligible()?{ready:[...retryReady]}:null,pings:pings.flatMap((p,i)=>p?[{actor:i,x:p.x,y:p.y,z:p.z,remainingMs:Math.max(1,Math.ceil(p.endsAt-now()))}]:[]),rescue:rescue?{actor:rescue.actor,target:rescue.target,remainingMs:Math.ceil(rescue.remainingMs)}:null,...(!practiceActive?{survey:{unlocked:relayCompleted,stage:surveyStage,ready:[...surveyReady]}}:{}),...(lookoutAvailable()?{lookout:{visited:lookoutVisited,ready:[...lookoutReady]},...(lookoutVisited?{lookoutSouth:{visited:southLookoutVisited,ready:[...southLookoutReady]}}:{})}:{}),wind:windSnapshot(),casts:slots.flatMap(s=>s?.cast?[s.cast]:[]),basics:slots.flatMap(s=>s?.basic?[s.basic]:[]),enemy:{...TRAINING_FOE,x:enemyX,y:enemyY,z:enemyZ,hp:enemyHp,face:enemyFace,windup:enemyWindup,cooldown:enemyCooldown,stun:enemyStun,target:enemyTarget},players:slots.filter(s=>s!==null).map(s=>({id:s.id,hero:s.hero,connected:!!s.conn,...s.pose,combat:!!s.prayer||now()<s.combatUntil,abilityCooldown:Math.max(0,Math.ceil(s.abilityAt[s.hero]-now())),altAbilityCooldown:Math.max(0,Math.ceil(s.altAbilityAt[s.hero]-now())),fieldCooldown:s.hero===1?Math.max(0,Math.ceil(s.fieldAt-now())):0,prayerGauge:s.hero===1?s.prayerGauge:0,domainCharge:s.hero===1?s.domainCharge:0,prayer:s.prayer?{mode:s.prayer.mode,serial:s.prayer.serial,origin:s.prayer.origin,center:s.prayer.center,angle:s.prayer.angle,picks:[...s.prayer.picks],remainingMs:Math.max(0,s.prayer.endsAt-now()),readyMs:Math.max(0,s.prayer.nextAt-now())}:null,motion:s.motion?{serial:s.motion.serial,angle:s.motion.angle,elapsedMs:s.motion.elapsedMs,done:s.motion.done}:null,jump:s.jump?{serial:s.jump.serial,angle:s.jump.angle,elapsedMs:s.jump.elapsedMs,done:s.jump.done,...(s.jump.boosted?{boosted:true}:{})}:null,casting:!!s.cast,striking:!!s.basic,basicStep:now()<=s.basicChainUntil?s.basicStep:0,basicCooldown:Math.max(0,Math.ceil(s.basicReadyAt-now()))}))});
  const broadcast=()=>{if(!retryEligible())clearRetry();updatePractice(now());updateSurvey(now());updateLookout(now());checkRescue(now());checkPings(now());checkMeeting(now());const savedHp=practiceActive?0:enemyHp;if(savedHp!==checkpoint.foeHp||relayCompleted!==checkpoint.relayCompleted||surveyStage!==(checkpoint.survey??0)){checkpoint={foeHp:savedHp,relayCompleted,...(surveyStage?{survey:surveyStage}:{})};onProgress?.({...checkpoint});}const m=snapshot();for(const s of slots)if(s?.conn)tell(s.conn,m);};
  const relay=(m:object)=>{for(const s of slots)if(s?.conn)tell(s.conn,m);};
  function cancelOnDefeat(){
    if(enemyHp!==0)return;
    enemyWindup=0;enemyCooldown=0;enemyStun=0;enemyTarget=null;
    for(const other of slots){if(other?.cast)resolveCast(other,'cancelled');if(other?.basic)resolveBasic(other,'cancelled');if(other?.prayer)finishPrayer(other,true);}
  }
  const prayerGain=(s:Slot)=>{if(s.hero===1){s.prayerGauge=Math.min(PRAYER_GAUGE,s.prayerGauge+1);s.domainCharge=Math.min(DOMAIN_CHARGE,s.domainCharge+1);}};
  function prayerDamage(c:Prayer,radius:number,amount:number,stun:number){
    const before=enemyHp,hit=enemyHp>0&&Math.hypot(enemyX-c.center.x,enemyZ-c.center.z)<=radius&&Math.abs(enemyY-c.center.y)<=3.1;
    if(hit){enemyHp=Math.max(0,enemyHp-amount);if(enemyHp>0){enemyStun=Math.max(enemyStun,stun);enemyWindup=0;enemyCooldown=.7;enemyTarget=null;}}
    return before-enemyHp;
  }
  function finishPrayer(s:Slot,cancelled=false){
    const c=s.prayer;if(!c)return;
    s.prayer=null;
    const kind=c.mode==='domain'?'oath':c.picks.length===2&&c.picks[0]===c.picks[1]?'purity':'chaos';
    const damage=cancelled?0:prayerDamage(c,kind==='oath'?7+c.picks.length*1.9:kind==='purity'?5:7,kind==='oath'?3+c.picks.length:2,.55);
    const t=now();if(c.mode==='domain')s.domainProtectedUntil=cancelled?0:Math.min(s.domainProtectedUntil,t+PRAYER_RECOVERY);s.basicReadyAt=Math.max(s.basicReadyAt,t+PRAYER_RECOVERY);lock(s,t);
    relay({type:'prayerEffect',mode:c.mode,serial:c.serial,actor:s.id,kind:cancelled?'cancelled':kind,origin:c.origin,center:c.center,angle:c.angle,pick:c.picks.length,damage,enemyHp});
    cancelOnDefeat();
  }
  function advancePrayers(t:number){
    let changed=false;
    for(const s of slots){if(!s?.prayer)continue;changed=true;
      const c=s.prayer;
      if(!fresh(s,t)||!enemyHp){finishPrayer(s,true);continue;}
      if(t>=c.endsAt||(c.picks.length===(c.mode==='domain'?3:2)&&t>=c.nextAt))finishPrayer(s);
    }
    return changed;
  }
  function resolveBasic(s:Slot,outcome:'hit'|'miss'|'cancelled'){
    const c=s.basic;if(!c)return;
    s.basic=null;
    const before=enemyHp,a=TRAINING_BASICS[c.hero][c.step-1];
    if(outcome==='hit')enemyHp=Math.max(0,enemyHp-a.damage);
    if(outcome==='cancelled'){s.basicStep=0;s.basicChainUntil=0;}
    const {serial,actor,hero,step,length,origin,center,angle}=c;
    relay({type:'strike',serial,actor,hero,step,length,target:TRAINING_FOE.id,origin,center,angle,outcome,hit:outcome==='hit',enemyHp,damage:before-enemyHp});
    cancelOnDefeat();
  }
  function advanceBasics(t:number,dt:number){
    let changed=false;
    for(const s of slots){
      const c=s?.basic;if(!s||!c)continue;
      changed=true;
      if(!fresh(s,t)||!enemyHp){resolveBasic(s,'cancelled');continue;}
      if(c.hero===1){
        c.center={x:enemyX,y:enemyY,z:enemyZ};
        c.angle=Math.atan2(enemyX-c.origin.x,enemyZ-c.origin.z);
      }
      c.remainingMs=Math.max(0,c.remainingMs-dt*1000);
      if(c.remainingMs>1e-6)continue;
      const a=TRAINING_BASICS[c.hero][c.step-1],dx=enemyX-c.origin.x,dz=enemyZ-c.origin.z;
      // Original-footprint checks are committed to the accepted origin:
      // melee arc stays forward-facing, larger formations remain fixed,
      // Yuki tracks the target but its medium range is rechecked at impact.
      let hit=Math.hypot(dx,dz)<=a.range&&Math.abs(enemyY-c.origin.y)<=2.4;
      if(c.hero===0){
        if(c.step<3)hit=hit&&Math.cos(Math.atan2(dx,dz)-c.angle)>=-.1;
        else{
          const ex=enemyX-c.center.x,ez=enemyZ-c.center.z,
            f=ex*Math.sin(c.angle)+ez*Math.cos(c.angle),side=-ex*Math.cos(c.angle)+ez*Math.sin(c.angle);
          hit=hit&&Math.abs(enemyY-c.center.y)<=2.4&&(c.step===3?Math.abs(side)<=6.4&&Math.abs(f)<=2.65:Math.abs(side)+Math.abs(f)<=4.25);
        }
      }
      resolveBasic(s,hit?'hit':'miss');
    }
    return changed;
  }
  function finishMotion(s:Slot){
    if(!s.motion)return;
    s.motion.done=true;s.pose={...s.pose,pace:0,blocked:false};
    if(!s.conn||s.pose.hp<=0)s.motion=null;
  }
  function advanceMotion(s:Slot,ms:number){
    const motion=s.motion;if(!motion||motion.done||ms<=0)return;
    motion.elapsedMs=Math.min(CHARGE_MOTION_MS,motion.elapsedMs+ms);
    const want=chargeTravel(motion.elapsedMs),shift=Math.max(0,want-motion.planned);
    motion.planned=want;
    const dest=chargeStep(s.pose,motion.angle,shift,enemyHp?{x:enemyX,y:enemyY,z:enemyZ}:null);
    s.pose={...s.pose,x:dest.x,y:dest.y,z:dest.z,face:motion.angle,pace:Math.min(18,dest.amount/(ms/1000)),menu:false,blocked:true};
    if(s.cast?.kind==='charged')s.cast.impactOrigin={x:dest.x,y:dest.y,z:dest.z};
    if(motion.elapsedMs>=CHARGE_MOTION_MS)finishMotion(s);
  }
  function finishJump(s:Slot,clear=false){
    if(!s.jump)return;
    s.jump.done=true;
    s.pose={...s.pose,y:jumpGround(s.pose.x,s.pose.z),pace:0,menu:false,blocked:false};
    if(clear||!s.conn||s.pose.hp<=0)s.jump=null;
  }
  function advanceJumps(t:number,dt:number){
    let changed=false;
    for(const s of slots){
      if(!s?.jump||s.jump.done)continue;
      changed=true;
      if(!fresh(s,t)){finishJump(s);continue;}
      const j=s.jump;j.elapsedMs=Math.min(JUMP_MS,j.elapsedMs+dt*1000);
      const p=jumpPoint(j.origin,j.angle,j.pace,j.elapsedMs,!!j.boosted);
      s.pose={...s.pose,...p,face:j.angle,pace:j.pace,menu:false,blocked:true};
      if(j.elapsedMs>=JUMP_MS)finishJump(s);
    }
    return changed;
  }
  function resolveCast(s:Slot,outcome:'hit'|'miss'|'cancelled'){
    const c=s.cast;if(!c)return;
    s.cast=null;
    if(outcome==='cancelled')finishMotion(s);
    const hpBefore=enemyHp;
    if(outcome==='hit'){
      enemyHp=Math.max(0,enemyHp-trainingAbility(c.hero,c.kind).damage);
      if(c.kind==='field'&&enemyHp>0){enemyStun=FIELD_STUN;enemyWindup=0;enemyCooldown=.7;enemyTarget=null;}
    }
    relay({type:'castResolved',serial:c.serial,actor:c.actor,hero:c.hero,kind:c.kind,origin:c.origin,center:c.center,...(c.kind==='charged'?{impactOrigin:c.impactOrigin??c.origin}:{}),angle:c.angle,outcome,enemyHp,damage:hpBefore-enemyHp});
    cancelOnDefeat();
  }
  function advanceCasts(t:number,dt:number){
    let changed=false;
    for(const s of slots){
      if(!s)continue;
      const c=s.cast;
      if(!c){
        if(s.motion&&!s.motion.done){changed=true;if(fresh(s,t))advanceMotion(s,dt*1000);else finishMotion(s);}
        continue;
      }
      changed=true;
      if(!fresh(s,t)||!enemyHp){resolveCast(s,'cancelled');continue;}
      // Track ranged abilities; committed Seal and charged direction stay
      // world-aligned. Advance motion exactly to the impact clock first,
      // so a 100ms host tick cannot shift the hit past its real origin.
      if(trackingCast(c.kind)){
        c.center={x:enemyX,y:enemyY,z:enemyZ};
        c.angle=Math.atan2(enemyX-c.origin.x,enemyZ-c.origin.z);
      }
      const elapsed=Math.min(dt*1000,c.remainingMs);
      if(c.kind==='charged')advanceMotion(s,elapsed);
      c.remainingMs=Math.max(0,c.remainingMs-elapsed);
      if(c.remainingMs>1e-6)continue;
      const a=trainingAbility(c.hero,c.kind);
      const hit=c.kind==='seal'
        ?Math.hypot(enemyX-c.center.x,enemyZ-c.center.z)<=a.radius&&Math.abs(enemyY-c.center.y)<=2.6
        :c.kind==='field'?fieldContains(c.center,c.angle,{x:enemyX,y:enemyY,z:enemyZ})
        :c.kind==='charged'?chargedCorridor(c.impactOrigin??c.origin,c.angle,{x:enemyX,y:enemyY,z:enemyZ})
        :Math.hypot(enemyX-c.origin.x,enemyZ-c.origin.z)<=a.range&&Math.abs(enemyY-c.origin.y)<=a.height;
      resolveCast(s,hit?'hit':'miss');
      if(c.kind==='charged')advanceMotion(s,dt*1000-elapsed);
    }
    return changed;
  }
  function expire(){
    let changed=false;
    for(let i=0;i<2;i++){const s=slots[i];if(s&&!s.conn&&now()-s.offlineAt>=holdMs){slots[i]=null;changed=true;}}
    if(changed){clearRetry();broadcast();}
    for(const [conn,deadline] of pending)if(now()>=deadline){pending.delete(conn);conn.close(4003,'join timeout');}
  }
  function tick(){
    if(stopped)return;
    const t=now(),dt=clamp((t-lastTick)/1000,0,.12);lastTick=t;
    if(dt<=0)return;
    const wasStunned=enemyStun>0;
    const basicChanged=advanceBasics(t,dt),castChanged=advanceCasts(t,dt),prayerChanged=advancePrayers(t),jumpChanged=advanceJumps(t,dt),windChanged=updateWind(t),practiceChanged=updatePractice(t),surveyChanged=updateSurvey(t),lookoutChanged=updateLookout(t),pingsChanged=checkPings(t),meetingChanged=checkMeeting(t);
    if(enemyStun>0){if(wasStunned)enemyStun=Math.max(0,enemyStun-dt);advanceRescue(t,dt);broadcast();return;}
    if(wasStunned){advanceRescue(t,dt);broadcast();return;}
    if(!trainingAi||!enemyHp){const rescueChanged=advanceRescue(t,dt);if(castChanged||basicChanged||windChanged||prayerChanged||jumpChanged||surveyChanged||lookoutChanged||rescueChanged||pingsChanged||meetingChanged||practiceChanged)broadcast();return;}
    const active=slots.filter(s=>fresh(s,t)),nearby=active.filter(s=>heightOK(s)&&dist(s)<=6.4);
    let changed=castChanged||basicChanged||windChanged||prayerChanged||jumpChanged||surveyChanged||lookoutChanged||pingsChanged||meetingChanged||practiceChanged;
    const target=nearby.sort((a,b)=>dist(a)-dist(b)||a.id-b.id)[0];
    const targetId=target?.id??null;
    // During a telegraph, keep the exact world-space attack center fixed.
    // The target may leave; only fresh living players in the area at impact
    // are hit, once per serial. No client can send damage or alter the foe.
    if(enemyWindup>0){
      enemyWindup=Math.max(0,enemyWindup-dt);changed=true;
      for(const s of nearby)lock(s,t);
      if(enemyWindup<=1e-6){
        enemyWindup=0;enemyCooldown=ENEMY_COOLDOWN;
        const victims=active.filter(s=>heightOK(s)&&dist(s)<=ENEMY_REACH&&t>=s.domainProtectedUntil).map(s=>{
          s.pose={...s.pose,hp:Math.max(0,s.pose.hp-1),menu:false,pace:s.pose.hp===1?0:s.pose.pace,blocked:s.pose.hp===1?false:s.pose.blocked};
          lock(s,t);if(s.pose.hp===0){if(s.prayer)finishPrayer(s,true);if(s.cast)resolveCast(s,'cancelled');finishMotion(s);finishJump(s,true);if(s.basic)resolveBasic(s,'cancelled');s.basicStep=0;s.basicChainUntil=0;}return {id:s.id,hp:s.pose.hp};
        });
        const event={type:'enemyStrike',serial:++enemyStrikeSerial,origin:{x:enemyX,y:enemyY,z:enemyZ},victims};
        for(const s of slots)if(s?.conn)tell(s.conn,event);
      }
    }else{
      if(enemyTarget!==targetId){enemyTarget=targetId;changed=true;}
      if(enemyCooldown>0){enemyCooldown=Math.max(0,enemyCooldown-dt);changed=true;}
      if(target){
        for(const s of nearby)lock(s,t);
        const dx=target.pose.x-enemyX,dz=target.pose.z-enemyZ,d=dist(target);
        if(d>1e-5){const face=Math.atan2(dx,dz);if(Math.abs(face-enemyFace)>1e-5){enemyFace=face;changed=true;}}
        if(d<=1.65&&enemyCooldown<=0){enemyWindup=ENEMY_WINDUP;changed=true;}
        else if(d>1.5){
          const step=Math.min(d-1.5,ENEMY_SPEED*dt);
          const x=clamp(enemyX+dx/d*step,-3.65,3.65),z=clamp(enemyZ+dz/d*step,15.2,21.8);
          if(x!==enemyX||z!==enemyZ){enemyX=x;enemyZ=z;enemyY=trainingGround(x,z);changed=true;}
        }
        changed=true;
      }else{
        const dx=TRAINING_FOE.x-enemyX,dz=TRAINING_FOE.z-enemyZ,d=Math.hypot(dx,dz);
        if(d>.001){const step=Math.min(d,ENEMY_SPEED*dt);enemyX+=dx/d*step;enemyZ+=dz/d*step;enemyY=trainingGround(enemyX,enemyZ);enemyFace=Math.atan2(dx,dz);changed=true;}
      }
    }
    // Publish the current tracked target, including movement from this tick.
    for(const s of slots)if(s?.cast&&trackingCast(s.cast.kind)){
      s.cast.center={x:enemyX,y:enemyY,z:enemyZ};
      s.cast.angle=Math.atan2(enemyX-s.cast.origin.x,enemyZ-s.cast.origin.z);
    }
    for(const s of slots)if(s?.basic?.hero===1){
      s.basic.center={x:enemyX,y:enemyY,z:enemyZ};
      s.basic.angle=Math.atan2(enemyX-s.basic.origin.x,enemyZ-s.basic.origin.z);
    }
    if(advanceRescue(t,dt))changed=true;
    if(changed)broadcast();
  }
  function open(conn:RoomConnection){if(stopped||pending.size>=6){conn.close(4004,'room unavailable');return;}pending.set(conn,now()+3000);}
  function closed(conn:RoomConnection){
    pending.delete(conn);
    const s=slots.find(s=>s?.conn===conn);
    if(s){clearRetry();s.domainProtectedUntil=0;if(s.prayer)finishPrayer(s,true);if(s.cast)resolveCast(s,'cancelled');if(s.basic)resolveBasic(s,'cancelled');s.basicStep=0;s.basicChainUntil=0;finishJump(s,true);s.conn=null;s.motion=null;s.offlineAt=now();s.pose={...s.pose,pace:0,menu:false,blocked:false};updateWind(now());broadcast();}
  }
  function receive(conn:RoomConnection,raw:string){
    if(stopped)return;
    let slot=slots.find(s=>s?.conn===conn);if(!slot&&!pending.has(conn))return;
    const reject=(reason:string)=>tell(conn,{type:'error',reason});
    const kick=(reason:string,status=4003)=>{reject(reason);pending.delete(conn);conn.close(status,reason);};
    if(raw.length>4096)return kick('message too large');
    let m;try{m=JSON.parse(raw);}catch{return reject('invalid JSON')}
    if(!m||typeof m!=='object'||Array.isArray(m))return reject('invalid message');
    if(!slot){
      if(m.type!=='join'||Object.keys(m).some(k=>!['type','code','version','token'].includes(k))||m.code!==code||m.version!==COOP_PROTOCOL)return kick('room code or protocol');
      expire();if(!pending.has(conn))return;
      let s=typeof m.token==='string'?slots.find(i=>i&&i.token===m.token):null;
      if(m.token&&!s)return kick('expired token');
      if(s?.conn)return kick('already connected');
      if(!s){
        const id=slots.indexOf(null);if(!validHero(id))return kick('room full',4004);
        s={id,token:token(),hero:id,conn:null,offlineAt:0,retryPending:false,seq:-1,last:-Infinity,attackSeq:-1,attackAt:-Infinity,combatUntil:0,abilityAt:[0,0],altAbilityAt:[0,0],fieldAt:0,prayerGauge:0,domainCharge:0,domainProtectedUntil:0,prayer:null,motion:null,jump:null,cast:null,basic:null,basicStep:0,basicReadyAt:0,basicChainUntil:0,pose:{x:id?1.7:-1.7,y:3.58,z:20,face:Math.PI,pace:0,hp:5,menu:false,blocked:false}};slots[id]=s;pingAt[id]=-Infinity;signalAt[id]=-Infinity;
      }
      clearRetry();slot=s;s.conn=conn;s.seq=-1;s.last=-Infinity;s.attackSeq=-1;pending.delete(conn);
      tell(conn,{type:'welcome',id:s.id,token:s.token,hero:s.hero,pose:s.pose});
      broadcast();return;
    }
    if(m.type==='leave'){clearRetry();if(slot.prayer)finishPrayer(slot,true);if(slot.cast)resolveCast(slot,'cancelled');if(slot.basic)resolveBasic(slot,'cancelled');slots[slot.id]=null;slot.conn=null;updateWind(now());broadcast();conn.close(1000,'left');return;}
    if(m.type==='pose'){
      if(Object.keys(m).some(k=>!['type','seq','x','y','z','face','pace','menu','blocked','motionAck','jumpAck'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.seq||!finite(m.x,-100,100)||!finite(m.y,-10,100)||!finite(m.z,-100,100)||!finite(m.face,-100,100)||!finite(m.pace,0,24)||typeof m.menu!=='boolean'||typeof m.blocked!=='boolean'||(m.motionAck!==undefined&&(!Number.isSafeInteger(m.motionAck)||m.motionAck<=0))||(m.jumpAck!==undefined&&(!Number.isSafeInteger(m.jumpAck)||m.jumpAck<=0)))return reject('invalid pose');
      const t=now();if(slot.pose.hp<=0)return;
      // A late pre-relocation heartbeat must never rewind a host relocation.
      // Wait until the living client has actually received the shelter pose.
      if(slot.retryPending){slot.seq=m.seq;if(m.menu||m.blocked||Math.hypot(m.x-slot.pose.x,m.y-slot.pose.y,m.z-slot.pose.z)>.30){broadcast();return;}slot.retryPending=false;}
      if(m.menu&&(t<slot.combatUntil||slot.cast||slot.basic||slot.motion||slot.jump||slot.prayer))return reject('in combat');if(t-slot.last<30&&m.menu===slot.pose.menu)return;slot.last=t;
      if(slot.jump){
        // Airborne poses are heartbeats only. A forged transform or
        // early ACK cannot alter the trajectory, steal the jump, skip
        // landing, or unlock attacks. Canonical touchdown is acknowledged.
        slot.seq=m.seq;
        if(slot.jump.done&&m.jumpAck===slot.jump.serial&&Math.hypot(m.x-slot.pose.x,m.y-slot.pose.y,m.z-slot.pose.z)<=.20)slot.jump=null;
        broadcast();return;
      }
      if(slot.motion){
        // Position/heading/pace remain the host's during windup and
        // recovery; a delayed pose cannot rewind or steer the lunge.
        // Release only after the owner has seen and acknowledged the
        // final canonical location. During the lock packets are heartbeats.
        slot.seq=m.seq;
        if(slot.motion.done&&m.motionAck===slot.motion.serial&&Math.hypot(m.x-slot.pose.x,m.y-slot.pose.y,m.z-slot.pose.z)<=.20){
          slot.motion=null;slot.pose={...slot.pose,pace:0,blocked:false};
          slot.basicReadyAt=Math.max(slot.basicReadyAt,t);
        }
        broadcast();return;
      }
      if(m.menu&&(slot.pose.menu&&Math.hypot(m.x-slot.pose.x,m.z-slot.pose.z)>.30||m.pace>.3))return reject('menu movement');
      slot.seq=m.seq;slot.pose={x:m.x,y:m.y,z:m.z,face:Math.atan2(Math.sin(m.face),Math.cos(m.face)),pace:Math.min(m.pace,18),hp:slot.pose.hp,menu:m.menu,blocked:m.blocked};
      updateWind(t);broadcast();return;
    }
    if(m.type==='signal'){
      if(Object.keys(m).some(k=>!['type','seq','signal'].includes(k))||!validCoopSignal(m.signal)||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq)return reject('invalid signal intent');
      slot.attackSeq=m.seq;const t=now();
      // Fixed messages are transport-authenticated by the slot, not a
      // movement/combat action. Downed players may explicitly ask for help.
      if(!slots[slot.id===0?1:0]?.conn)return reject('signal unavailable');
      if(t<signalAt[slot.id]+COOP_SIGNAL_COOLDOWN_MS)return reject('signal cooling down');
      signalAt[slot.id]=t;relay({type:'partnerSignal',actor:slot.id,signal:m.signal});return;
    }
    if(m.type==='returnVillage'){
      if(Object.keys(m).some(k=>!['type','seq'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq)return reject('invalid village return intent');
      slot.attackSeq=m.seq;const t=now(),p=slot.pose,other=slots[slot.id===0?1:0];
      if(enemyHp!==0||practiceActive||!fresh(slot,t)||!p.menu||p.blocked||p.pace>.3||slot.cast||slot.basic||slot.jump||slot.motion||slot.prayer||t<slot.combatUntil||rescue?.actor===slot.id||coopVillageNear(p))return reject('village return unavailable');
      const dest=coopVillageArrival(slot.id,other?.pose??null);if(!dest)return reject('village arrival occupied');
      // Same HP, hero, cooldowns and progression, only the requester's pose.
      // Require a canonical arrival heartbeat before accepting later motion.
      slot.pose={...p,...dest,face:Math.PI,pace:0,menu:false,blocked:false};slot.last=-Infinity;slot.retryPending=true;pings[slot.id]=null;mapOffers[slot.id]=null;
      relay({type:'returnedToVillage',actor:slot.id});broadcast();return;
    }
    if(m.type==='practice'){
      if(Object.keys(m).some(k=>!['type','seq'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq)return reject('invalid practice intent');
      slot.attackSeq=m.seq;const t=now();
      if(practiceActive){endPractice();broadcast();return;}
      updatePractice(t);
      if(!practiceEligible(slot,t))return reject('practice unavailable');
      practiceReady[slot.id]=!practiceReady[slot.id];
      if(practiceReady.every(Boolean)){
        practiceReady=[false,false];practiceActive=true;enemyHp=TRAINING_FOE.maxHp;enemyX=TRAINING_FOE.x;enemyY=TRAINING_FOE.y;enemyZ=TRAINING_FOE.z;enemyFace=Math.PI;enemyWindup=0;enemyCooldown=.35;enemyStun=0;enemyTarget=null;
        // Exploration checkpoints remain untouched. Only temporary hints
        // and consent marks are cleared for this combat, no rewards/heals.
        surveyReady=[false,false];pings.fill(null);mapOffers.fill(null);meeting=null;
      }
      broadcast();return;
    }
    if(m.type==='retry'){
      if(Object.keys(m).some(k=>!['type','seq'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq)return reject('invalid retry intent');
      slot.attackSeq=m.seq;
      if(slot.pose.hp!==0||!retryEligible())return reject('retry unavailable');
      retryReady[slot.id]=!retryReady[slot.id];
      if(slots.every(s=>!s||retryReady[s.id])){
        const actors:Hero[]=[];
        for(const s of slots){if(!s)continue;actors.push(s.id);
          s.pose={...coopRetryPoint(s.id),hp:RESCUE_HP,face:Math.PI,pace:0,menu:false,blocked:false};
          s.last=-Infinity;s.retryPending=true;s.combatUntil=0;s.attackAt=-Infinity;s.abilityAt=[0,0];s.altAbilityAt=[0,0];s.fieldAt=0;s.basicReadyAt=0;s.basicStep=0;s.basicChainUntil=0;s.prayerGauge=0;s.domainCharge=0;s.domainProtectedUntil=0;
          s.prayer=null;s.cast=null;s.basic=null;s.motion=null;s.jump=null;
        }
        clearRetry();rescue=null;surveyReady=[false,false];windPads=[null,null];windOpenUntil=0;windUsed=[false,false];pings.fill(null);mapOffers.fill(null);meeting=null;enemyTarget=null;enemyWindup=0;
        relay({type:'retreated',actors});
      }
      broadcast();return;
    }
    if(m.type==='rotor'){
      if(Object.keys(m).some(k=>!['type','seq','index'].includes(k))||
          !Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq||(m.index!==0&&m.index!==1))
        return reject('invalid rotor intent');
      slot.attackSeq=m.seq;
      const t=now(),p=slot.pose,i=m.index;
      if(checkpoint.foeHp!==0||practiceActive||enemyHp!==0||rotors[i]||
         !fresh(slot,t)||slot.retryPending||p.menu||p.blocked||p.pace>=.8||
         slot.cast||slot.basic||slot.jump||slot.motion||slot.prayer||
         t<slot.combatUntil||rescue?.actor===slot.id||roomRotorAt(p)!==i)
        return reject('rotor unavailable');
      rotors[i]={actor:slot.id,started:t};
      broadcast();return;
    }
    if(m.type==='rest'){
      if(Object.keys(m).some(k=>!['type','seq'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq)return reject('invalid rest intent');
      slot.attackSeq=m.seq;
      const t=now(),p=slot.pose,site=coopRestSiteAt(p);
      if(enemyHp!==0||!fresh(slot,t)||p.hp>=5||p.menu||p.blocked||p.pace>=.8||site<0||slot.cast||slot.basic||slot.jump||slot.motion||slot.prayer||t<slot.combatUntil||rescue?.actor===slot.id)return reject('rest unavailable');
      slot.pose={...p,hp:5};
      relay({type:'rested',actor:slot.id,site,hp:5});
      broadcast();return;
    }
    if(m.type==='ping'){
      if(Object.keys(m).some(k=>!['type','seq'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq)return reject('invalid ping intent');
      slot.attackSeq=m.seq;
      const t=now(),p=slot.pose,other=slots[slot.id===0?1:0];
      if(enemyHp!==0||!fresh(slot,t)||!other?.conn||p.menu||p.blocked||slot.cast||slot.basic||slot.jump||slot.motion||slot.prayer||t<slot.combatUntil||rescue?.actor===slot.id)return reject('ping unavailable');
      if(pings[slot.id]){pings[slot.id]=null;mapOffers[slot.id]=null;broadcast();return;}
      if(p.pace>=1)return reject('ping unavailable');
      if(t<pingAt[slot.id]+COOP_PING_COOLDOWN_MS)return reject('ping cooling down');
      pingAt[slot.id]=t;mapOffers[slot.id]=null;pings[slot.id]={x:p.x,y:p.y,z:p.z,endsAt:t+COOP_PING_MS};
      broadcast();return;
    }
    if(m.type==='pingMarker'){
      if(Object.keys(m).some(k=>!['type','seq','marker'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq||typeof m.marker!=='string')return reject('invalid map invite intent');
      slot.attackSeq=m.seq;
      const t=now(),p=slot.pose,other=slots[slot.id===0?1:0],point=roomMapInvitePoint(m.marker,relayCompleted,surveyStage,lookoutVisited);
      if(!point||checkpoint.foeHp!==0||practiceActive||enemyHp!==0||!fresh(slot,t)||!other?.conn||other.pose.hp<=0||
        !p.menu||p.blocked||p.pace>.3||slot.retryPending||slot.cast||slot.basic||slot.jump||slot.motion||slot.prayer||t<slot.combatUntil||rescue?.actor===slot.id)return reject('map invite unavailable');
      if(t<pingAt[slot.id]+COOP_PING_COOLDOWN_MS)return reject('ping cooling down');
      pingAt[slot.id]=t;mapOffers[slot.id]={marker:m.marker,serial:++offerSerial};pings[slot.id]={...point,endsAt:t+COOP_PING_MS};
      broadcast();return;
    }
    // Either participant may close exactly one current invitation. Serial
    // matching prevents a delayed decline from clearing a replacement or a
    // normal location ping. No pose, progress or active rendezvous changes.
    if(m.type==='dismissMapInvite'){
      if(Object.keys(m).some(k=>!['type','seq','offer'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq||!Number.isSafeInteger(m.offer)||m.offer<=0)return reject('invalid map invite intent');
      slot.attackSeq=m.seq;const t=now();
      const pingsChanged=checkPings(t),meetingChanged=checkMeeting(t);if(pingsChanged||meetingChanged)broadcast();
      const owner=mapOffers.findIndex(o=>o?.serial===m.offer),p=slot.pose;
      if(!meetingAvailable()||owner<0||!pings[owner]||!fresh(slot,t)||!p.menu||p.blocked||p.pace>.3||slot.retryPending||slot.cast||slot.basic||slot.jump||slot.motion||slot.prayer||t<slot.combatUntil)return reject('map invite unavailable');
      mapOffers[owner]=null;pings[owner]=null;broadcast();return;
    }
    if(m.type==='acceptInvite'){
      if(Object.keys(m).some(k=>!['type','seq','offer'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq||!Number.isSafeInteger(m.offer)||m.offer<=0)return reject('invalid rendezvous intent');
      slot.attackSeq=m.seq;const t=now();
      const pingsChanged=checkPings(t),meetingChanged=checkMeeting(t);if(pingsChanged||meetingChanged)broadcast();
      const other:Hero=slot.id===0?1:0,offer=mapOffers[other],point=offer&&roomMapInvitePoint(offer.marker,relayCompleted,surveyStage,lookoutVisited);
      const p=slot.pose;
      if(!meetingAvailable()||meeting||!offer||offer.serial!==m.offer||!point||!pings[other]||
        !fresh(slot,t)||!p.menu||p.blocked||p.pace>.3||slot.retryPending||slot.cast||slot.basic||slot.jump||slot.motion||slot.prayer||t<slot.combatUntil)return reject('rendezvous unavailable');
      meeting={serial:++meetingSerial,actor:other,marker:offer.marker,point,endsAt:t+COOP_MEET_MS,ready:[false,false],complete:false};
      mapOffers[other]=null;pings[other]=null;broadcast();return;
    }
    if(m.type==='cancelRendezvous'){
      if(Object.keys(m).some(k=>!['type','seq','serial'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq||!Number.isSafeInteger(m.serial)||m.serial<=0)return reject('invalid rendezvous intent');
      slot.attackSeq=m.seq;const t=now();if(checkMeeting(t))broadcast();
      if(!meetingAvailable()||!meeting||meeting.serial!==m.serial||meeting.complete)return reject('rendezvous unavailable');
      meeting=null;broadcast();return;
    }
    if(m.type==='rescue'){
      if(Object.keys(m).some(k=>!['type','seq'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq)return reject('invalid rescue intent');
      slot.attackSeq=m.seq;
      const t=now(),target=slots[slot.id===0?1:0];
      if(rescue||!rescueEligible(slot,target,t))return reject('rescue unavailable');
      const p=slot.pose;
      rescue={actor:slot.id,target:target!.id,origin:{x:p.x,y:p.y,z:p.z},hp:p.hp,remainingMs:RESCUE_MS,lastAt:t};
      broadcast();return;
    }
    if(m.type==='jumpStart'||m.type==='windLeap'){
      const boosted=m.type==='windLeap';
      if(Object.keys(m).some(k=>!['type','seq'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq)return reject(boosted?'invalid wind leap intent':'invalid jump intent');
      slot.attackSeq=m.seq;
      const t=now(),p=slot.pose;
      if(!fresh(slot,t)||p.menu||p.blocked||slot.motion||slot.jump||slot.basic||slot.cast||slot.prayer||t<slot.basicReadyAt||!jumpGrounded(p))return reject(boosted?'wind leap unavailable':'jump unavailable');
      if(boosted){
        const pad=windPads.indexOf(slot.id);
        if(enemyHp!==0||practiceActive||windOpenUntil<=t||windUsed[slot.id]||!validHero(pad)||!windEligible(slot,t,pad)||!slots.every(s=>!!s?.conn&&s.pose.hp>0))return reject('wind leap unavailable');
        windUsed[slot.id]=true;
      }
      const origin={x:p.x,y:jumpGround(p.x,p.z),z:p.z},pace=boosted?WIND_LEAP_PACE:p.pace<.25?0:Math.min(JUMP_MAX_PACE,p.pace);
      slot.jump={serial:++jumpSerial,origin,angle:p.face,pace,elapsedMs:0,done:false,...(boosted?{boosted:true as const}:{})};
      slot.pose={...p,...origin,pace,menu:false,blocked:true};updateWind(t);broadcast();return;
    }
    if(m.type==='wind'){
      if(Object.keys(m).some(k=>!['type','seq','pad'].includes(k))||!validHero(m.pad)||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq)return reject('invalid wind intent');
      slot.attackSeq=m.seq;
      const t=now();updateWind(t);
      if(enemyHp>0||windOpenUntil||!windEligible(slot,t,m.pad))return reject('wind unavailable');
      if(windPads[m.pad]!==null||windPads.includes(slot.id))return reject('wind occupied');
      windPads[m.pad]=slot.id;
      if(windPads[0]!==null&&windPads[1]!==null){windOpenUntil=t+WIND_OPEN_MS;windUsed=[false,false];relayCompleted=true;}
      broadcast();return;
    }
    if(m.type==='survey'){
      if(Object.keys(m).some(k=>!['type','seq','stage'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq||!validHero(m.stage))return reject('invalid survey intent');
      slot.attackSeq=m.seq;const t=now();if(updateSurvey(t))broadcast();
      if(m.stage!==surveyStage||!surveyEligible(slot,t))return reject('survey unavailable');
      if(surveyReady[slot.id])return reject('survey already ready');
      surveyReady[slot.id]=true;
      if(surveyReady[0]&&surveyReady[1]){
        surveyStage=surveyStage===0?1:2;surveyReady=[false,false];
      }
      broadcast();return;
    }
    if(m.type==='lookoutMark'||m.type==='lookoutSouthMark'){
      if(Object.keys(m).some(k=>!['type','seq'].includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq)return reject('invalid lookout intent');
      slot.attackSeq=m.seq;const t=now();if(updateLookout(t))broadcast();
      const south=m.type==='lookoutSouthMark',marks=south?southLookoutReady:lookoutReady;
      if(!lookoutEligible(slot,t,south))return reject('lookout unavailable');
      if(marks[slot.id])return reject('lookout already marked');
      marks[slot.id]=true;
      if(marks.every(Boolean)){
        if(south){southLookoutVisited=true;southLookoutReady=[false,false];}
        else {lookoutVisited=true;lookoutReady=[false,false];}
      }
      broadcast();return;
    }
    if(m.type==='prayerStart'||m.type==='domainStart'||m.type==='prayerPick'){
      const start=m.type!=='prayerPick',domain=m.type==='domainStart';
      if(Object.keys(m).some(k=>!(start?['type','seq']:['type','seq','color']).includes(k))||!Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq||(!start&&!prayerColor(m.color)))return reject('invalid prayer intent');
      slot.attackSeq=m.seq;
      const t=now(),p=slot.pose;
      if(slot.hero!==1||!fresh(slot,t)||p.menu||p.blocked||!enemyHp||slot.motion||slot.jump||slot.basic||slot.cast)return reject('prayer unavailable');
      if(start){
        if(slot.prayer||(domain?slot.domainCharge<DOMAIN_CHARGE:slot.prayerGauge<PRAYER_GAUGE)||t<slot.basicReadyAt)return reject('prayer unavailable');
        const dx=enemyX-p.x,dz=enemyZ-p.z;
        if(Math.hypot(dx,dz)>10||Math.abs(enemyY-p.y)>3.1)return reject('ability out of range');
        slot.prayerGauge=0;if(domain){slot.domainCharge=0;slot.domainProtectedUntil=t+DOMAIN_WINDOW;}slot.basicStep=0;slot.basicChainUntil=0;
        slot.prayer={mode:domain?'domain':'prayer',serial:++prayerSerial,origin:{x:p.x,y:p.y,z:p.z},center:{x:enemyX,y:enemyY,z:enemyZ},angle:Math.atan2(dx,dz),picks:[],endsAt:t+(domain?DOMAIN_WINDOW:PRAYER_WINDOW),nextAt:t+PRAYER_INTRO};
        lock(slot,t);broadcast();return;
      }
      const c=slot.prayer;
      if(!c||t>=c.endsAt||t<c.nextAt||c.picks.length>=(c.mode==='domain'?3:2))return reject('prayer unavailable');
      c.picks.push(m.color);c.nextAt=t+PRAYER_PICK_GAP;
      const damage=prayerDamage(c,3.6,1,2);
      slot.pose={...p,hp:Math.min(5,p.hp+1)};
      relay({type:'prayerEffect',mode:c.mode,serial:c.serial,actor:slot.id,kind:'ripple',origin:c.origin,center:c.center,angle:c.angle,pick:c.picks.length,damage,enemyHp});
      lock(slot,t);cancelOnDefeat();broadcast();return;
    }
    if(m.type==='attack'||m.type==='cast'||m.type==='castAlt'||m.type==='castField'){
      // An intent can name only the training foe and report an origin. Socket
      // identity, owned hero, damage, canonical origin and hit are host decisions.
      if(Object.keys(m).some(k=>!['type','seq','target','x','y','z'].includes(k))||m.target!==TRAINING_FOE.id||
        !Number.isSafeInteger(m.seq)||m.seq<=slot.attackSeq||!finite(m.x,-100,100)||!finite(m.y,-10,100)||!finite(m.z,-100,100))return reject('invalid attack');
      slot.attackSeq=m.seq;
      const t=now(),p=slot.pose;
      if(p.menu||(p.blocked&&t>=slot.combatUntil)||p.hp<=0||t-slot.last>700)return reject('attack unavailable');
      if(Math.hypot(m.x-p.x,m.y-p.y,m.z-p.z)>.65)return reject('invalid origin');
      if(enemyHp<=0)return reject('enemy defeated');
      if(slot.cast||slot.prayer)return reject('ability casting');
      if(slot.basic||slot.motion||slot.jump)return reject('attack cooling down');
      if(m.type==='cast'||m.type==='castAlt'||m.type==='castField'){
        const field=m.type==='castField',alt=m.type==='castAlt',cooldowns=alt?slot.altAbilityAt:slot.abilityAt,a=field?TRAINING_FIELD:(alt?TRAINING_ALTERNATE_ABILITIES:TRAINING_ABILITIES)[slot.hero],dx=enemyX-p.x,dz=enemyZ-p.z;
        if(field&&slot.hero!==1)return reject('field belongs to Yuki');
        if(t<(field?slot.fieldAt:cooldowns[slot.hero]))return reject('ability cooling down');
        if(t<slot.basicReadyAt)return reject('attack cooling down');
        if(Math.hypot(dx,dz)>a.range||Math.abs(enemyY-p.y)>a.height)return reject('ability out of range');
        slot.attackAt=t;slot.basicReadyAt=t+(a.kind==='charged'?1050:TRAINING_COOLDOWN_MS);slot.basicStep=0;slot.basicChainUntil=0;if(field)slot.fieldAt=t+a.cooldownMs;else cooldowns[slot.hero]=t+a.cooldownMs;lock(slot,t);
        slot.cast={serial:++castSerial,actor:slot.id,hero:slot.hero,kind:a.kind,origin:{x:p.x,y:p.y,z:p.z},
          center:{x:enemyX,y:enemyY,z:enemyZ},...(a.kind==='charged'?{impactOrigin:{x:p.x,y:p.y,z:p.z}}:{}),angle:Math.atan2(dx,dz),windupMs:a.windupMs,remainingMs:a.windupMs};
        if(a.kind==='charged'&&!p.blocked&&trainingGrounded(p)){
          slot.motion={serial:slot.cast.serial,angle:slot.cast.angle,elapsedMs:0,planned:0,done:false};
          slot.pose={...p,y:trainingGround(p.x,p.z),face:slot.cast.angle,pace:0,menu:false,blocked:true};
          slot.cast.impactOrigin={x:slot.pose.x,y:slot.pose.y,z:slot.pose.z};
        }
        prayerGain(slot);relay({type:'castStarted',...slot.cast});broadcast();return;
      }
      if(t<slot.basicReadyAt)return reject('attack cooling down');
      const step=nextBasicStep(slot.hero,t<=slot.basicChainUntil?slot.basicStep:0),a=TRAINING_BASICS[slot.hero][step-1];
      const dx=enemyX-p.x,dz=enemyZ-p.z,angle=Math.atan2(dx,dz);
      const inReach=Math.hypot(dx,dz)<=a.range&&Math.abs(p.y-enemyY)<=2.4;
      const center=slot.hero===0&&step>=3&&!inReach
        ?{x:p.x+Math.sin(angle)*(step===3?2.52:2.92),y:p.y,z:p.z+Math.cos(angle)*(step===3?2.52:2.92)}
        :{x:enemyX,y:enemyY,z:enemyZ};
      slot.attackAt=t;slot.basicReadyAt=t+a.cooldownMs;slot.basicStep=step;slot.basicChainUntil=t+a.chainMs;lock(slot,t);
      slot.basic={serial:++strikeSerial,actor:slot.id,hero:slot.hero,step,length:TRAINING_BASICS[slot.hero].length,
        origin:{x:p.x,y:p.y,z:p.z},center,angle,windupMs:a.windupMs,remainingMs:a.windupMs};
      prayerGain(slot);relay({type:'basicStarted',...slot.basic});
      broadcast();return;
    }
    if(m.type==='select'){
      if(slot.pose.hp<=0||slot.cast||slot.basic||slot.motion||slot.jump||slot.prayer||'id'in m||!validHero(m.hero)||!slot.pose.menu||slot.pose.blocked||slot.pose.pace>.3||now()<slot.combatUntil)return reject('select only own hero in safe menu');
      slot.hero=m.hero;slot.basicStep=0;slot.basicChainUntil=0;tell(conn,{type:'selected',hero:slot.hero});broadcast();return;
    }
    reject('unknown message');
  }
  function stop(){stopped=true;const conns=[...pending.keys(),...slots.flatMap(s=>s?.conn?[s.conn]:[])];pending.clear();slots.fill(null);for(const conn of conns)conn.close(1001,'host stopped');}
  return {open,closed,receive,expire,tick,stop};
}
