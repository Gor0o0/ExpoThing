'use strict';
const assert=require('node:assert/strict');
const path=process.argv[2];
const {height,obstacles,platforms,radius,windRuin}=require(path+'/island.js');
const {jumpGround,jumpGrounded,jumpPoint,jumpLift,JUMP_MS,WEST_LINK_BOUNDS,trainingGrounded}=require(path+'/coopRoom.js');
let maxErr=0,maxSlope=0,minClearance=Infinity,minHeight=Infinity,maxRadius=0,total=0;
for(const {minX,maxX,minZ,maxZ} of WEST_LINK_BOUNDS)
for(let z=minZ;z<=maxZ+1e-8;z+=.025)
for(let x=minX;x<=maxX+1e-8;x+=.025){
 const a=Math.min(x,maxX),b=Math.min(z,maxZ),y=height(a,b);total++;
 maxErr=Math.max(maxErr,Math.abs(y-jumpGround(a,b)));
 maxSlope=Math.max(maxSlope,Math.hypot((height(a+.01,b)-height(a-.01,b))/.02,(height(a,b+.01)-height(a,b-.01))/.02));
 minHeight=Math.min(minHeight,y);maxRadius=Math.max(maxRadius,radius(a,b));
 for(const [cx,cz,r] of obstacles)minClearance=Math.min(minClearance,Math.hypot(a-cx,b-cz)-r-.32);
 assert(platforms.every(p=>Math.hypot(a-p.x,b-p.z)>p.r+.32));
 assert(a<windRuin.minX-.32||a>windRuin.maxX+.32||b<windRuin.minZ-.32||b>windRuin.maxZ+.32);
 assert(jumpGrounded({x:a,y,z:b}));
}
assert(maxErr<.014&&maxSlope<.31&&minClearance>=.129&&minHeight>3.4&&maxRadius<36);
let tested=0;
const origin=(x,z)=>({x,y:height(x,z),z});
for(const [x,z] of [[-2.6,21.5],[-2.6,24],[-2.6,29.5],[-3.4,29],[-6.12,29.5],[-11,29.5],[-13.55,29.5],[-14,29.5]])
for(let d=0;d<64;d++)for(let ms=0;ms<=JUMP_MS;ms+=10){
 const p=jumpPoint(origin(x,z),d*Math.PI/32,4,ms);
 assert(jumpGrounded({x:p.x,y:p.y-jumpLift(ms),z:p.z}));
 assert(Math.abs(p.y-height(p.x,p.z)-jumpLift(ms))<.035);
 assert(obstacles.every(([a,b,r])=>Math.hypot(p.x-a,p.z-b)-r-.32>=.08));tested++;
}
// Both directions through seams, exact full displacement.
for(const [x,z,a,tx,tz] of [[-2.6,21.5,0,-2.6,25.22],[-2.6,23,Math.PI,-2.6,19.28],[-12.5,29.5,-Math.PI/2,-16.22,29.5],[-15,29.5,Math.PI/2,-11.28,29.5],[-2.6,29.5,-Math.PI/2,-6.32,29.5]]){
 const p=jumpPoint(origin(x,z),a,4,JUMP_MS);
 assert(Math.hypot(p.x-tx,p.z-tz)<1e-9);
 assert(Math.abs(p.y-height(p.x,p.z))<.014);
}
// Diagonal from NS to EW can have valid far end, but crosses unsafe gap:
// never skip the missing area at the corner, even if final point is valid.
const o=origin(-2.6,27.2),ang=-Math.PI/4,d=4*JUMP_MS/1000;
const end={x:o.x+Math.sin(ang)*d,z:o.z+Math.cos(ang)*d};
assert(jumpGrounded(origin(end.x,end.z)));
const clipped=jumpPoint(o,ang,4,JUMP_MS);assert(Math.abs(clipped.x+3.4)<1e-9&&clipped.z<29);
for(const [x,z] of [[0,23],[-1,26.5],[-5,26.5],[-6.12,28.18],[-6.12,30.82],[-11,31],[-6,28.9],[-6,30.15],[-14,28.5]])assert(!jumpGrounded(origin(x,z)));
assert(!trainingGrounded(origin(-2.6,25.2)),'charged remains bounded to old training');
console.log('PASS '+total+' actual bridge terrain points, '+tested+' trajectory samples, five seam crossings, forbidden gap clipping; error '+maxErr.toFixed(5)+' slope '+maxSlope.toFixed(4)+' clearance '+minClearance.toFixed(3));
