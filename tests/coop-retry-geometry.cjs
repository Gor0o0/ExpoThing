'use strict';
const assert=require('node:assert/strict');
const dir=process.argv[2],{height,obstacles,platforms,radius}=require(dir+'/island.js'),{coopRetryPoint,coopRestSiteAt}=require(dir+'/coopRoom.js');
const a=coopRetryPoint(0),b=coopRetryPoint(1);assert(Math.hypot(a.x-b.x,a.z-b.z)>=.79);
for(const p of [a,b]){assert.equal(coopRestSiteAt(p),1);assert(Math.abs(height(p.x,p.z)-p.y)<.014);assert(radius(p.x,p.z)<48);assert(p.y>3.4);assert(obstacles.every(([x,z,r])=>Math.hypot(x-p.x,z-p.z)>r+.365));assert(platforms.every(v=>Math.hypot(v.x-p.x,v.z-p.z)>v.r+.365));}
console.log('PASS both exact host shelter retreat points ground/collider/shore clear, 0.8m separated');
