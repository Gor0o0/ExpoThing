'use strict';
const assert=require('node:assert/strict');
const {CoopTouchContacts,coopStickVector,COOP_STICK_RADIUS,COOP_STICK_TRAVEL,COOP_STICK_DEADZONE,NEUTRAL_COOP_STICK}=require('../src/game/coop-touch.ts');
const near=(a,b)=>assert(Math.abs(a-b)<1e-10,`${a} vs ${b}`);
const zero=coopStickVector(0,0);assert.deepEqual(zero,NEUTRAL_COOP_STICK);
for(const [x,y] of [[NaN,0],[0,Infinity],[0,-Infinity]])assert.deepEqual(coopStickVector(x,y),zero);
const small=coopStickVector(COOP_STICK_RADIUS*COOP_STICK_DEADZONE*.8,0);near(small.x,0);assert(small.knobX>0);
const half=coopStickVector(COOP_STICK_RADIUS*(COOP_STICK_DEADZONE+(1-COOP_STICK_DEADZONE)*.5),0);near(half.x,.5);
for(let i=0;i<32;i++){
 const a=i*Math.PI/16,v=coopStickVector(120*Math.cos(a),120*Math.sin(a));
 near(Math.hypot(v.x,v.y),1);near(Math.hypot(v.knobX,v.knobY),COOP_STICK_TRAVEL);
 near(v.x,Math.cos(a));near(v.y,Math.sin(a));
}
const c=new CoopTouchContacts();
assert.deepEqual(c.beginStick(1,56,56,56,56),zero);assert(c.hasStick());
assert.equal(c.beginStick(3,56,14,56,56),null);
assert.equal(c.beginCamera(1,400,150),false);
assert(c.beginCamera(2,400,150));assert(!c.beginCamera(4,420,150));
assert.equal(c.move(88,100,100),null);assert.equal(c.move(2,NaN,20),null);
const forward=c.move(1,56,14);near(forward.x,0);near(forward.y,-1);
const look=c.move(2,500,165);assert.deepEqual(look,{kind:'camera',dx:100,dy:15});
assert.deepEqual(c.move(2,490,155),{kind:'camera',dx:-10,dy:-10});
assert.equal(c.end(3),null);assert(c.hasStick());assert.deepEqual(c.move(1,56,14),forward);
// Cancelling/releasing the camera never stops the joystick.
assert.equal(c.end(2),null);assert(c.hasStick());
assert(c.beginCamera(6,100,200));assert.deepEqual(c.move(6,80,240),{kind:'camera',dx:-20,dy:40});
assert.deepEqual(c.end(1),zero);assert(!c.hasStick());assert.equal(c.move(1,56,14),null);
assert.deepEqual(c.move(6,81,240),{kind:'camera',dx:1,dy:0});
assert(c.beginStick(5,80,56,56,56));assert(c.cancelStick());assert(!c.hasStick());
assert.equal(c.move(5,80,56),null);assert.deepEqual(c.move(6,90,250),{kind:'camera',dx:9,dy:10});
assert(c.beginStick(5,80,56,56,56));assert(c.cancel());assert(!c.hasStick());assert.equal(c.move(6,100,260),null);assert.equal(c.move(5,120,56),null);assert.equal(c.cancel(),false);
// Contacts can be reused after cancellation but rejected when coordinates are invalid.
assert.equal(c.beginStick(1,NaN,10,5,5),null);assert.equal(c.beginCamera(NaN,100,100),false);
assert(c.beginStick(1,56,56,56,56));assert(c.beginCamera(2,350,120));
assert.deepEqual(c.end(1),zero);assert.equal(c.end(2),null);
console.log('PASS analog radial deadzone/saturation/diagonal travel, independent joystick and camera ownership, duplicate/unrelated IDs, host-lock stick cancel and camera retention, release/cancel/reuse, malformed coordinates');
