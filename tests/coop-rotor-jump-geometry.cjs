'use strict';
const assert=require('node:assert/strict'),dir=process.argv[2];
const I=require(dir+'/island.js'),{ROTOR_COURT_JUMP_BOUNDS:b,jumpGround,jumpGrounded,jumpPoint,jumpLift,JUMP_MS,trainingGrounded,roomRotorAt}=require(dir+'/coopRoom.js');
const {blenderPuzzleRotor}=require(dir+'/models/puzzleRotor.js'),{nativePuzzleRotor}=require(dir+'/models/puzzleRotorLod.js');
const origin=(x,z)=>({x,y:I.height(x,z),z});
let maxErr=0,maxSlope=0,minClearance=Infinity,minHeight=Infinity,maxRadius=0,total=0;
for(let iz=0;iz<=Math.ceil((b.maxZ-b.minZ)/.025);iz++)for(let ix=0;ix<=Math.ceil((b.maxX-b.minX)/.025);ix++){
 const x=Math.min(b.maxX,b.minX+.025*ix),z=Math.min(b.maxZ,b.minZ+.025*iz),y=I.height(x,z);total++;
 maxErr=Math.max(maxErr,Math.abs(y-jumpGround(x,z)));
 maxSlope=Math.max(maxSlope,Math.hypot((I.height(x+.01,z)-I.height(x-.01,z))/.02,(I.height(x,z+.01)-I.height(x,z-.01))/.02));
 minHeight=Math.min(minHeight,y);maxRadius=Math.max(maxRadius,I.radius(x,z));
 for(const [a,d,r] of I.obstacles)minClearance=Math.min(minClearance,Math.hypot(x-a,z-d)-r-.32);
 assert(I.platforms.every(p=>Math.hypot(x-p.x,z-p.z)>p.r+.32));
 assert(jumpGrounded({x,y,z}));assert(!trainingGrounded({x,y,z}));
}
assert(maxErr<.017&&maxSlope<.42&&minClearance>.72&&minHeight>3.37&&maxRadius<26.2,{maxErr,maxSlope,minClearance,minHeight,maxRadius});
for(const rotor of [blenderPuzzleRotor(),nativePuzzleRotor()]) {
 const m=rotor.finish();let front=-Infinity;
 for(let i=2;i<m.length;i+=7)front=Math.max(front,m[i]);
 for(const p of I.puzzleMechanisms)assert(b.minZ-(p.pivot[2]+front)>.9); // rotating around Z does not alter depth
}
let tested=0;
for(const [x,z] of [[17.2,-3.45],[24.8,2.35],[18.5,-3.35],[23.5,-3.35],[21,-.5],[17.2,0],[24.8,-1]])
for(let d=0;d<32;d++)for(let ms=0;ms<=JUMP_MS;ms+=10){
 const p=jumpPoint(origin(x,z),d*Math.PI/16,4,ms);
 assert(p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ);
 assert(jumpGrounded({x:p.x,y:p.y-jumpLift(ms),z:p.z}));
 assert(Math.abs(p.y-I.height(p.x,p.z)-jumpLift(ms))<.017);
 assert(I.obstacles.every(([a,z,r])=>Math.hypot(p.x-a,p.z-z)-r-.32>.72));tested++;
}
for(const [x,z,a,tx,tz] of [[18.5,-3.35,Math.PI,18.5,b.minZ],[23.5,-3.35,0,23.5,.37],[21,0,Math.PI/2,24.72,0],[24,1,Math.PI/2,b.maxX,1],[21,1,0,21,b.maxZ]]){
 const p=jumpPoint(origin(x,z),a,4,JUMP_MS);
 assert(Math.hypot(p.x-tx,p.z-tz)<1e-8);assert(Math.abs(p.y-I.height(p.x,p.z))<.017);
}
for(const i of [0,1]){const r=I.puzzleMechanisms[i];assert.equal(roomRotorAt(origin(r.x,-3.35)),i);assert(jumpGrounded(origin(r.x,-3.35)));assert(!jumpGrounded(origin(r.x,-4)));}
for(const [x,z] of [[17.19,-1],[24.81,0],[21,2.351],[21,-3.451],[18.5,12]])assert(!jumpGrounded(origin(x,z)));
console.log('PASS '+total+' actual courtyard terrain points, '+tested+' trajectory samples, both rotor LOD depth clear, safe clipping; max ground err '+maxErr.toFixed(5)+' slope '+maxSlope.toFixed(4)+' min clearance '+minClearance.toFixed(3));
