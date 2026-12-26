'use strict';
const assert=require('node:assert/strict');
const {createCoopRoom,trainingGround}=require('../src/game/coopRoom.ts');
const {height,obstacles}=require(process.argv[2]+'/island.js');
let error=0;
for(let z=15.2;z<=21.8;z+=.2)for(let x=-3.65;x<=3.65;x+=.2){
 error=Math.max(error,Math.abs(height(x,z)-trainingGround(x,z)));
 assert(!obstacles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.4));
}
assert(error<.035,error);
let now=1000,seq=0,messages=[],closed=false;
const conn={send:raw=>messages.push(JSON.parse(raw)),close:()=>{closed=true;}};
const room=createCoopRoom({code:'724851',token:()=> 'a'.repeat(48),now:()=>now});
const send=m=>room.receive(conn,JSON.stringify(m));
const latest=()=>messages.filter(m=>m.type==='state').at(-1);
const pose=()=>{const e=latest().enemy;send({type:'pose',seq:++seq,x:e.x+.1,y:e.y,z:e.z,face:0,pace:0,menu:false,blocked:false});};
room.open(conn);send({type:'join',version:12,code:'724851'});pose();
for(let i=0;i<20&&latest().enemy.windup<=0;i++){now+=100;pose();room.tick();}
assert(latest().enemy.windup>0);
// A sleeping/throttled host never compresses an entire missed interval
// into immediate damage; stale player poses are not valid targets.
const strikes=messages.filter(m=>m.type==='enemyStrike').length;
now+=10000;room.tick();
assert.equal(messages.filter(m=>m.type==='enemyStrike').length,strikes);
for(let i=0;i<10;i++){now+=100;room.tick();}
assert.equal(latest().players[0].hp,5);
for(let i=0;i<200&&latest().players[0].hp>0;i++){now+=100;pose();room.tick();}
assert.equal(latest().players[0].hp,0);
const hpEvents=messages.filter(m=>m.type==='enemyStrike').flatMap(m=>m.victims.map(v=>v.hp));
assert.deepEqual(hpEvents,[4,3,2,1,0]);
const down=latest().players[0];
send({type:'pose',seq:++seq,x:99,y:3,z:99,face:0,pace:0,menu:false,blocked:false});assert.equal(latest().players[0].x,down.x);
send({type:'attack',seq:1,target:0,x:down.x,y:down.y,z:down.z});
assert.equal(messages.at(-1).reason,'attack unavailable');
send({type:'select',hero:1});assert.equal(messages.at(-1).reason,'select only own hero in safe menu');
for(let i=0;i<50;i++){now+=100;room.tick();}assert.equal(latest().players[0].hp,0);assert.equal(messages.filter(m=>m.type==='enemyStrike').flatMap(m=>m.victims).length,5);
room.stop();assert(closed);const length=messages.length;room.tick();assert.equal(messages.length,length);
console.log('PASS deterministic active room: terrain patch max error '+error.toFixed(5)+'m, no obstacle overlap, throttled tick no burst, stale pose safe, HP5→0 exactly once each, downed movement/attack/selection blocked, no ticks after stop');
