'use strict';
const assert=require('node:assert/strict');
const dir=process.argv[2],{REST_SITES,restSiteNearby}=require(dir+'/rest-sites.js'),{height,obstacles,platforms,radius,windRuin}=require(dir+'/island.js'),{COOP_REST_SITES,coopRestSiteAt,coopRestGround}=require(dir+'/coopRoom.js');
let total=0,maxErr=0,minClearance=Infinity,minHeight=Infinity,maxSlope=0;
for(let i=0;i<2;i++){
 const a=COOP_REST_SITES[i],b=REST_SITES[i];
 assert.equal(a.name,b.name);assert.equal(a.x,b.x);assert.equal(a.z,b.z);assert(a.r<b.r);
 for(let dx=-a.r;dx<=a.r+1e-8;dx+=.01)for(let dz=-a.r;dz<=a.r+1e-8;dz+=.01){
  if(Math.hypot(dx,dz)>a.r-1e-8)continue;
  const x=a.x+dx,z=a.z+dz,y=height(x,z);total++;
  assert.equal(coopRestSiteAt({x,y,z}),i);assert.equal(restSiteNearby('mainland',x,y,z),i);
  assert.equal(coopRestSiteAt({x,y:y+.20,z}),-1);
  maxErr=Math.max(maxErr,Math.abs(y-coopRestGround(i,x,z)));minHeight=Math.min(minHeight,y);
  maxSlope=Math.max(maxSlope,Math.hypot((height(x+.01,z)-height(x-.01,z))/.02,(height(x,z+.01)-height(x,z-.01))/.02));
  assert(radius(x,z)<48);
  for(const [a,b,r] of obstacles)minClearance=Math.min(minClearance,Math.hypot(x-a,z-b)-r-.32);
  assert(platforms.every(p=>Math.hypot(x-p.x,z-p.z)>p.r+.32));
  assert(x<windRuin.minX-.32||x>windRuin.maxX+.32||z<windRuin.minZ-.32||z>windRuin.maxZ+.32);
 }
 assert.equal(coopRestSiteAt({x:a.x+a.r+.01,y:height(a.x+a.r+.01,a.z),z:a.z}),-1);
}
assert(maxErr<.014&&minClearance>.045&&minHeight>3.4&&maxSlope<.31);
assert.equal(coopRestSiteAt({x:NaN,y:4,z:25}),-1);
console.log('PASS '+total+' actual safe inner rest points, exact existing solo site centers/names, obstacle/platform/shore clearance, max height error '+maxErr.toFixed(5)+'m, min player clearance '+minClearance.toFixed(3)+'m, max slope '+maxSlope.toFixed(3));
