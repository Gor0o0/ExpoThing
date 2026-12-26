const assert=require('node:assert/strict');
const path=process.argv[2],{height,obstacles,platforms,windRuin,radius}=require(path+'/island.js'),{WIND_PADS,JUMP_MS,JUMP_HEIGHT,JUMP_MAX_PACE,WIND_LEAP_HEIGHT,WIND_LEAP_PACE,jumpPoint,jumpLift,jumpGround,jumpGrounded,windPadNear}=require(path+'/coopRoom.js');
let samples=0,minClearance=Infinity,maxErr=0,maxTravel=0;
for(const pad of WIND_PADS.entries()){
 const [i,center]=pad;
 for(const r of [0,.67,1.35])for(let q=0;q<8;q++){
  const x=center.x+Math.sin(q*Math.PI/4)*r,z=center.z+Math.cos(q*Math.PI/4)*r,origin={x,y:height(x,z),z};
  if(!jumpGrounded(origin)||!windPadNear(origin,i))continue;
  for(let d=0;d<24;d++)for(let ms=0;ms<=JUMP_MS;ms+=20){
   const p=jumpPoint(origin,d*Math.PI/12,WIND_LEAP_PACE,ms,true),base=height(p.x,p.z);
   assert(jumpGrounded({x:p.x,y:p.y-jumpLift(ms,true),z:p.z}));
   maxErr=Math.max(maxErr,Math.abs(p.y-base-jumpLift(ms,true)));maxTravel=Math.max(maxTravel,Math.hypot(p.x-x,p.z-z));
   for(const [a,b,r] of obstacles)minClearance=Math.min(minClearance,Math.hypot(p.x-a,p.z-b)-r-.32);
   assert(platforms.every(v=>Math.hypot(p.x-v.x,p.z-v.z)>v.r+.32));
   assert(p.x<windRuin.minX-.32||p.x>windRuin.maxX+.32||p.z<windRuin.minZ-.32||p.z>windRuin.maxZ+.32);
   assert(radius(p.x,p.z)<36);samples++;
  }
 }
}
assert(minClearance>.07&&maxErr<.04&&maxTravel<=WIND_LEAP_PACE*JUMP_MS/1000+1e-8);
assert(jumpLift(JUMP_MS/2,true)===WIND_LEAP_HEIGHT&&jumpLift(JUMP_MS/2)===JUMP_HEIGHT);
const p={x:-1.7,y:jumpGround(-1.7,20),z:20};assert.deepEqual(jumpPoint(p,0,JUMP_MAX_PACE,JUMP_MS),jumpPoint(p,0,JUMP_MAX_PACE,JUMP_MS,false));
console.log('PASS',samples,'actual boosted trajectory samples, min collider clearance',minClearance.toFixed(3),'max ground error',maxErr.toFixed(4),'max travel',maxTravel.toFixed(3),'ordinary jump unchanged');
