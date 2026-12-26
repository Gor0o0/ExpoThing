'use strict';
const assert=require('node:assert/strict');
const dir=process.argv[2],{height,hubPlaza,obstacles,platforms,radius,windRuin}=require(dir+'/island.js'),{COOP_VILLAGE,COOP_VILLAGE_POINTS,coopVillageArrival,jumpGround,jumpGrounded}=require(dir+'/coopRoom.js');
assert.equal(COOP_VILLAGE.x,hubPlaza.x);assert.equal(COOP_VILLAGE.z,hubPlaza.z);assert.equal(COOP_VILLAGE.near,hubPlaza.r+.6);
let minMargin=Infinity,maxErr=0;
for(const [x,z] of COOP_VILLAGE_POINTS){const y=jumpGround(x,z);assert(jumpGrounded({x,y,z}));assert(Math.hypot(x-hubPlaza.x,z-hubPlaza.z)<hubPlaza.r);assert(radius(x,z)<48);assert(y>3.4);maxErr=Math.max(maxErr,Math.abs(y-height(x,z)));for(const [a,b,r] of obstacles)minMargin=Math.min(minMargin,Math.hypot(x-a,z-b)-r-.32);assert(platforms.every(p=>Math.hypot(x-p.x,z-p.z)>p.r+.365));assert(x<windRuin.minX-.32||x>windRuin.maxX+.32||z<windRuin.minZ-.32||z>windRuin.maxZ+.32);}
assert(minMargin>.045&&maxErr<.02);
for(let id=0;id<2;id++)for(const [x,z] of COOP_VILLAGE_POINTS){const p={x,y:height(x,z),z},a=coopVillageArrival(id,p);assert(a&&Math.hypot(a.x-p.x,a.z-p.z)>=.75);}
console.log('PASS '+COOP_VILLAGE_POINTS.length+' exact hub plaza candidates, prior verified jump ground, collider margin '+minMargin.toFixed(3)+'m, max height error '+maxErr.toFixed(5)+'m, alternate if partner occupies any candidate');
