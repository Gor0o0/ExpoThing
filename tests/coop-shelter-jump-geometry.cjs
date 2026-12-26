'use strict';
const assert=require('node:assert/strict');
const path=process.argv[2];
const {height,obstacles,platforms,radius,windRuin,wayfarerShelter}=require(path+'/island.js');
const {appendBlenderWayfarerRoof}=require(path+'/models/wayfarerRoof.js');
const {jumpGround,jumpGrounded,jumpPoint,jumpLift,JUMP_MS,SOUTH_SHELTER_JUMP_BOUNDS,trainingGrounded}=require(path+'/coopRoom.js');
const {minX,maxX,minZ,maxZ}=SOUTH_SHELTER_JUMP_BOUNDS;
let roofNorth=Infinity;
appendBlenderWayfarerRoof({tri(a,b,c){for(const p of [a,b,c])roofNorth=Math.min(roofNorth,p[2]);}},wayfarerShelter.x,0,wayfarerShelter.z);
assert(roofNorth-maxZ>.32,'stay north of actual roof eave, not just its posts');
let maxErr=0,maxSlope=0,minClearance=Infinity,minHeight=Infinity,maxRadius=0,total=0;
for(let iz=0;iz<=Math.ceil((maxZ-minZ)/.025);iz++)for(let ix=0;ix<=Math.ceil((maxX-minX)/.025);ix++){
 const x=Math.min(maxX,minX+.025*ix),z=Math.min(maxZ,minZ+.025*iz),y=height(x,z);total++;
 maxErr=Math.max(maxErr,Math.abs(y-jumpGround(x,z)));
 maxSlope=Math.max(maxSlope,Math.hypot((height(x+.01,z)-height(x-.01,z))/.02,(height(x,z+.01)-height(x,z-.01))/.02));
 minHeight=Math.min(minHeight,y);maxRadius=Math.max(maxRadius,radius(x,z));
 for(const [a,b,r] of obstacles)minClearance=Math.min(minClearance,Math.hypot(x-a,z-b)-r-.32);
 assert(platforms.every(p=>Math.hypot(x-p.x,z-p.z)>p.r+.32));
 assert(x<windRuin.minX-.32||x>windRuin.maxX+.32||z<windRuin.minZ-.32||z>windRuin.maxZ+.32);
 assert(jumpGrounded({x,y,z}));assert(!trainingGrounded({x,y,z}));
}
assert(maxErr<.015&&maxSlope<.31&&minClearance>.30&&minHeight>4.8&&maxRadius<34);
const origin=(x,z)=>({x,y:height(x,z),z});
let tested=0;
for(const [x,z] of [[-2.6,29.5],[-3.4,30],[-2.1,30.05],[-2.75,31],[-3.35,32],[-2.15,32.5],[-2.75,33.35]])
for(let d=0;d<64;d++)for(let ms=0;ms<=JUMP_MS;ms+=10){
 const p=jumpPoint(origin(x,z),d*Math.PI/32,4,ms);
 assert(jumpGrounded({x:p.x,y:p.y-jumpLift(ms),z:p.z}));
 assert(Math.abs(p.y-height(p.x,p.z)-jumpLift(ms))<.035);
 assert(obstacles.every(([a,b,r])=>Math.hypot(p.x-a,p.z-b)-r-.32>=.08));
 assert(p.z<=maxZ+1e-8); tested++;
}
for(const [x,z,a,tx,tz] of [[-2.6,29.5,0,-2.6,33.22],[-2.75,32.6,Math.PI,-2.75,28.88],[-2.75,32,0,-2.75,maxZ]]){
 const p=jumpPoint(origin(x,z),a,4,JUMP_MS);
 assert(Math.hypot(p.x-tx,p.z-tz)<1e-9);assert(Math.abs(p.y-height(p.x,p.z))<.015);
}
const gap=jumpPoint(origin(-2,29.5),0,4,JUMP_MS);
assert.equal(gap.z,30.05,'no leap via non-covered side of narrow path');
// Keep the wider leap restricted to the old relay corridor.
const boost=jumpPoint(origin(-2.6,29.5),0,6.4,JUMP_MS,true);
assert.equal(boost.z,30.05);
for(const [x,z] of [[-2.75,33.351],[-2.75,34.2],[-2.75,36.8],[-1.95,31.5],[-3.41,31.5],[0,23]])assert(!jumpGrounded(origin(x,z)));
console.log('PASS '+total+' actual southern approach terrain points, '+tested+' trajectory samples, bidirectional seam and roof/side clipping; max ground err '+maxErr.toFixed(5)+' slope '+maxSlope.toFixed(4)+' min clearance '+minClearance.toFixed(3)+' roof margin '+(roofNorth-maxZ).toFixed(3));
