import { clamp } from './mesh';
export const startZ = 20;
export const pathX = (z: number) => 4 * Math.sin((20 - z) * 0.16) + 1.8 * Math.sin((20 - z) * 0.3);
export const radius = (x: number, z: number) =>
  Math.hypot(x, z) + 2 * Math.sin(x * 0.31) * Math.sin(z * 0.27);
export function baseHeight(x: number, z: number) {
  const r = radius(x, z);
  const hills =
    3.4 +
    1.35 * Math.sin(x * 0.13 + z * 0.09) +
    0.8 * Math.sin(z * 0.23 + x * 0.08) +
    0.42 * Math.cos(x * 0.34 - z * 0.16) +
    3.6 * Math.exp(-((x + 12) ** 2 + (z - 2) ** 2) / 110);
  return hills * clamp((51 - r) / 10) - Math.max(0, r - 50) * 0.29;
}
// A connected eastern headland: actual terrain elevation, not scenery or
// a floating platform. All previous heights remain bit-identical outside
// this compact footprint; the old world boundary is unchanged.
export const eastHeadland = { x:42, z:5, width:7.4, depth:8.5, rise:5.4 };
export function headlandLift(x:number,z:number){
  const c=eastHeadland, q=((x-c.x)/c.width)**2+((z-c.z)/c.depth)**2;
  if(q>=1)return 0;
  return c.rise*(1-q)**2*clamp((50.1-radius(x,z))/3);
}
// The west sea-window ravine is shaped by two true terrain ridges.
// A compact, winding corridor remains on original ground between them.
export const coastRavineRidges=[
  {x:-38.5,z:10.75,width:5.22,depth:2.72,rise:3.85},
  {x:-38.0,z:18.05,width:5.35,depth:2.80,rise:4.20},
];
export function coastRavineLift(x:number,z:number){
  if(x < -44 || x > -32.5 || z < 7.3 || z > 21.5)return 0;
  let lift=0;
  for(const [i,c] of coastRavineRidges.entries()){
    const bend=.34*Math.sin((x-c.x)*.71+i*.8);
    const q=((x-c.x)/c.width)**2+((z-c.z-bend)/c.depth)**2;
    if(q<1)lift+=c.rise*(1-q)**2;
  }
  return lift*clamp((50.1-radius(x,z))/3);
}
// First separate dry ocean islet. Global mainland radius stays unchanged;
// only this bounded flight corridor and the island envelope are traversable.
export const oceanIslet={x:61,z:5,rx:5.5,rz:4.2};
function satelliteQ(x:number,z:number){
  const c=oceanIslet;
  return Math.hypot((x-c.x)/c.rx,(z-c.z)/c.rz);
}
export function satelliteBounds(x:number,z:number){
  return x>=46&&x<=61&&Math.abs(z-5)<=2.65 || satelliteQ(x,z)<=1.15;
}
export function satelliteHeight(x:number,z:number){
  const q=satelliteQ(x,z),old=baseHeight(x,z);
  if(q>=1.15)return old;
  const edge=clamp((1-q)/.72);
  const surface=-.55+3.05*edge**.78+.19*Math.sin(x*1.1+z*.55)*edge;
  const merge=clamp((1.15-q)/.15);
  return Math.max(old,old+(surface-old)*merge);
}
// A real compact earthen launch bank near the south side of the ruin.
// It supplies the initial height for a normal jump, horizontal wall run,
// then ONE deliberate wall jump to the original roof/crystal.
export const ruinWallLaunch={x:14.6,z:37.05};
export const ruinLaunchBank={...ruinWallLaunch,width:2.7,depth:2.25,rise:1.85};
export function ruinApproachLift(x:number,z:number){
  const c=ruinLaunchBank,q=((x-c.x)/c.width)**2+((z-c.z)/c.depth)**2;
  return q>=1?0:c.rise*(1-q)**2;
}
// A distinct portal destination. Only this compact ellipse is a new
// traversable region; the open sea between the mainland and it remains water.
export const travelIslet={x:0,z:61,rx:6.7,rz:5.4};
function travelIsletQ(x:number,z:number){
  const c=travelIslet;
  return Math.hypot((x-c.x)/c.rx,(z-c.z)/c.rz);
}
export function travelIsletBounds(x:number,z:number){return travelIsletQ(x,z)<=1.13;}
export function travelIsletHeight(x:number,z:number){
  const q=travelIsletQ(x,z),old=baseHeight(x,z);
  if(q>=1.13||z<=55)return old;
  const edge=clamp((1-q)/.67);
  const mound=.66*Math.exp(-((x+.4)**2/5+(z-63.45)**2/2.5))*edge;
  const surface=-.62+2.86*edge**.73+.11*Math.sin(x*.84+z*.91)*edge+mound;
  return Math.max(old,old+(surface-old)*clamp((1.13-q)/.13)*clamp((z-55)/.50));
}
export function height(x:number,z:number){
  const old=baseHeight(x,z)+headlandLift(x,z)+coastRavineLift(x,z)+ruinApproachLift(x,z);
  if(x>=54.65&&x<=67.35&&z>=.1&&z<=9.9)return Math.max(old,satelliteHeight(x,z));
  if(z>55&&z<67.2&&Math.abs(x)<7.6)return Math.max(old,travelIsletHeight(x,z));
  return old;
}
export function travelIsletDry(x:number,z:number){return travelIsletQ(x,z)<.78&&height(x,z)>.75;}
export const hubTravelGate={x:-3,z:26.5,r:1.55};
export const isletTravelGate={x:0,z:58.4,r:1.55};
export const travelCrystal={x:0,z:63.6,y:height(0,63.6)+1.08};
export const travelGatePosts=[hubTravelGate,isletTravelGate].flatMap(g=>[-1,1].map(s=>[g.x+s*2,g.z,.25]));
export const travelTrees=[{x:-3.7,z:61.5,r:.33},{x:3.75,z:61.7,r:.31}];
export const travelObstacles=[...travelGatePosts,...travelTrees.map(p=>[p.x,p.z,p.r])];
export function satelliteDry(x:number,z:number){
  return satelliteQ(x,z)<.75&&height(x,z)>.75;
}
export const satelliteLanding={x:59.6,z:5};
export const satelliteLift={x:62.6,z:5,r:1.75,base:height(62.6,5)-.16,top:14.2};
export const satelliteCrystal={x:60.2,z:5.8,y:height(60.2,5.8)+1.08};
export const satelliteTrees=[{x:59.1,z:3.1,r:.34,s:.93},{x:61.0,z:7.0,r:.30,s:.86}];
export const satelliteObstacles=satelliteTrees.map(p=>[p.x,p.z,p.r]);
export const coastRavineTrail=[
  [-33.5,14.4],[-35.2,14.0],[-37.0,14.35],[-39.0,14.15],[-41.0,14.5],[-43.0,14.1],
];
export const coastWindow={x:-43,z:14.1};
export const coastWindowStones=[
  {x:-43.10,z:12.38,r:.70,h:2.25},
  {x:-43.22,z:15.94,r:.69,h:2.67},
];
export const coastWindowObstacles=coastWindowStones.map(p=>[p.x,p.z,p.r]);
export const headlandTrail = [
  [34.5,10.2],[36.2,9.6],[37.4,8.0],[39.1,8.4],[40.6,6.8],[42,5],
];
export const headlandCairn = { x:43.1, z:4.15, r:.60 };
export const headlandObstacle = [headlandCairn.x,headlandCairn.z,headlandCairn.r];
export const gems = [
  [pathX(13), 13],
  [pathX(2), 2],
  [-10, 3],
  [16, 8],
  [-18, 23],
  [4, 36],
  [32, 19],
  [27, -7],
  [6, -26],
  [-17, -19],
  [-37, -2],
  [-25, 12],
];
export const mills = [
  [-10, -2, 0.96],
  [19, -15, 0.82],
  [-24, -23, 0.68],
];
export const houses = [
  [-18, -4],
  [-21, 1],
  [-16, 6],
  [12, -17],
  [17, -23],
  [24, -19],
  [-31, -14],
];
export const trees = [
  [-9.2, 14, 1.02],
  [10, 10, 0.87],
  [12, 14, 1.3],
  [-13, 17, 0.8],
  [6, -4, 1],
  [-4, -10, 0.8],
  [-15, 10, 0.65],
  [-22, 8, 1.2],
  [-9, -17, 1.3],
  [14, -9, 1.3],
  [22, 4, 1.3],
  [27, 14, 1],
  [-28, -7, 1.4],
  [-32, 9, 1],
  [-21, 19, 1],
  [21, 24, 1.4],
  [9, 32, 1],
  [-6, 34, 1.5],
  [-11, 31, 0.9],
  [-29, 19, 0.78],
  [34, -3, 0.96],
  [33, -15, 1.4],
  [-15, -30, 1],
  [4, -33, 1.4],
];
// A continuous camera clearance weight for a canopy's actual 3D
// bounding ellipsoid. Only foliage between the lens and subject fades.
export function crownVisibility(eye:readonly number[],target:readonly number[],center:readonly number[],scale:number){
  const r=[3.9*scale,2.50*scale,3.8*scale];
  const a=eye.map((v,i)=>(v-center[i])/r[i]),b=target.map((v,i)=>(v-center[i])/r[i]);
  const v=b.map((value,i)=>value-a[i]);
  const t=clamp(-a.reduce((sum,value,i)=>sum+value*v[i],0)/Math.max(1e-6,v.reduce((sum,value)=>sum+value*value,0)),0,1);
  // A canopy behind the subject must never fade simply because its
  // bounding sphere happens to be near the camera ray's continuation.
  if(t>.94)return 1;
  const d=Math.hypot(...a.map((value,i)=>value+v[i]*t));
  const q=clamp((d-.80)/.42),sm=q*q*(3-2*q);
  return .055+.945*sm;
}
// Trunks use a much narrower ellipsoid than foliage, with a small
// clearance margin so opacity starts changing before wood crosses the
// subject. Behind-target trees stay solid. Collision remains unchanged.
export function trunkVisibility(eye:readonly number[],target:readonly number[],base:readonly number[],scale:number){
  const center=[base[0]-.10,base[1]+2.18*scale,base[2]];
  const r=[.62*scale+.32,2.7*scale,.62*scale+.32];
  const a=eye.map((v,i)=>(v-center[i])/r[i]),b=target.map((v,i)=>(v-center[i])/r[i]);
  const v=b.map((value,i)=>value-a[i]);
  const t=clamp(-a.reduce((sum,value,i)=>sum+value*v[i],0)/Math.max(1e-6,v.reduce((sum,value)=>sum+value*value,0)),0,1);
  if(t>.94)return 1;
  const d=Math.hypot(...a.map((value,i)=>value+v[i]*t));
  const q=clamp((d-.72)/.65),sm=q*q*(3-2*q);
  return .075+.925*sm;
}
// Ground-accessible final objective; the two columns flank the center
// rather than filling the interaction zone.
export const mainShrine = { x: 0, z: -20, r: 2.4 };
export const shrinePosts = [[mainShrine.x-2.23,mainShrine.z-.75,.55],[mainShrine.x+2.23,mainShrine.z-.75,.55]];
// An optional wind mechanism; its lift is intentionally not in the
// permanent currents list. Gameplay owns activation and duration.
export const windStation = { x: -5, z: -13, r: 2.2 };
export const stationLift = { x: -3.1, z: -13, r: 1.8, base: height(-3.1,-13)-.16, top:16.8 };
export const stationPost = [-6.55,-13.1,.46];
export const stationRotorPivot:[number,number,number]=[stationPost[0],height(stationPost[0],stationPost[1])+2.88,-12.66];
// An open village resting nook. Its center stays empty for later NPCs;
// real obstacle circles match posts and the low round furnishings.
export const restNook = { x: -25, z: -3.5, r: 2.45 };
export const nookPosts = [-1,1].flatMap(a=>[-1,1].map(b=>[restNook.x+a*2.13,restNook.z+b*1.63,.18]));
export const nookStools = [-1,1].map(a=>[restNook.x+a*1.43,restNook.z-.43,.45]);
export const nookPlanters = [-1,1].map(a=>[restNook.x+a*.75,restNook.z-1.42,.34]);
export const nookObstacles = [...nookPosts,...nookStools,...nookPlanters];
// Shared, authored village-to-windwheel route. Existing terrain remains
// untouched; the centerline is navigable ordinary ground, not teleportation.
export const windTrail = [
  [-25,-3.5],[-25,-.6],[-22.4,-2.5],[-20.7,-2.0],[-18.7,-.7],
  [-16.5,-.8],[-13,-5],[-13,-8.8],[-10.5,-11.2],[-7.5,-11],[-5,-11.6],[-5,-13],
];
export const trailSigns = [
  { x:-24.4,z:.45,dx:1.75,dz:-2.2,r:.23 },
  { x:-16.7,z:.4,dx:3.7,dz:-5.4,r:.23 },
  { x:-11.35,z:-9.6,dx:3.85,dz:-1.4,r:.23 },
];
export const signObstacles=trailSigns.map(p=>[p.x,p.z,p.r]);
// An open coastal rock alcove, hidden on the seaward side of a natural
// ridge. The optional crystal floats high enough to require a real jump;
// boulders are solid circles shared by movement and ordinary enemy logic.
export const mossGrotto = { x:26, z:-32.2, y:height(26,-32.2)+2.9 };
export const grottoEntrance = { x:26, z:-35 };
export const grottoRocks = [
  {x:24.28,z:-32.0,r:.98,h:3.18},
  {x:27.72,z:-32.0,r:.97,h:3.08},
  {x:24.65,z:-30.48,r:1.04,h:3.50},
  {x:26.05,z:-30.07,r:1.16,h:3.76},
  {x:27.47,z:-30.48,r:1.02,h:3.48},
];
export const grottoObstacles=grottoRocks.map(p=>[p.x,p.z,p.r]);
// Ground-accessible hub forecourt. Two real open gateways frame paths
// on this island; they are reserved scenery, not fake level transitions.
export const hubPlaza = { x:-3, z:29.5, r:3.72 };
export const hubApproach = { x:-2.6, z:25.6 };
export const hubGates = [
  { x:-6.12, z:29.5, direction:-1, half:1.32, postRadius:.32 },
  { x:.12, z:29.5, direction:1, half:1.32, postRadius:.25 },
];
export const hubGatePosts=hubGates.flatMap(g=>[-1,1].map(s=>[g.x,g.z+s*g.half,g.postRadius]));
export const hubPlanters=[[-5.05,32.15,.42],[-.95,32.15,.42]];
export const hubObstacles=[...hubGatePosts,...hubPlanters];
// Open southern wayfarer shelter, beyond the plaza but still attached
// by continuous walkable ground. The center and northern entry are free.
export const wayfarerShelter={x:-2.75,z:35.5,rx:2.08,rz:1.55};
export const wayfarerPosts=[-1,1].flatMap(a=>[-1,1].map(b=>[wayfarerShelter.x+a*1.95,wayfarerShelter.z+b*1.30,.19]));
export const wayfarerBenches=[-1,1].map(a=>({x:wayfarerShelter.x+a*1.40,z:wayfarerShelter.z+.12,side:a}));
export const wayfarerObstacles=[...wayfarerPosts,...wayfarerBenches.flatMap(p=>[-.49,0,.49].map(d=>[p.x,p.z+d,.32]))];

// A small optional wind puzzle in a ruined courtyard. The two real
// mechanism frames have solid bodies and independent rotor pivots.
export const windPuzzle={x:21,z:-5,r:4.7};
export const puzzleMechanisms=[18.5,23.5].map(x=>({
  x,z:-5,r:2.2,bodyR:.50,face:Math.PI,
  pivot:[x,height(x,-5)+2.35,-4.53] as [number,number,number],
}));
export const puzzleApproaches=puzzleMechanisms.map(p=>({x:p.x,z:p.z+2.1}));
export const puzzleReward={x:21,z:-6.5,y:height(21,-6.5)+1.08};
export const puzzleMechanismObstacles=puzzleMechanisms.map(p=>[p.x,p.z,p.bodyR]);
export const puzzleRuinPosts=[{x:17.65,z:-7.9,r:.37,h:1.75},{x:24.35,z:-7.9,r:.35,h:1.32}];
export const puzzleObstacles=[...puzzleMechanismObstacles,...puzzleRuinPosts.map(p=>[p.x,p.z,p.r])];
// First optional timed ground course. Sequential physical gate rings
// follow ordinary walkable terrain; gameplay owns timer/reward/save.
export const traversalTrial={x:2.4,z:29.5,r:1.55,duration:8,reward:12};
export const trialCheckpoints=[
  {x:7,z:26.8,r:1.28},{x:13.6,z:25.9,r:1.28},{x:19,z:30.1,r:1.28},{x:24,z:32,r:1.55},
];
export const trialPosts=[[2.4,31.65,.23],[24,34.15,.23]];
// Friendly optional observation stops in the west meadow. The
// interaction center is empty; each real narrow pole stands behind it.
export const observationPosts=[{x:-15,z:29,r:1.55},{x:-25,z:29,r:1.55}];
export const observationPoleObstacles=observationPosts.map(p=>[p.x,p.z-1.0,.21]);
export const observationTrail=[
  [-6.12,29.5],[-8.5,32.6],[-12.5,33.3],[-15,29],[-20,29.3],[-25,29],
];
// A sheltered southern return arc avoids walking back past the nearby
// spirit's usual approach. Both routes are ordinary shared ground.
export const observationReturnTrail=[
  [-25,29],[-20,32.4],[-16,34.2],[-11.8,34.2],[-8.5,32.6],[-6.12,29.5],
];
export const obstacles = [
  ...trees.map(([x, z, s]) => [x, z, 0.35 * s]),
  ...mills.map(([x, z, s]) => [x, z, 2.1 * s]),
  ...houses.map(([x, z]) => [x, z, 2.05]),
  ...shrinePosts,
  stationPost,
  ...nookObstacles,
  ...signObstacles,
  ...grottoObstacles,
  headlandObstacle,
  ...hubObstacles,
  ...wayfarerObstacles,
  ...coastWindowObstacles,
  ...satelliteObstacles,
  ...puzzleObstacles,
  ...trialPosts,
  ...observationPoleObstacles,
  ...travelObstacles,
];

// A distinct, reachable coastal lookout: the top surfaces are the same
// discs consumed by rendering, minimap, collision and camera avoidance.
// The original training route and crystal indexes are deliberately stable.
export const lookoutApproach = { x: 27.8, z: 24 };
export const lookoutPlatforms = [
  { x: 31, z: 25, y: 5.40, r: 1.65 },
  { x: 34.7, z: 27, y: 6.67, r: 1.75 },
  { x: 38.3, z: 28, y: 7.93, r: 2.45 },
];
// The mill ridge is a second traversal challenge: let the grounded
// updraft carry you above the far ledge, then use the glider to cross
// its broad gap. The landing is too far for an ordinary ground jump.
export const millLift = { x: -28, z: -20, r: 2.45, base: height(-28, -20) - .16, top: 15.4 };
export const ridgeLanding = { x: -39, z: -8, y: 12.0, r: 2.6 };
export const ridgeApproach = { x: -24, z: -17.8 };
// Shared rectangle for the wind-carved ruin. All four sides are solid,
 // with the southern side providing the traversal face. The landing disc
 // extends the actual roof at its east end.
export const windRuin = { minX: 13.6, maxX: 22.0, minZ: 34.2, maxZ: 35.4, baseY: 1.0, topY: 7.15 };
export const ruinApproach = { x: 14, z: 36.7 };
export const ruinLanding = { x: 22.9, z: 35.6, y: windRuin.topY, r: 1.65 };
// First reachable natural sky islet. Its flat grassy summit is the real
// walkable platform; tapered geology underneath has a deeper body.
export const skyIslet = { x:-35, z:-29, y:11.4, r:3.25 };
export const skyIsletDepth=3.15;
export const skyIsletProfile=[
  {r:1,d:0},{r:1,d:.24},{r:.94,d:.62},{r:.78,d:1.16},{r:.59,d:1.95},{r:.30,d:2.66},{r:.08,d:skyIsletDepth},
];
export function platformBodyDepth(p:{x:number;z:number;y:number;r:number}){
  return p===skyIslet?skyIsletDepth:1.25;
}
// Conservative circumradius of each tapered cross-section at the actor's
// head height. The irregular rock rings have a small vertical variation,
// so interpolate the deepest possible ring and retain a narrow margin.
const skyBodyBounds=skyIsletProfile.map((q,i)=>({
  d:i===0||i===skyIsletProfile.length-1?q.d:q.d+.035+.048*i,
  r:Math.min(skyIslet.r,q.r*skyIslet.r+(i<2?0:.14*q.d/skyIsletDepth)*1.17),
}));
export function platformBodyRadius(p:{x:number;z:number;y:number;r:number},topY:number){
  if(p!==skyIslet)return p.r;
  const depth=clamp(p.y-topY,0,skyIsletDepth),bounds=skyBodyBounds;
  for(let i=1;i<bounds.length;i++)if(depth<=bounds[i].d){
    const a=bounds[i-1],b=bounds[i],t=clamp((depth-a.d)/(b.d-a.d));
    return a.r+(b.r-a.r)*t;
  }
  return bounds[bounds.length-1].r;
}
// A small skyward route near the spawn. Top surfaces are shared by physics and renderer.
export const platforms = [
  { x: 3, z: 15, y: 5.25, r: 1.65 },
  { x: 3, z: 10, y: 6.55, r: 1.65 },
  { x: 3, z: 4, y: 7.85, r: 1.9 },
  { x: 3, z: -5, y: 13.6, r: 2.0 },
  { x: 3, z: -13, y: 14.4, r: 2.2 },
  ...lookoutPlatforms, ridgeLanding, ruinLanding, skyIslet,
];
export const currents = [{ x: 3, z: 4, r: 2.1, base: 7.75, top: 16.3 }, millLift, satelliteLift];
export const skyGems = [1, 3, 4].map(i => platforms[i]);
export const lookoutCrystal = lookoutPlatforms[lookoutPlatforms.length - 1];
export const crystalPositions = [
  ...gems.map(([x, z]) => ({ x, z, y: height(x, z) + 1.08 })),
  ...skyGems.map(p => ({ x: p.x, z: p.z, y: p.y + 1.08 })),
  { x: lookoutCrystal.x, z: lookoutCrystal.z, y: lookoutCrystal.y + 1.08 },
  { x: ridgeLanding.x, z: ridgeLanding.z, y: ridgeLanding.y + 1.08 },
  { x: ruinLanding.x, z: ruinLanding.z, y: ruinLanding.y + 1.08 },
  mossGrotto,
  { x:skyIslet.x,z:skyIslet.z,y:skyIslet.y+1.08 },
  satelliteCrystal,
  puzzleReward,
  travelCrystal,
];
// Northern optional encounter; outside the hub and mandatory shrine.
// The center and circular turf are clear of new collision geometry.
export const sentryArena={x:-2,z:-36,r:6};
export const enemySpawns = [
  [-6, 10], [10, 4], [-9, -6], [13, 19], [21, 10], [-12, 27], [sentryArena.x,sentryArena.z],
];
