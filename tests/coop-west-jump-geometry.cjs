'use strict';
const assert=require('node:assert/strict');
const path=process.argv[2];
const {height,obstacles,platforms,radius,windRuin}=require(path+'/island.js');
const {jumpGround,jumpGrounded,jumpPoint,jumpLift,JUMP_MS,WEST_JUMP_BOUNDS,trainingGrounded,SURVEY_POSTS}=require(path+'/coopRoom.js');
const {minX,maxX,minZ,maxZ}=WEST_JUMP_BOUNDS;
let maxErr=0,maxSlope=0,minClearance=Infinity,minHeight=Infinity,maxRadius=0,total=0;
for(const z of [...Array.from({length:47},(_,i)=>minZ+i*.05),maxZ])for(const x of [...Array.from({length:261},(_,i)=>minX+i*.05),maxX]){
 const y=height(x,z);total++;
 maxErr=Math.max(maxErr,Math.abs(y-jumpGround(x,z)));
 maxSlope=Math.max(maxSlope,Math.hypot((height(x+.01,z)-height(x-.01,z))/.02,(height(x,z+.01)-height(x,z-.01))/.02));
 minHeight=Math.min(minHeight,y);maxRadius=Math.max(maxRadius,radius(x,z));
 for(const [a,b,r] of obstacles)minClearance=Math.min(minClearance,Math.hypot(x-a,z-b)-r-.32);
 assert(platforms.every(p=>Math.hypot(x-p.x,z-p.z)>p.r+.32));
 assert(x<windRuin.minX-.32||x>windRuin.maxX+.32||z<windRuin.minZ-.32||z>windRuin.maxZ+.32);
 assert(jumpGrounded({x,y,z}));assert(!trainingGrounded({x,y,z}));
}
assert(maxErr<.012&&maxSlope<.36&&minClearance>=.119&&minHeight>1.5&&maxRadius<40);
for(const post of SURVEY_POSTS) {
 assert(jumpGrounded(post));
 for(let d=0;d<32;d++)for(let ms=0;ms<=JUMP_MS;ms+=10){
  const p=jumpPoint(post,d*Math.PI/16,4,ms);
  assert(jumpGrounded({x:p.x,y:p.y-jumpLift(ms),z:p.z}));
  if(p.x>maxX)assert(p.z>=29&&p.z<=30.05);
  assert(Math.abs(p.y-height(p.x,p.z)-jumpLift(ms))<.014);
  assert(obstacles.every(([a,b,r])=>Math.hypot(p.x-a,p.z-b)-r-.32>=.119));
 }
}
for(const [x,z] of [[-15,28.64],[-15,30.96],[-26.51,29],[-13.49,28.85],[-15,27],[-25,28]])assert(!jumpGrounded({x,y:height(x,z),z}));
console.log('PASS '+total+' actual terrain points/pole/solid/shore clearances and all 32 headings per post; maxErr '+maxErr.toFixed(5)+' maxSlope '+maxSlope.toFixed(4)+' min clearance '+minClearance.toFixed(3));
