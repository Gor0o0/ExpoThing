const assert=require('node:assert/strict'),d=process.argv[2],A=require(d+'/island.js'),S=require(d+'/scenery.js'),C=require(d+'/camera-clearance.js');
const old=process.argv[3]?require(process.argv[3]+'/island.js'):null,OS=process.argv[3]?require(process.argv[3]+'/scenery.js'):null;
const color=(a,i)=>(Math.round(a[i+3]*255)<<16)|(Math.round(a[i+4]*255)<<8)|Math.round(a[i+5]*255);
const vertices=(a,c)=>{const r=[];for(let i=0;i<a.length;i+=7)if(color(a,i)===c)r.push([a[i],a[i+1],a[i+2]]);return r;};
const span=(p,i)=>Math.max(...p.map(v=>v[i]))-Math.min(...p.map(v=>v[i]));
let minDoorWidth=Infinity,minSill=Infinity,refs=0,minHouseArea=Infinity,maxHouseArea=0;
for(const [x,z,s=0] of [...A.houses,...A.mills]){
 const size=A.cottageSize(x,z,s),a=S.cottageMesh(x,z,s).finish();refs+=a.length/7;assert(a.every(Number.isFinite));
 const lo=vertices(a,0x5d4237),hi=vertices(a,0xa77b51);assert(lo.length>=6&&hi.length>=6);
 assert(Math.abs(hi[0][1]-lo[0][1]-2.45)<1e-5);
 for(const p of [lo,hi]){minDoorWidth=Math.min(minDoorWidth,span(p,0));assert(span(p,0)>1.15);assert(p.every(v=>(s?-1:1)*(v[2]-z)>.7));}
 for(const [x,y,z] of lo){const clearance=y-A.height(x,z);minSill=Math.min(minSill,clearance);assert(clearance>=.029);}
 const frame=vertices(a,0x784034).filter(v=>Math.abs(v[0]-x)<1&&(s?-1:1)*(v[2]-z)>.7);
 if(!s){
   // The actual 12-gon has area 3r²; verify its wall ring diameter
   // directly from the submitted body, not merely arbitrary metadata.
   const wall=[];for(let i=0;i<a.length;i+=7)if(Math.abs(a[i+1]-size.y-.55)<1e-4)wall.push([a[i],a[i+1],a[i+2]]);
   assert(Math.abs(span(wall,0)-2*size.w)<1e-4&&Math.abs(span(wall,2)-2*size.w)<1e-4);
   const area=3*size.w*size.w;minHouseArea=Math.min(minHouseArea,area);maxHouseArea=Math.max(maxHouseArea,area);
   assert(area>=31&&area>2*3*2.26*2.26&&size.h>=3.52);
   assert(Math.max(...frame.map(v=>v[1]))<size.y+size.h-.45+1e-4);
   for(let j=0;j<24;j++){const t=j*Math.PI/12;assert(size.y+size.low<=A.height(x+(size.w+.06)*Math.cos(t),z+(size.w+.06)*Math.sin(t))-.12);}
 }else if(OS)assert.deepEqual(a.slice(-324*7),OS.cottageMesh(x,z,s).finish().slice(-324*7));
}
for(const [i,p] of A.cottagePlots.entries())for(const q of A.cottagePlots.slice(i+1))assert(Math.hypot(p.x-q.x,p.z-q.z)>p.r+q.r+.98,'separate eaves');
const inn=A.hubInn,hub=S.hubInnMesh().finish(),front=inn.x-inn.rx-.060;
const leaf=vertices(hub,0x55958d).filter(v=>Math.abs(v[0]-front)<1e-4&&Math.abs(v[2]-inn.z)<.601);
assert(Math.abs(span(leaf,2)-1.20)<1e-5&&Math.abs(span(leaf,1)-2.45)<1e-5);
assert(inn.rx*inn.rz*4>40&&inn.rx*inn.rz*4>maxHouseArea);
const porch=Math.max(...A.hubInnPosts.map(([x,z])=>A.height(x,z)))+3.16;
assert(porch-.50-Math.max(...A.hubInnTrail.slice(-1).map(([x,z])=>A.height(x,z)))>2.42,'low hanging lantern clearance');
const c=A.hubInn,top=A.height(c.x-c.rx,c.z)+.09+3.68;
assert(C.cameraSolids.some(s=>s.kind==='box'&&Math.abs(s.max[0]-(c.x+c.rx+.22))<1e-6&&s.max[1]>=top));
const huts=S.travelHamletScenery().finish(),hutsLeaves=vertices(huts,0x587a76);
for(const p of A.travelHamlet){
 assert(p.rx*2>=5.5&&p.rz*2>=6.1&&p.height>=3.35);
 for(const a of [-1,1])for(const b of [-1,1])assert(A.travelIsletDry(p.x+a*p.rx,p.z+b*p.rz),'four real dry building corners');
 const f=p.x-p.side*(p.rx+.060),door=hutsLeaves.filter(v=>Math.abs(v[0]-f)<1e-4);
 assert(Math.abs(span(door,2)-1.2)<1e-5&&Math.abs(span(door,1)-2.45)<1e-5);
 const low=Math.min(...door.map(v=>v[1]));
 // A flush door leaf is valid; allow <1mm lattice/floating-point
 // tolerance, never a visibly buried threshold or raised false step.
 for(const [x,y,z] of door)if(Math.abs(y-low)<1e-5){const clearance=y-A.height(x,z);assert(clearance>=-.001&&clearance<.12);}
 assert(C.cameraSolids.some(s=>s.kind==='box'&&Math.abs(s.max[0]-(p.x+p.rx+.22))<1e-6));
 }
let maxWallGap=0,minWallGap=0;
for(const p of [A.hubInn,...A.travelHamlet]){
 const obs=A.housingRectObstacles(p);
 for(let e=0;e<4;e++)for(let j=0;j<=640;j++){
   const t=j/320-1,x=p.x+(e<2?(e?-p.rx:p.rx):t*p.rx),z=p.z+(e<2?t*p.rz:(e===2?-p.rz:p.rz));
   const gap=Math.min(...obs.map(([a,b,r])=>Math.hypot(x-a,z-b)-r));
   maxWallGap=Math.max(maxWallGap,gap);minWallGap=Math.min(minWallGap,gap);
   assert(gap<.24&&gap>-.061,'collision remains coherent around real perimeter, no phantom exterior wall');
 }
}
for(const [x,z,r] of A.obstacles){const dx=Math.max(0,Math.abs(x)-3.65),dz=Math.max(0,15.2-z,z-21.8);assert(Math.hypot(dx,dz)>r+.4,'co-op training rectangle clear');}
for(const [x,z,r] of A.obstacles)for(const [a,b] of [[1.2,25.1],[-2.75,36.8]])assert(Math.hypot(x-a,z-b)>r+.32+.8+.045,'whole shared rest disk clear');
const before=old?OS.village().mesh.finish().length/7:183726,after=S.village().mesh.finish().length/7;
const beforeTerrain=old?OS.travelIsletTerrain().finish().length/7:4602,afterTerrain=S.travelIsletTerrain().finish().length/7;
assert(after<before+1800&&afterTerrain<beforeTerrain+5000);
if(old){
 for(let x=-2;x<=2;x+=.05)for(let z=55;z<=67.2;z+=.05){assert.equal(A.height(x,z),old.height(x,z));assert.equal(A.travelIsletDry(x,z),old.travelIsletDry(x,z));}
 assert.deepEqual(A.mills,old.mills);
 for(const k of ['travelCrystal','hubTravelGate','isletTravelGate','travelGatePosts','crystalPositions','cottageTrail','hubInnTrail','hubInnApproach'])assert.deepEqual(A[k],old[k]);
}
let walks=0;
const {Game}=require(d+'/play.js');
for(const hz of [20,30,60,120])for(const hero of [0,1])for(const p of A.travelHamlet){
 const g=new Game();g.hero=hero;g.travelZone='islet';g.x=0;g.z=61;g.y=A.height(0,61);g.supportY=g.y;g.enemies=[];
 function walk(x,z,tolerance=.15){
  for(let i=0;i<20*hz;i++){const dx=x-g.x,dz=z-g.z,dist=Math.hypot(dx,dz);if(dist<tolerance&&!g.air){g.stickX=g.stickY=0;return;}
   g.stickX=dx/dist;g.stickY=dz/dist;g.update(1/hz);}
  throw Error('door landing blocked '+[hero,hz,g.x,g.z,x,z]);
 }
 const road=[[0,60.65],[p.side*3.18,60.65],[p.side*3.18,p.z]];
 for(const q of road)walk(...q);
 assert(Math.abs(g.x)>3.02&&g.hp===5&&!g.shoreRecoveryCount,'door approach remains reachable');
 assert(Math.abs(g.x-p.x)-p.rx>.30,'actor remains outside closed house');
 for(const q of [...road].reverse().concat([[0,61]]))walk(...q);
 assert.equal(g.hp,5);assert(!g.shoreRecoveryCount);walks++;
}
console.log({inhabitedBuildings:11,facades:14,roundDoorRefs:refs,minDoorWidth,minSill,minHouseArea,maxHouseArea,innArea:inn.rx*inn.rz*4,coastalArea:A.travelHamlet[0].rx*A.travelHamlet[0].rz*4,minWallGap,maxWallGap,worldBefore:before,worldAfter:after,travelTerrainBefore:beforeTerrain,travelTerrainAfter:afterTerrain,doorApproachWalks:walks});
