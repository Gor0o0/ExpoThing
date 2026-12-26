'use strict';
const assert=require('node:assert/strict');
const {coopPeerGuide}=require('../src/game/coop-peer-guide.ts');
const p={x:0,y:4,z:0};const other=(x,z,y=4)=>({connected:true,x,y,z});
const directions=['↓','↘','→','↗','↑','↖','←','↙'];
for(let i=0;i<8;i++)for(let j=0;j<8;j++){
 const a=i*Math.PI/4,yaw=j*Math.PI/4,peer=other(5*Math.sin(a),5*Math.cos(a));
 const g=coopPeerGuide(peer,p,yaw);assert.equal(g.label,directions[(i+j)%8]+' 5 м');
 const centered=coopPeerGuide(peer,p,g.focusYaw);assert.equal(centered.label,'↑ 5 м');
 // Actual Game.update's camera-relative forward projects toward peer.
 assert(Math.abs(Math.sin(g.focusYaw)-Math.sin(a))<1e-10);
 assert(Math.abs(-Math.cos(g.focusYaw)-Math.cos(a))<1e-10);
}
assert.deepEqual(coopPeerGuide(other(.01,.02,6),p,0),{label:'Рядом · выше',focusYaw:null});
assert.equal(coopPeerGuide(other(3,4,2),p,0).label,'↘ 5 м · ниже');
assert.equal(coopPeerGuide(other(3,4,5.49),p,0).label,'↘ 5 м');
assert.equal(coopPeerGuide({...other(5,5),connected:false},p,0),null);
assert.equal(coopPeerGuide(null,p,0),null);
assert.equal(coopPeerGuide(other(NaN,5),p,0),null);
assert.equal(coopPeerGuide(other(5,5),p,Infinity),null);
console.log('PASS 64 camera-relative sectors and focus toward peer, distance, height band, nearby and disconnected/invalid refusal');
