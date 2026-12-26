'use strict';
const assert=require('node:assert/strict');
const dir=process.argv[2],{Mesh}=require(dir+'/mesh.js');
const {coopPingGeometry,coopPingGuide}=require(dir+'/coop-ping-visual.js');
const marker={actor:0,x:2,y:4,z:3,remainingMs:19000};
assert.equal(coopPingGuide(undefined,{x:0,z:0},0),null);
assert.equal(coopPingGuide({...marker,z:0},{x:0,z:0},0).arrow,'→');
assert.equal(coopPingGuide({...marker,z:0},{x:0,z:0},Math.PI).arrow,'←');
assert.equal(coopPingGuide(marker,{x:2,z:0},0).arrow,'↓');
assert.equal(coopPingGuide(marker,{x:2,z:0},Math.PI).arrow,'↑');
assert.equal(coopPingGuide(marker,{x:2,z:0},0).distance,3);
const mesh=new Mesh();assert.equal(coopPingGeometry(mesh,[],0).length,0);
const a=coopPingGeometry(mesh,[marker],0).slice(),both=coopPingGeometry(mesh,[marker,{...marker,actor:1,x:-2}],1).slice();
assert(a.length>0&&a.length/7<=250&&a.every(Number.isFinite));assert.equal(both.length,2*a.length);
for(let i=0;i<a.length;i+=7){assert(Math.hypot(a[i]-marker.x,a[i+2]-marker.z)<.5);assert(a[i+1]>marker.y&&a[i+1]<marker.y+2.8);}
assert.notDeepEqual(a,coopPingGeometry(mesh,[{...marker,actor:1}],0));assert.notDeepEqual(a,coopPingGeometry(mesh,[{...marker,remainingMs:10}],0));
assert(coopPingGeometry(mesh,[marker],NaN).every(Number.isFinite));assert.equal(coopPingGeometry(mesh,[],2).length,0);
console.log('PASS camera-relative arrow/distance, finite fixed marker, two equal bounded owner meshes, fading final TTL, no idle geometry; '+a.length/7+' vertices/marker');
