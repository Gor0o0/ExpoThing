'use strict';
const assert=require('node:assert/strict'),dir=process.argv[2],I=require(dir+'/island.js'),{roomMapInvitePoint,roomRotorAt}=require(dir+'/coopRoom.js'),{coopMapMarkers,coopEastMapMarkers,coopRotorMapMarkers}=require(dir+'/coop-map.js');
const blank={visited:false,ready:[false,false]},done={visited:true,ready:[false,false]},survey={unlocked:true,stage:2,ready:[false,false]};
const markers=[...coopMapMarkers(null,null,survey),...coopEastMapMarkers(done,blank),...coopRotorMapMarkers([null,null])];
assert.equal(markers.length,13);
let maxError=0,minClearance=Infinity;
for(const m of markers){
 const p=roomMapInvitePoint(m.id,true,2,true);assert(p,m.id);
 assert.deepEqual(Object.keys(p).sort(),['x','y','z']);assert(Number.isFinite(p.x+p.y+p.z));
 const err=Math.abs(p.y-I.height(p.x,p.z));maxError=Math.max(maxError,err);
 const clearance=Math.min(...I.obstacles.map(([x,z,r])=>Math.hypot(p.x-x,p.z-z)-r-.32));minClearance=Math.min(minClearance,clearance);
 assert(err<.025,m.id+' ground '+err);assert(clearance>=0,m.id+' clearance '+clearance);
 assert(I.platforms.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>q.r+.32));
 if(m.id==='rotor-0'||m.id==='rotor-1'){assert.equal(roomRotorAt(p),m.id==='rotor-0'?0:1);assert.equal(p.z,-3.35);}
 else {assert.equal(p.x,m.point.x);assert.equal(p.z,m.point.z);}
}
for(const id of ['survey-0','survey-1','east-start','east-lookout','east-south'])assert.equal(roomMapInvitePoint(id,false,0,false),null,id);
for(const id of ['east-start','east-lookout','east-south'])assert.equal(roomMapInvitePoint(id,true,1,false),null,id);
assert.equal(roomMapInvitePoint('east-south',true,2,false),null);assert(roomMapInvitePoint('east-lookout',true,2,false));
for(const bad of ['__proto__','constructor','rotor-2','rest--1','elsewhere',null,1,{},['training']])assert.equal(roomMapInvitePoint(bad,true,2,true),null);
console.log('PASS '+markers.length+' shown known points only, actual terrain and obstacle clearance, rotor open fronts, locked/invalid markers denied; max y error '+maxError.toFixed(5)+'m min clearance '+minClearance.toFixed(3)+'m');
